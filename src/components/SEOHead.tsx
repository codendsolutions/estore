import { useEffect } from 'react';
import { Product } from '../types';
import { useSiteSettings } from '../hooks/useSiteSettings';

interface SEOHeadProps {
  title?: string;
  description?: string;
  activeProduct?: Product | null;
}

export default function SEOHead({ title, description, activeProduct }: SEOHeadProps) {
  const settings = useSiteSettings();

  useEffect(() => {
    // 1. Update Document Title for Search Engines & Tab
    const defaultTitle = `${settings.brandName} | Luxury Cosmetics & Skincare Online Store`;
    const pageTitle = activeProduct
      ? `${activeProduct.title} - Buy Online | ${settings.brandName} Cosmetics`
      : title
      ? `${title} | ${settings.brandName} Cosmetics`
      : defaultTitle;
    document.title = pageTitle;

    // 2. Update Meta Description
    const defaultDesc =
      'Shop luxury cosmetics, satin lipsticks, brightening serums, hydrating foundations, and luxury fragrances. Fast tracked delivery & real-time order tracking.';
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
          name: settings.brandName,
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
        name: `${settings.brandName} Cosmetics`,
        description: defaultDesc,
        url: window.location.origin,
        priceRange: 'PKR 1,000 - PKR 10,000',
        telephone: settings.phonePrimary,
        address: {
          '@type': 'PostalAddress',
          streetAddress: settings.addressLine2,
          addressLocality: 'Lahore',
          addressRegion: 'Punjab',
          postalCode: '54000',
          addressCountry: 'PK',
        },
      };
      schemaScript.textContent = JSON.stringify(storeSchema);
    }
  }, [title, description, activeProduct, settings]);

  return null;
}
