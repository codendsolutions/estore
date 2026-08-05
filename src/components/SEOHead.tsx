import { useEffect } from 'react';
import { Product } from '../types';

interface SEOHeadProps {
  title?: string;
  description?: string;
  activeProduct?: Product | null;
}

export default function SEOHead({ title, description, activeProduct }: SEOHeadProps) {
  useEffect(() => {
    // 1. Update Document Title for Search Engines & Tab
    const defaultTitle = 'Medzar Cosmaceutics | Effective Quality Skincare & Beauty Products';
    const pageTitle = activeProduct
      ? `${activeProduct.title} - Buy Online | Medzar Cosmaceutics`
      : title
      ? `${title} | Medzar Cosmaceutics`
      : defaultTitle;
    document.title = pageTitle;

    // 2. Update Meta Description
    const defaultDesc =
      'Medzar Cosmaceutics - We Provides Effective Result Oriented Quality Skincare & Beauty Products. Fast tracked delivery & customer support.';
    const metaDesc = activeProduct
      ? activeProduct.seoDescription || activeProduct.description
      : description || defaultDesc;

    let metaTag = document.querySelector('meta[name="description"]');
    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.setAttribute('name', 'description');
      document.head.appendChild(metaTag);
    }
    metaTag.setAttribute('content', metaDesc);

    // 3. Dynamic JSON-LD Schema.org for Google Search Rich Snippets
    let schemaScript = document.getElementById('json-ld-schema');
    if (!schemaScript) {
      schemaScript = document.createElement('script');
      schemaScript.setAttribute('id', 'json-ld-schema');
      schemaScript.setAttribute('type', 'application/ld+json');
      document.head.appendChild(schemaScript);
    }

    if (activeProduct) {
      const productSchema = {
        '@context': 'https://schema.org/',
        '@type': 'Product',
        name: activeProduct.title,
        image: [activeProduct.image],
        description: activeProduct.description,
        sku: activeProduct.sku,
        brand: {
          '@type': 'Brand',
          name: 'Medzar Cosmaceutics',
        },
        offers: {
          '@type': 'Offer',
          url: window.location.href,
          priceCurrency: 'PKR',
          price: activeProduct.price,
          itemCondition: 'https://schema.org/NewCondition',
          availability:
            activeProduct.stockQuantity > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      };
      schemaScript.textContent = JSON.stringify(productSchema);
    } else {
      const storeSchema = {
        '@context': 'https://schema.org',
        '@type': 'BeautySalon',
        name: 'Medzar Cosmaceutics',
        description: defaultDesc,
        url: window.location.origin,
        priceRange: 'PKR 1,000 - PKR 10,000',
        telephone: '+923160047363',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Main Commercial Zone',
          addressLocality: 'Lahore',
          addressRegion: 'Punjab',
          postalCode: '54000',
          addressCountry: 'PK',
        },
      };
      schemaScript.textContent = JSON.stringify(storeSchema);
    }
  }, [title, description, activeProduct]);

  return null;
}
