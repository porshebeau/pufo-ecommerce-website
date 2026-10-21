import { GoogleAnalytics } from '@next/third-parties/google';
import { WebVitals } from './WebVitals';

/** Loads GA4 only when NEXT_PUBLIC_GA_ID is set, so local and preview builds send nothing. */
export function Analytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  if (!gaId) return null;
  return (
    <>
      <GoogleAnalytics gaId={gaId} />
      <WebVitals />
    </>
  );
}
