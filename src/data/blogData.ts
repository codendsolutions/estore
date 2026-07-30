import { BlogPost } from '../types';

// Seed data only — the live Blog page is DB-backed (see /api/blog in
// server.ts) and managed from the admin panel's Blog tab. This array is read
// once by prisma/seed.ts to populate a fresh install; edit posts through the
// admin panel, not this file, once the app is running.
//
// Required fields: id, title, slug (unique, used as the article URL/key),
// category (free text label shown as a pill), targetGender ('women' | 'men' |
// 'unisex' — drives the gender filter chips on the Blog page, 'unisex' shows
// under every filter), author { name, role, avatar }, date, readTime, image,
// excerpt (card/preview text), content (array of strings — one per paragraph),
// tags (array of strings).
// Optional: relatedProductSku — must match an existing Product.sku to link
// the post to a product; omit if there's no matching product.
export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'post-1',
    title: 'The Modern Grooming Guide: 4 Simple Steps to Clear & Energized Skin for Men',
    slug: 'modern-grooming-guide-men-skincare',
    category: "Men's Grooming",
    targetGender: 'men',
    author: {
      name: 'Dr. Tariq Vance',
      role: 'Lead Cosmetic Chemist & Dermatologist',
      avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&q=80&w=300',
    },
    date: 'July 24, 2026',
    readTime: '5 min read',
    image: 'https://images.unsplash.com/photo-1621607512214-68297480165e?auto=format&fit=crop&q=80&w=1200',
    excerpt: 'Ditch the harsh bar soaps. Discover how targeted cleansing, caffeine hydration, and beard conditioning transform male skin textures effortlessly.',
    tags: ["Men's Care", 'Skincare Routine', 'Beard Care', 'Hydration'],
    content: [
      'For decades, men’s skincare was unfairly reduced to quick multi-purpose bar soaps and stinging aftershaves. Modern dermatological science reveals that male facial skin is actually 20% thicker and secretes significantly more sebum than female skin due to testosterone activity.',
      'To prevent ingrown hairs, post-shave irritation, and premature dullness, men need active ingredients formulated specifically for higher oil density without clogging pores.',
      'Step 1: Deep Charcoal Cleanse — Charcoal and Salicylic Acid dissolve trapped excess sebum inside pores without stripping moisture.',
      'Step 2: Soothe Post-Shave Inflammation — Niacinamide and Allantoin immediately calm razor burn and seal micro-tears.',
      'Step 3: Lightweight Caffeine Hydration — Caffeine stimulates microcirculation under eyes, while Hyaluronic Acid provides non-greasy moisture.',
      'Step 4: Beard & Follicle Conditioning — Argan and Rosemary oils soften coarse beard strands and nourish underlying skin to stop beard itch.',
    ],
    relatedProductSku: 'INV-MEN-101',
  },
  {
    id: 'post-2',
    title: 'Glass Skin Unlocked: How Niacinamide & Hyaluronic Acid Form the Ultimate Barrier',
    slug: 'glass-skin-unlocked-niacinamide-hyaluronic',
    category: 'Skincare Science',
    targetGender: 'women',
    author: {
      name: 'Elena Rostova',
      role: 'Master Aesthetician & Skincare Director',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=300',
    },
    date: 'July 20, 2026',
    readTime: '6 min read',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&q=80&w=1200',
    excerpt: 'The secret to translucent, dewy skin lies in pore-refining Niacinamide coupled with multi-molecular weight Hyaluronic Acid.',
    tags: ['Glass Skin', 'Niacinamide', 'Anti-Aging', 'Hydration'],
    content: [
      'Achieving the coveted "glass skin" radiance isn’t about heavy highlighting oils—it stems from flawless skin barrier health, tight pore appearance, and deep cellular hydration.',
      'Niacinamide (Vitamin B3) works by regulating sebum production, smoothing rough texture, and inhibiting melanin transfer to fade dark spots. When combined with Hyaluronic Acid, which holds up to 1,000 times its weight in water, your skin cells instantly plump.',
      'Application Tip: Always layer Hyaluronic Acid onto damp skin right after cleansing. Press gently with warm palms rather than rubbing to lock in water molecules.',
    ],
    relatedProductSku: 'INV-SKIN-201',
  },
  {
    id: 'post-3',
    title: 'The Art of Olfactory Layers: Choosing Your Signature Oud, Amber, & Cedar Fragrance',
    slug: 'art-of-olfactory-layers-signature-fragrance',
    category: 'Fragrance',
    targetGender: 'unisex',
    author: {
      name: 'Julian Sterling',
      role: 'Master Perfumer',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300',
    },
    date: 'July 15, 2026',
    readTime: '4 min read',
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&q=80&w=1200',
    excerpt: 'Fragrance is an invisible signature. Explore the rich harmonies of dark Cambodian Oud, warm Amber blossoms, and crisp Atlas Cedarwood.',
    tags: ['Perfume', 'Oud', 'Cologne', 'Luxury Fragrance'],
    content: [
      'Scent evokes memories faster than any other human sense. The world of luxury perfumery is increasingly abandoning binary gender boundaries in favor of rich, evocative notes like smoky incense, warm amber, and sensual vanilla blossoms.',
      'Understanding Scent Pyramid:',
      '• Top Notes: Sparkling Bergamots & Spiced Cardamom (First 15 minutes)',
      '• Heart Notes: Velvet Rose, Iris, & Wild Jasmine (Hours 1 through 4)',
      '• Base Notes: Cambodian Oud, Tonka Bean, & Atlas Cedarwood (Stays up to 24 hours)',
      'Spritz on warm skin points—wrists, inner elbows, and base of neck—without rubbing your wrists together to keep scent molecules intact.',
    ],
    relatedProductSku: 'INV-FRG-501',
  },
  {
    id: 'post-4',
    title: 'Finding Your Perfect Satin Lipstick & Nude Tint for Every Complexion',
    slug: 'finding-perfect-satin-lipstick-nude-tint',
    category: 'Makeup Artistry',
    targetGender: 'women',
    author: {
      name: 'Aria Thorne',
      role: 'Celebrity Makeup Artist',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300',
    },
    date: 'July 10, 2026',
    readTime: '4 min read',
    image: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&q=80&w=1200',
    excerpt: 'Match your undertone with precision: warm nudes, cool berry tints, and royal crimson satin finishes that stay featherlight.',
    tags: ['Lipstick', 'Beauty Tips', 'Makeup', 'Swatches'],
    content: [
      'Finding the ideal nude lipstick isn’t about matching your skin tone—it’s about harmonizing with your underlying vein hue.',
      'Cool Undertones: Look for berry-infused nudes with subtle pink or mauve bases.',
      'Warm Undertones: Peach, warm honey, and golden terracotta nudes illuminate golden complexions.',
      'Neutral Undertones: You can pull off both classic royal crimson reds and rich mocha chocolates.',
    ],
    relatedProductSku: 'INV-LIP-101',
  },
];
