import Image from 'next/image';
import { SpikyStar, Splash } from './Characters';
import { Sparkle } from './Doodles';

type Props = {
  name: string;
  tone: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  size?: 'card' | 'lg';
  priority?: boolean;
};

/** Product image, or — until photography exists — the brand's arch-label artwork in the product's palette tone. */
export function ProductArt({ name, tone, imageUrl, imageAlt, size = 'card', priority }: Props) {
  if (imageUrl) {
    return (
      <div className={`art art-${tone} ${size === 'lg' ? 'art-lg' : ''}`}>
        <Image src={imageUrl} alt={imageAlt || name} fill sizes={size === 'lg' ? '(max-width: 860px) 100vw, 560px' : '(max-width: 640px) 100vw, 320px'} loading={priority ? 'eager' : undefined} fetchPriority={priority ? 'high' : undefined} />
        <Splash className="art-splash" />
        <SpikyStar className="art-sparkle" color="var(--yellow)" />
      </div>
    );
  }
  return (
    <div className={`art art-${tone} ${size === 'lg' ? 'art-lg' : ''}`} role="img" aria-label={imageAlt || `${name} by PUFO`}>
      <div className="art-blob" aria-hidden="true" />
      <Sparkle className="art-sparkle" />
      <SpikyStar className="art-star" color="var(--art-accent)" />
      <div className="art-arch" aria-hidden="true">
        <div className="art-label">
          <div className="art-brand">PUFO</div>
          <div className="art-variant">{name.toLowerCase()}</div>
        </div>
      </div>
    </div>
  );
}
