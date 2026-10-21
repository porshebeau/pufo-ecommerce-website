import type { CatalogProduct } from './catalog';
import { absoluteUrl, site } from './site';

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': absoluteUrl('/#organization'),
        name: site.name,
        url: absoluteUrl('/'),
        logo: absoluteUrl('/brand/pufo-org-logo.png'),
        email: site.email,
        slogan: site.tagline,
        sameAs: [site.instagram]
      },
      {
        '@type': 'WebSite',
        '@id': absoluteUrl('/#website'),
        name: site.name,
        url: absoluteUrl('/'),
        inLanguage: 'en-IN',
        publisher: { '@id': absoluteUrl('/#organization') },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/search')}?q={search_term_string}` },
          'query-input': 'required name=search_term_string'
        }
      }
    ]
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: absoluteUrl(item.path) }))
  };
}

export function productJsonLd(product: CatalogProduct) {
  const url = absoluteUrl(`/products/${product.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.name,
    sku: product.sku,
    description: product.metaDescription || product.shortDescription || product.description,
    image: [product.imageUrl ? absoluteUrl(product.imageUrl) : absoluteUrl(`/og/${product.slug}`)],
    url,
    category: product.categoryName,
    brand: { '@type': 'Brand', name: site.name },
    ...(product.size ? { size: product.size } : {}),
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: site.currency,
      price: (product.price / 100).toFixed(2),
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': absoluteUrl('/#organization') },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
        shippingRate: { '@type': 'MonetaryAmount', value: product.price >= 99900 ? '0' : '79', currency: site.currency },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' },
          transitTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 6, unitCode: 'DAY' }
        }
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
        merchantReturnDays: 7,
        returnMethod: 'https://schema.org/ReturnByMail',
        returnFees: 'https://schema.org/FreeReturn'
      }
    }
  };
}

export function itemListJsonLd(name: string, items: CatalogProduct[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: items.map((product, index) => ({ '@type': 'ListItem', position: index + 1, url: absoluteUrl(`/products/${product.slug}`), name: product.name }))
  };
}

/** Serialises JSON-LD safely for a <script> tag (escapes "<" per the Next.js JSON-LD guide). */
export function jsonLdScript(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') };
}
