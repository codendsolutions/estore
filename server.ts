import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { PrismaClient, Prisma } from '@prisma/client';
import { sendOrderEmails } from './server/email.js';
import { OrderStatus, OrderStatusHistory, OrderItem } from './src/types.js';

const app = express();
const PORT = 3000;
const prisma = new PrismaClient();

app.use(express.json({ limit: '10mb' }));

// ---------------------- IMAGE UPLOADS ----------------------
// ponytail: local disk storage under /uploads, served statically. Swap for
// S3/Cloudinary if the app moves to a multi-instance/ephemeral-disk host.
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `img-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, WEBP, or GIF images are allowed'));
  },
});

app.use('/uploads', express.static(UPLOADS_DIR));

// ---------------------- ADMIN AUTH ----------------------
// Minimal single-admin, stateless session: a signed cookie (HMAC of a fixed
// string) proves the holder logged in with ADMIN_PASSWORD. No session store
// needed for a single-operator admin panel; add one if multi-admin/audit
// trails become a requirement.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || 'dev-insecure-secret-change-me';
const SESSION_COOKIE = 'vv_admin_session';

function signSession(): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update('admin-session').digest('hex');
}

function isValidToken(token: string | undefined): boolean {
  if (!token) return false;
  const expected = Buffer.from(signSession());
  const actual = Buffer.from(token);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function readCookie(req: express.Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (isValidToken(readCookie(req, SESSION_COOKIE))) return next();
  res.status(401).json({ error: 'Admin authentication required' });
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (!ADMIN_PASSWORD || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Incorrect password' });
  }
  res.cookie(SESSION_COOKIE, signSession(), {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 12, // 12 hours
  });
  res.json({ success: true });
});

app.get('/api/admin/session', (req, res) => {
  res.json({ authenticated: isValidToken(readCookie(req, SESSION_COOKIE)) });
});

app.post('/api/admin/logout', (req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.json({ success: true });
});

// Image upload (admin panel — product/blog cover images)
app.post('/api/upload', requireAdmin, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message });
    if (!req.file) return res.status(400).json({ error: 'No image file provided' });
    res.json({ url: `/uploads/${req.file.filename}` });
  });
});

// ---------------------- API ROUTES ----------------------

// Health check
app.get('/api/health', async (req, res) => {
  const [storeItems, ordersCount] = await Promise.all([prisma.product.count(), prisma.order.count()]);
  res.json({ status: 'ok', storeItems, ordersCount });
});

// Categories Endpoints (Dynamic Category Catalog Support)
app.get('/api/categories', async (req, res) => {
  const categories = await prisma.category.findMany();
  res.json(categories);
});

app.post('/api/categories', requireAdmin, async (req, res) => {
  const { name, slug, description, iconName } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Category name is required' });
  }
  const id = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const existing = await prisma.category.findUnique({ where: { id } });
  if (existing) {
    return res.json(existing);
  }

  const newCat = await prisma.category.create({
    data: {
      id,
      name,
      slug: id,
      description: description || `All items in ${name}`,
      iconName: iconName || 'Package',
      itemCount: 0,
    },
  });

  await prisma.inventorySyncLog.create({
    data: {
      id: `log-${Date.now()}`,
      type: 'category_added',
      description: `New Category added: "${name}" (ID: ${id})`,
      source: 'Admin Dashboard',
    },
  });

  res.status(201).json(newCat);
});

app.put('/api/categories/:id', requireAdmin, async (req, res) => {
  const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: 'Category not found' });
  }
  const { name, description, iconName, image } = req.body;
  const updated = await prisma.category.update({
    where: { id: req.params.id },
    data: { name, description, iconName, image },
  });
  res.json(updated);
});

app.delete('/api/categories/:id', requireAdmin, async (req, res) => {
  const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: 'Category not found' });
  }
  if (existing.itemCount > 0) {
    return res.status(400).json({ error: `Cannot delete "${existing.name}" — it still has ${existing.itemCount} product(s). Move or delete them first.` });
  }
  await prisma.category.delete({ where: { id: req.params.id } });
  res.json({ message: 'Category removed', category: existing });
});

// Products API
app.get('/api/products', async (req, res) => {
  const { category, search, status, inStock } = req.query;
  const where: Prisma.ProductWhereInput = {};

  if (category && category !== 'all') {
    where.OR = [
      { categoryId: category as string },
      { categoryName: { equals: category as string, mode: 'insensitive' } },
    ];
  }

  if (search) {
    const q = search as string;
    where.AND = [
      {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { sku: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { categoryName: { contains: q, mode: 'insensitive' } },
        ],
      },
    ];
  }

  if (status) {
    where.status = status as string;
  }

  if (inStock === 'true') {
    where.stockQuantity = { gt: 0 };
  }

  const items = await prisma.product.findMany({ where, orderBy: { createdAt: 'desc' } });
  res.json(items);
});

app.get('/api/products/:id', async (req, res) => {
  const item = await prisma.product.findFirst({
    where: { OR: [{ id: req.params.id }, { sku: req.params.id }, { slug: req.params.id }] },
  });
  if (!item) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(item);
});

app.post('/api/products', requireAdmin, async (req, res) => {
  const {
    title, categoryId, categoryName, price, compareAtPrice, costPrice, stockQuantity, sku, description, image,
    details, variants, shadeOrVariantType, targetGender, isBestSeller, isFeatured, seoTitle, seoDescription,
    lowStockThreshold, galleryImages,
  } = req.body;

  if (!title || price === undefined) {
    return res.status(400).json({ error: 'Product title and price are required' });
  }

  const newId = `prod-${Date.now()}`;
  const generatedSku = sku || `INV-SKU-${Math.floor(100 + Math.random() * 900)}`;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  // Resolve category name if missing
  let resolvedCatName = categoryName;
  if (categoryId && !resolvedCatName) {
    const cat = await prisma.category.findUnique({ where: { id: categoryId } });
    if (cat) resolvedCatName = cat.name;
  }
  if (!resolvedCatName) resolvedCatName = 'General';

  const resolvedCategoryId = categoryId || 'general';

  const newProduct = await prisma.product.create({
    data: {
      id: newId,
      sku: generatedSku,
      title,
      slug,
      categoryId: resolvedCategoryId,
      categoryName: resolvedCatName,
      price: Number(price),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
      costPrice: costPrice ? Number(costPrice) : undefined,
      stockQuantity: stockQuantity !== undefined ? Number(stockQuantity) : 10,
      lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 5,
      status: 'active',
      image: image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=800',
      galleryImages: galleryImages ?? Prisma.JsonNull,
      description: description || `${title} - High quality product in ${resolvedCatName}.`,
      targetGender: targetGender || undefined,
      shadeOrVariantType: shadeOrVariantType || undefined,
      variants: variants ?? Prisma.JsonNull,
      details: details ?? {},
      isBestSeller: !!isBestSeller,
      isFeatured: !!isFeatured,
      seoTitle: seoTitle || `${title} | Velvet & Vow Cosmetics`,
      seoDescription: seoDescription || description || `Buy ${title} online. Premium cosmetics with fast delivery.`,
    },
  });

  // Update category item count
  const itemCount = await prisma.product.count({ where: { categoryId: resolvedCategoryId } });
  await prisma.category.updateMany({ where: { id: resolvedCategoryId }, data: { itemCount } });

  await prisma.inventorySyncLog.create({
    data: {
      id: `log-${Date.now()}`,
      type: 'manual_add',
      description: `Added product "${title}" (SKU: ${generatedSku}) with stock ${newProduct.stockQuantity}`,
      source: 'Admin Dashboard',
    },
  });

  res.status(201).json(newProduct);
});

app.put('/api/products/:id', requireAdmin, async (req, res) => {
  const existing = await prisma.product.findFirst({
    where: { OR: [{ id: req.params.id }, { sku: req.params.id }] },
  });
  if (!existing) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const prevCategoryId = existing.categoryId;
  const updated = await prisma.product.update({
    where: { id: existing.id },
    data: { ...req.body, id: undefined },
  });

  // Keep category item counts accurate if the product's category changed.
  if (req.body.categoryId && req.body.categoryId !== prevCategoryId) {
    for (const catId of [prevCategoryId, req.body.categoryId]) {
      const itemCount = await prisma.product.count({ where: { categoryId: catId } });
      await prisma.category.updateMany({ where: { id: catId }, data: { itemCount } });
    }
  }

  await prisma.inventorySyncLog.create({
    data: {
      id: `log-${Date.now()}`,
      type: 'manual_edit',
      description: `Updated product "${updated.title}" (SKU: ${updated.sku}). New stock: ${updated.stockQuantity}`,
      source: 'Admin Dashboard',
    },
  });

  res.json(updated);
});

app.delete('/api/products/:id', requireAdmin, async (req, res) => {
  const existing = await prisma.product.findFirst({
    where: { OR: [{ id: req.params.id }, { sku: req.params.id }] },
  });
  if (!existing) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const removed = await prisma.product.delete({ where: { id: existing.id } });

  const itemCount = await prisma.product.count({ where: { categoryId: removed.categoryId } });
  await prisma.category.updateMany({ where: { id: removed.categoryId }, data: { itemCount } });

  res.json({ message: 'Product removed', product: removed });
});

// Orders API — full order list exposes customer PII, so it's admin-only.
// Individual tracking (by order number/email) stays public below.
app.get('/api/orders', requireAdmin, async (req, res) => {
  const orders = await prisma.order.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(orders);
});

// Track Order Endpoint (Accessible by Customer via Order Number e.g. INV-2026-8942 or Email)
app.get('/api/orders/track/:query', async (req, res) => {
  const query = req.params.query.trim();
  const matched = await prisma.order.findMany({
    where: {
      OR: [
        { orderNumber: { equals: query, mode: 'insensitive' } },
        { customerEmail: { equals: query, mode: 'insensitive' } },
        { id: { equals: query, mode: 'insensitive' } },
      ],
    },
  });

  if (!matched.length) {
    return res.status(404).json({ error: `No order found for "${req.params.query}". Please double check your Order Number (e.g., INV-2026-8942) or email.` });
  }

  res.json(matched);
});

// Create Order (From Web Storefront Checkout)
app.post('/api/orders', async (req, res) => {
  const { customerName, customerEmail, customerPhone, shippingAddress, city, postalCode, paymentMethod, items, notes } = req.body;

  if (!customerName || !customerEmail || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer details and items are required' });
  }

  // Generate Unique Software Order Number format (e.g. INV-2026-8945)
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `INV-2026-${randomNum}`;
  const orderId = `ord-${Date.now()}`;

  let subtotal = 0;
  const processedItems: OrderItem[] = items.map((it: any) => {
    subtotal += it.price * it.quantity;
    return {
      productId: it.productId,
      title: it.title,
      sku: it.sku || 'SKU-GEN',
      quantity: it.quantity,
      price: it.price,
      selectedVariantName: it.selectedVariantName || undefined,
      image: it.image || 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&q=80&w=800',
    };
  });

  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  const freeShippingThreshold = settings?.freeShippingThreshold ?? (Number(process.env.FREE_SHIPPING_THRESHOLD) || 3500);
  const shippingFee = subtotal >= freeShippingThreshold ? 0 : 250;
  const totalAmount = subtotal + shippingFee;

  const now = new Date().toISOString();

  const statusHistory: OrderStatusHistory[] = [
    {
      status: 'Order Received',
      timestamp: now,
      note: `Order submitted on storefront. Software Order Number assigned: ${orderNumber}`,
    },
    {
      status: 'Stock Reserved',
      timestamp: new Date(Date.now() + 1000).toISOString(),
      note: `Inventory Software deducted ${items.length} item line(s) from warehouse stock.`,
    },
  ];

  const emailDetails = {
    sentAt: now,
    recipient: customerEmail,
    subject: `Order Confirmation #${orderNumber} - Velvet & Vow Cosmetics`,
    previewText: `Dear ${customerName}, your order #${orderNumber} has been received and stock reserved in our inventory software system!`,
  };

  // Deduct stock + create the order + log atomically so a partial failure never
  // leaves stock decremented without a matching order (or vice versa).
  const newOrder = await prisma.$transaction(async (tx) => {
    for (const it of items) {
      const prod = await tx.product.findFirst({ where: { OR: [{ id: it.productId }, { sku: it.sku }] } });
      if (!prod) continue;

      const newStock = Math.max(0, prod.stockQuantity - it.quantity);
      let newVariants = prod.variants;
      if (it.selectedVariantName && Array.isArray(prod.variants)) {
        newVariants = (prod.variants as any[]).map((v) =>
          v.name === it.selectedVariantName ? { ...v, stock: Math.max(0, v.stock - it.quantity) } : v
        );
      }

      await tx.product.update({
        where: { id: prod.id },
        data: { stockQuantity: newStock, variants: newVariants ?? Prisma.JsonNull },
      });
    }

    const created = await tx.order.create({
      data: {
        id: orderId,
        orderNumber,
        customerName,
        customerEmail,
        customerPhone,
        shippingAddress,
        city,
        postalCode,
        paymentMethod: paymentMethod || 'cod',
        paymentStatus: paymentMethod === 'card' ? 'paid' : 'unpaid',
        orderStatus: 'Order Received',
        statusHistory: statusHistory as unknown as Prisma.InputJsonValue,
        items: processedItems as unknown as Prisma.InputJsonValue,
        subtotal,
        shippingFee,
        totalAmount,
        notes: notes || undefined,
        emailSent: true,
        emailDetails: emailDetails as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.inventorySyncLog.create({
      data: {
        id: `log-${Date.now()}`,
        type: 'order_deduction',
        description: `Order #${orderNumber} placed by ${customerName}. Deducted stock for ${items.length} item(s).`,
        source: 'Storefront Checkout',
        details: { orderNumber, totalAmount, itemsCount: items.length },
      },
    });

    return created;
  });

  // Send real confirmation + fulfillment emails when SMTP is configured. If it
  // isn't (local dev), keep the simulated emailSent/emailDetails set above so
  // the UI preview still works and checkout never fails because of mail.
  try {
    const emailResult = await sendOrderEmails(newOrder as any);
    if (emailResult.sent) {
      await prisma.order.update({
        where: { id: newOrder.id },
        data: {
          emailSent: true,
          emailDetails: {
            sentAt: emailResult.sentAt!,
            recipient: customerEmail,
            subject: emailDetails.subject,
            previewText: emailDetails.previewText,
          } as unknown as Prisma.InputJsonValue,
        },
      });
    }
  } catch (err) {
    console.error(`Failed to send order emails for ${orderNumber}:`, err);
  }

  const finalOrder = await prisma.order.findUnique({ where: { id: newOrder.id } });
  res.status(201).json(finalOrder);
});

// Update Order Status (Admin Panel)
app.put('/api/orders/:id/status', requireAdmin, async (req, res) => {
  const { status, note, courierName, trackingCode } = req.body;
  const order = await prisma.order.findFirst({ where: { OR: [{ id: req.params.id }, { orderNumber: req.params.id }] } });

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const validStatuses: OrderStatus[] = [
    'Order Received',
    'Stock Reserved',
    'Processing & Packing',
    'Dispatched',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
  ];

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ error: `Invalid status "${status}". Allowed: ${validStatuses.join(', ')}` });
  }

  const statusHistory = (order.statusHistory as unknown as OrderStatusHistory[]).concat({
    status,
    timestamp: new Date().toISOString(),
    note: note || `Order status updated to "${status}" via Admin Panel`,
  });

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      orderStatus: status,
      courierName: courierName || undefined,
      trackingCode: trackingCode || undefined,
      statusHistory: statusHistory as unknown as Prisma.InputJsonValue,
    },
  });

  await prisma.inventorySyncLog.create({
    data: {
      id: `log-${Date.now()}`,
      type: 'status_update',
      description: `Order #${order.orderNumber} status changed to "${status}"`,
      source: 'Admin Dashboard',
    },
  });

  res.json(updated);
});

// Blog API
app.get('/api/blog', async (req, res) => {
  const posts = await prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(posts);
});

app.get('/api/blog/:slug', async (req, res) => {
  const post = await prisma.blogPost.findUnique({ where: { slug: req.params.slug } });
  if (!post) {
    return res.status(404).json({ error: 'Blog post not found' });
  }
  res.json(post);
});

app.post('/api/blog', requireAdmin, async (req, res) => {
  const { title, category, targetGender, author, date, readTime, image, excerpt, content, tags, relatedProductSku, slug } = req.body;

  if (!title || !author) {
    return res.status(400).json({ error: 'Blog title and author are required' });
  }

  const finalSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const post = await prisma.blogPost.create({
    data: {
      id: `post-${Date.now()}`,
      title,
      slug: finalSlug,
      category: category || 'General',
      targetGender: targetGender || 'unisex',
      author,
      date: date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      readTime: readTime || '5 min read',
      image: image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=1200',
      excerpt: excerpt || '',
      content: Array.isArray(content) ? content : [],
      tags: Array.isArray(tags) ? tags : [],
      relatedProductSku: relatedProductSku || undefined,
    },
  });

  res.status(201).json(post);
});

app.put('/api/blog/:id', requireAdmin, async (req, res) => {
  const existing = await prisma.blogPost.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: 'Blog post not found' });
  }
  const updated = await prisma.blogPost.update({ where: { id: req.params.id }, data: { ...req.body, id: undefined } });
  res.json(updated);
});

app.delete('/api/blog/:id', requireAdmin, async (req, res) => {
  const existing = await prisma.blogPost.findUnique({ where: { id: req.params.id } });
  if (!existing) {
    return res.status(404).json({ error: 'Blog post not found' });
  }
  await prisma.blogPost.delete({ where: { id: req.params.id } });
  res.json({ message: 'Blog post removed', post: existing });
});

// Site Settings API (branding, contact, commerce, announcements)
app.get('/api/settings', async (req, res) => {
  const settings = await prisma.siteSettings.findUnique({ where: { id: 1 } });
  res.json(settings);
});

app.put('/api/settings', requireAdmin, async (req, res) => {
  const { id, ...data } = req.body;
  const updated = await prisma.siteSettings.update({ where: { id: 1 }, data });
  res.json(updated);
});

// Internal admin activity log
app.get('/api/inventory/logs', requireAdmin, async (req, res) => {
  const logs = await prisma.inventorySyncLog.findMany({ orderBy: { timestamp: 'desc' }, take: 50 });
  res.json(logs);
});

// ---------------------- VITE / STATIC INTEGRATION ----------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening at http://localhost:${PORT}`);
  });
}

startServer();
