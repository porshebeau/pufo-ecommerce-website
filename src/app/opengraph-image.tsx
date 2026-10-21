import { ImageResponse } from 'next/og';
import { brandOgImage, ogSize } from '@/lib/og';

export const size = ogSize;
export const contentType = 'image/png';
export const alt = 'PUFO — joy, given shape. Cute desk robots and 3D-printed gadgets from India.';

export default async function Image() {
  const { element, fonts } = await brandOgImage({ eyebrow: '3D printed in India', title: 'PUFO', line: 'joy, given shape.', tone: 'lime' });
  return new ImageResponse(element, { ...size, fonts });
}
