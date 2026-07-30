import { PrismaClient, Prisma } from '@prisma/client';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_SYNC_LOGS,
} from '../src/data/initialData';
import { BLOG_POSTS } from '../src/data/blogData';
import { ANNOUNCEMENTS } from '../src/config/announcements';

const prisma = new PrismaClient();

// Constructing PrismaClient loads .env into process.env as a side effect, so
// these VITE_* reads (same fallback defaults as src/config/site.ts, which
// can't be imported here — it relies on Vite's import.meta.env) are safe.
const env = process.env;

async function main() {
  for (const cat of INITIAL_CATEGORIES) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: cat,
      create: cat,
    });
  }

  for (const p of INITIAL_PRODUCTS) {
    const { variants, details, galleryImages, ...rest } = p;
    const data = {
      ...rest,
      variants: variants as unknown as Prisma.InputJsonValue,
      details: details as unknown as Prisma.InputJsonValue,
      galleryImages: galleryImages as unknown as Prisma.InputJsonValue,
    };
    await prisma.product.upsert({
      where: { id: p.id },
      update: data,
      create: data,
    });
  }

  for (const o of INITIAL_ORDERS) {
    const { items, statusHistory, emailDetails, ...rest } = o;
    const data = {
      ...rest,
      items: items as unknown as Prisma.InputJsonValue,
      statusHistory: statusHistory as unknown as Prisma.InputJsonValue,
      emailDetails: emailDetails as unknown as Prisma.InputJsonValue,
    };
    await prisma.order.upsert({
      where: { id: o.id },
      update: data,
      create: data,
    });
  }

  for (const log of INITIAL_SYNC_LOGS) {
    const { details, ...rest } = log;
    const data = { ...rest, details: details as unknown as Prisma.InputJsonValue };
    await prisma.inventorySyncLog.upsert({
      where: { id: log.id },
      update: data,
      create: data,
    });
  }

  for (const post of BLOG_POSTS) {
    const { content, tags, author, ...rest } = post;
    const data = {
      ...rest,
      author: author as unknown as Prisma.InputJsonValue,
      content: content as unknown as Prisma.InputJsonValue,
      tags: tags as unknown as Prisma.InputJsonValue,
    };
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: data,
      create: data,
    });
  }

  await prisma.siteSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      brandName: env.VITE_BRAND_NAME || 'Velvet & Vow',
      tagline: env.VITE_TAGLINE || 'Cosmetics & Grooming',
      supportEmail: env.VITE_SUPPORT_EMAIL || 'support@velvetandvow.com',
      phonePrimary: env.VITE_PHONE_PRIMARY || '+92 300 1234567',
      phoneSecondary: env.VITE_PHONE_SECONDARY || '+92 51 9876543',
      whatsapp: env.VITE_WHATSAPP || '+92 300 1234567',
      addressLine1: env.VITE_ADDRESS_LINE1 || 'Plot 14, Sector F-7 Markaz, Islamabad',
      addressLine2: env.VITE_ADDRESS_LINE2 || 'Gulberg Galleria, Main Boulevard, Lahore',
      businessHours: env.VITE_BUSINESS_HOURS || 'Mon–Sat: 9:00 AM – 9:00 PM PST',
      socials: {
        instagram: env.VITE_INSTAGRAM || '',
        facebook: env.VITE_FACEBOOK || '',
        tiktok: env.VITE_TIKTOK || '',
      },
      freeShippingThreshold: Number(env.VITE_FREE_SHIPPING_THRESHOLD) || 3500,
      announcements: ANNOUNCEMENTS as unknown as Prisma.InputJsonValue,
    },
  });

  console.log(
    `Seeded ${INITIAL_CATEGORIES.length} categories, ${INITIAL_PRODUCTS.length} products, ${INITIAL_ORDERS.length} orders, ${INITIAL_SYNC_LOGS.length} logs, ${BLOG_POSTS.length} blog posts, 1 site settings row.`
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
