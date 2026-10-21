'use client';

import { sendGAEvent } from '@next/third-parties/google';

export const GA_ENABLED = Boolean(process.env.NEXT_PUBLIC_GA_ID);

export type GaItem = { item_id: string; item_name: string; price: number; quantity: number; item_category?: string; item_variant?: string };

/** Paise → rupees, as GA4 expects currency units. */
export const rupees = (paise: number) => Math.round(paise) / 100;

/** GA4 recommended ecommerce events: https://developers.google.com/analytics/devguides/collection/ga4/ecommerce */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (!GA_ENABLED || typeof window === 'undefined') return;
  try {
    sendGAEvent('event', event, params);
  } catch {
    /* analytics must never break the shop */
  }
}

export function trackEcommerce(event: 'view_item' | 'view_item_list' | 'add_to_cart' | 'remove_from_cart' | 'view_cart' | 'begin_checkout' | 'add_payment_info' | 'purchase', items: GaItem[], extra: Record<string, unknown> = {}) {
  const value = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  track(event, { currency: 'INR', value: Math.round(value * 100) / 100, items, ...extra });
}
