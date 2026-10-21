'use client';

import { useSyncExternalStore } from 'react';

export type CartLine = { id: number; slug: string; name: string; price: number; tone: string; qty: number };

const KEY = 'pufo-cart-v2';
const EMPTY: CartLine[] = [];
const listeners = new Set<() => void>();
let cached: { raw: string | null; value: CartLine[] } = { raw: null, value: EMPTY };

function read(): CartLine[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cached.raw) return cached.value;
  let value: CartLine[] = EMPTY;
  try {
    const parsed = JSON.parse(raw ?? '[]');
    if (Array.isArray(parsed)) value = parsed.filter((line) => Number.isInteger(line?.id) && Number.isInteger(line?.qty) && line.qty > 0);
  } catch {
    value = EMPTY;
  }
  cached = { raw, value };
  return value;
}

function write(lines: CartLine[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* storage unavailable (private mode) — cart lives for this page only */
    cached = { raw: JSON.stringify(lines), value: lines };
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => event.key === KEY && listener();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useCart() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const cart = {
  add(item: Omit<CartLine, 'qty'>, qty = 1) {
    const lines = read();
    const existing = lines.find((line) => line.id === item.id);
    write(existing ? lines.map((line) => (line.id === item.id ? { ...line, ...item, qty: Math.min(line.qty + qty, 20) } : line)) : [...lines, { ...item, qty }]);
  },
  setQty(id: number, qty: number) {
    write(qty <= 0 ? read().filter((line) => line.id !== id) : read().map((line) => (line.id === id ? { ...line, qty: Math.min(qty, 20) } : line)));
  },
  remove(id: number) {
    write(read().filter((line) => line.id !== id));
  },
  clear() {
    write([]);
  }
};
