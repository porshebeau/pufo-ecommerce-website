'use client';

import { useEffect } from 'react';
import { trackEcommerce, type GaItem } from '@/lib/analytics';

type Props = { event: 'view_item' | 'view_item_list' | 'purchase'; items: GaItem[]; extra?: Record<string, unknown>; onceKey?: string };

/** Fires one GA4 ecommerce event when a server-rendered page mounts. `onceKey` de-duplicates (e.g. a purchase on refresh). */
export function TrackEvent({ event, items, extra, onceKey }: Props) {
  useEffect(() => {
    if (onceKey) {
      try {
        if (localStorage.getItem(onceKey)) return;
        localStorage.setItem(onceKey, '1');
      } catch { /* storage blocked — still send once for this view */ }
    }
    trackEcommerce(event, items, extra);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
