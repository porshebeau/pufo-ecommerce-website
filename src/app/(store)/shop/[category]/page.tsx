import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { MascotSays, RoboBuddy, Starry } from '@/components/Characters';
import { ProductCard } from '@/components/ProductCard';
import { getCategory, listCategories, listProducts } from '@/lib/catalog';
import { itemListJsonLd, jsonLdScript } from '@/lib/jsonld';
import { site } from '@/lib/site';

export const revalidate = 300;

export async function generateStaticParams() {
  return (await listCategories()).map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: PageProps<'/shop/[category]'>): Promise<Metadata> {
  const category = await getCategory((await params).category);
  if (!category) return {};
  const title = category.metaTitle || `${category.name} — 3D printed in India`;
  const description = category.metaDescription || category.description;
  return {
    title,
    description,
    alternates: { canonical: `/shop/${category.slug}` },
    // A page-level openGraph replaces the site default entirely, so the share image must be restated here.
    openGraph: { title: `${title} · PUFO`, description, url: `/shop/${category.slug}`, images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'PUFO: joy, given shape.' }] }
  };
}

export default async function CategoryPage({ params }: PageProps<'/shop/[category]'>) {
  const { category: slug } = await params;
  const [category, categories, products] = await Promise.all([getCategory(slug), listCategories(), listProducts(slug)]);
  if (!category) notFound();
  // Crochet pieces get their own "Made by her" subsection below the rest of the category.
  const madeByHer = products.filter((p) => p.madeByHer);
  const rest = products.filter((p) => !p.madeByHer);
  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, { name: category.name, path: `/shop/${category.slug}` }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(itemListJsonLd(category.name, products))} />
      <header className="page-head has-mascot">
        <CategoryMascot slug={category.slug} />
        <p className="sec-eyebrow">{category.name}</p>
        <h1>{category.headline || category.name}</h1>
        <p className="sec-sub" style={{ marginBottom: 0 }}>{category.description}</p>
      </header>
      <nav className="chips" aria-label="Product categories">
        <Link className="chip" href="/shop">All</Link>
        {categories.map((c) => <Link className="chip" key={c.slug} href={`/shop/${c.slug}`} aria-current={c.slug === slug ? 'page' : undefined}>{c.name}</Link>)}
      </nav>
      {rest.length > 0 && (
        <div className="products">{rest.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 3} headingLevel={2} />)}</div>
      )}
      {madeByHer.length > 0 && (
        <section className="made-by-her" aria-labelledby="made-by-her-title">
          <Starry color="var(--pink)" className="made-by-her-star" />
          <p className="sec-eyebrow">Crochet</p>
          <h2 id="made-by-her-title" className="sec-h">{site.madeByHer.title}</h2>
          <p className="sec-sub">{site.madeByHer.intro}</p>
          <div className="products">{madeByHer.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        </section>
      )}
      {products.length === 0 && (
        <div className="empty-state"><MascotSays mascot={<Starry />}>soon!</MascotSays><p className="sec-sub" style={{ margin: '0 auto' }}>New {category.name.toLowerCase()} are on their way.</p><div className="creative-xo">Xo</div></div>
      )}
      {category.intro && (
        <section className="category-about prose" aria-labelledby="category-about-title">
          <h2 id="category-about-title">About our {category.name.toLowerCase()}</h2>
          {category.intro.split(/\n\s*\n/).map((paragraph, i) => <p key={i}>{paragraph.trim()}</p>)}
        </section>
      )}
    </div>
  );
}

/** A different character heads each category. */
function CategoryMascot({ slug }: { slug: string }) {
  switch (slug) {
    case 'robots': return <RoboBuddy className="head-mascot" />;
    case '3d-prints': return <RoboBuddy color="var(--cyan)" className="head-mascot" />;
    case 'corporate-gifting': return <Starry color="var(--pink)" className="head-mascot" />;
    default: return <Starry className="head-mascot" />;
  }
}
