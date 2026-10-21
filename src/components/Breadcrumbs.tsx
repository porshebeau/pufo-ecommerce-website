import Link from 'next/link';
import { breadcrumbJsonLd, jsonLdScript } from '@/lib/jsonld';

export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="breadcrumbs">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(breadcrumbJsonLd(items))} />
      <ol>
        {items.map((item, index) => (
          <li key={item.path}>{index === items.length - 1 ? <span aria-current="page">{item.name}</span> : <Link href={item.path}>{item.name}</Link>}</li>
        ))}
      </ol>
    </nav>
  );
}
