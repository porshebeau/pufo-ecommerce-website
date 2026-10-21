'use client';

import { useReportWebVitals } from 'next/web-vitals';
import { track } from '@/lib/analytics';

/** Sends real-user Core Web Vitals (LCP, INP, CLS, FCP, TTFB) to GA4 — a ranking signal worth watching. */
export function WebVitals() {
  useReportWebVitals((metric) => {
    track(metric.name, {
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      metric_id: metric.id,
      metric_rating: metric.rating,
      non_interaction: true
    });
  });
  return null;
}
