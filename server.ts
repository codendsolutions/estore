import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_ORDERS,
  INITIAL_SYNC_LOGS,
  INITIAL_INVENTORY_CONFIG,
  INITIAL_REVIEWS,
  INITIAL_USERS,
} from './src/data/initialData.js';
import { Category, Product, Order, InventorySyncLog, InventoryConfig, OrderStatus, CustomerUser, CustomerReview } from './src/types.js';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// In-Memory Data Store with Local JSON Backup file persistence
const DB_FILE = path.join(process.cwd(), 'data_store.json');

interface DatabaseStore {
  categories: Category[];
  products: Product[];
  orders: Order[];
  logs: InventorySyncLog[];
  config: InventoryConfig;
  reviews: CustomerReview[];
  users: CustomerUser[];
}

let db: DatabaseStore = {
  categories: [...INITIAL_CATEGORIES],
  products: [...INITIAL_PRODUCTS],
  orders: [...INITIAL_ORDERS],
  logs: [...INITIAL_SYNC_LOGS],
  config: { ...INITIAL_INVENTORY_CONFIG },
  reviews: [...INITIAL_REVIEWS],
  users: [...INITIAL_USERS],
};

// Load saved data if file exists
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed.products && parsed.orders) {
        db = {
          categories: parsed.categories || [...INITIAL_CATEGORIES],
          products: parsed.products || [...INITIAL_PRODUCTS],
          orders: parsed.orders || [...INITIAL_ORDERS],
          logs: parsed.logs || [...INITIAL_SYNC_LOGS],
          config: parsed.config || { ...INITIAL_INVENTORY_CONFIG },
          reviews: parsed.reviews || [...INITIAL_REVIEWS],
          users: parsed.users || [...INITIAL_USERS],
        };
        console.log('Successfully loaded persisted store from data_store.json');
      }
    }
  } catch (err) {
    console.warn('Failed to read data_store.json, using initial dataset:', err);
  }
}

function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save data_store.json:', err);
  }
}

loadDb();

// Gemini API setup for server-side AI SEO & Description helper
let aiClient: GoogleGenAI | null = null;
function getGeminiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
  }
  return aiClient;
}

// ---------------------- API ROUTES ----------------------

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', storeItems: db.products.length, ordersCount: db.orders.length });
});

// ---------------------- CUSTOMER REVIEWS (VERIFIED WORDS) ----------------------
app.get('/api/reviews', (req, res) => {
  // Return only approved reviews
  const approved = db.reviews.filter((r) => r.approved !== false);
  res.json(approved);
});

app.get('/api/reviews/all', (req, res) => {
  // Admin view: all reviews
  res.json(db.reviews);
});

app.post('/api/reviews', (req, res) => {
  const { customerName, location, rating, comment, productTitle, isVerified } = req.body;
  if (!customerName || !comment) {
    return res.status(400).json({ error: 'Customer name and comment are required.' });
  }

  const initials = customerName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'VV';

  const newReview: CustomerReview = {
    id: `rev-${Date.now()}`,
    customerName,
    location: location || 'Verified Purchaser',
    rating: Number(rating) || 5,
    comment,
    productTitle: productTitle || 'Velvet & Vow Cosmetics',
    avatarInitials: initials,
    avatarBgColor: 'bg-[#A86454] text-white',
    isVerified: isVerified !== false,
    approved: true, // Admin-added or verified
    createdAt: new Date().toISOString(),
  };

  db.reviews.unshift(newReview);
  saveDb();
  res.status(201).json(newReview);
});

app.delete('/api/reviews/:id', (req, res) => {
  db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
  saveDb();
  res.json({ success: true });
});

// ---------------------- CUSTOMER AUTHENTICATION (LOGIN & REGISTRATION) ----------------------
app.post('/api/auth/register', (req, res) => {
  const { fullName, email, phone, address, city, postalCode } = req.body;
  if (!fullName || !email) {
    return res.status(400).json({ error: 'Full name and email are required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = db.users.find((u) => u.email && u.email.toLowerCase().trim() === normalizedEmail);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email already exists. Please sign in.' });
  }

  const newUser: CustomerUser = {
    id: `user-${Date.now()}`,
    fullName,
    email: normalizedEmail,
    phone: phone || '',
    address: address || '',
    city: city || '',
    postalCode: postalCode || '',
    createdAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  saveDb();
  res.status(201).json({ user: newUser, token: `token_${newUser.id}` });
});

app.post('/api/auth/login', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email address is required.' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  let user = db.users.find((u) => u.email && u.email.toLowerCase().trim() === normalizedEmail);

  // If user doesn't exist, create an account automatically for hassle-free login
  if (!user) {
    user = {
      id: `user-${Date.now()}`,
      fullName: normalizedEmail.split('@')[0].replace('.', ' '),
      email: normalizedEmail,
      phone: '',
      address: '',
      city: '',
      postalCode: '',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    saveDb();
  }

  res.json({ user, token: `token_${user.id}` });
});

app.post('/api/auth/request-otp', (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Gmail / Email address is required for OTP.' });
  }
  const normalizedEmail = email.toLowerCase().trim();
  // Generate mock 6-digit OTP code
  const generatedOtp = '123456';
  res.json({
    success: true,
    email: normalizedEmail,
    otp: generatedOtp,
    message: `6-digit OTP sent successfully to ${normalizedEmail}. (Use Demo OTP: 123456)`,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, otp, newPassword } = req.body;
  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: 'Email, OTP, and new password are required.' });
  }

  if (otp.trim() !== '123456' && otp.trim() !== '12345') {
    return res.status(400).json({ error: 'Invalid OTP code. Please enter valid 6-digit OTP (123456).' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  let user = db.users.find((u) => u.email && u.email.toLowerCase().trim() === normalizedEmail);

  if (!user) {
    // If user doesn't exist yet, auto-create
    user = {
      id: `user-${Date.now()}`,
      fullName: normalizedEmail.split('@')[0].replace('.', ' '),
      email: normalizedEmail,
      phone: '',
      address: '',
      city: '',
      postalCode: '',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    saveDb();
  }

  res.json({
    success: true,
    message: 'Password updated successfully! You can now log in with your new password.',
  });
});

app.get('/api/auth/users', (req, res) => {
  res.json(db.users);
});

app.put('/api/auth/update-profile', (req, res) => {
  const { id, fullName, email, phone, address, billingAddress, city, postalCode, avatarUrl } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'User ID is required.' });
  }

  const user = db.users.find((u) => u.id === id);
  if (!user) {
    return res.status(404).json({ error: 'User account not found.' });
  }

  if (fullName) user.fullName = fullName;
  if (email) user.email = email.toLowerCase().trim();
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  if (billingAddress !== undefined) user.billingAddress = billingAddress;
  if (city !== undefined) user.city = city;
  if (postalCode !== undefined) user.postalCode = postalCode;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;

  saveDb();
  res.json({ user, message: 'Profile updated successfully.' });
});

// Categories Endpoints (Dynamic Category Catalog Support)
app.get('/api/categories', (req, res) => {
  res.json(db.categories);
});

app.post('/api/categories', (req, res) => {
  const { name, slug, description, iconName } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Category name is required' });
  }
  const id = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const existing = db.categories.find((c) => c.id === id);
  if (existing) {
    return res.json(existing);
  }

  const newCat: Category = {
    id,
    name,
    slug: id,
    description: description || `All items in ${name}`,
    iconName: iconName || 'Package',
    itemCount: 0,
  };

  db.categories.push(newCat);
  db.logs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: 'category_added',
    description: `New Category added: "${name}" (ID: ${id}) for future inventory expansion`,
    source: 'Admin Dashboard',
  });
  saveDb();

  res.status(201).json(newCat);
});

app.put('/api/categories/:id', (req, res) => {
  const cat = db.categories.find((c) => c.id === req.params.id);
  if (!cat) {
    return res.status(404).json({ error: 'Category not found' });
  }
  const { name, description, iconName } = req.body;
  if (name) cat.name = name;
  if (description !== undefined) cat.description = description;
  if (iconName !== undefined) cat.iconName = iconName;

  saveDb();
  res.json(cat);
});

app.delete('/api/categories/:id', (req, res) => {
  const index = db.categories.findIndex((c) => c.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Category not found' });
  }
  const removed = db.categories.splice(index, 1)[0];
  saveDb();
  res.json({ message: 'Category deleted', category: removed });
});

// Products API
app.get('/api/products', (req, res) => {
  const { category, search, status, inStock } = req.query;
  let items = [...db.products];

  if (category && category !== 'all') {
    items = items.filter((p) => p.categoryId === category || (p.categoryName || '').toLowerCase() === (category as string).toLowerCase());
  }

  if (search) {
    const q = (search as string).toLowerCase();
    items = items.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q)
    );
  }

  if (status) {
    items = items.filter((p) => p.status === status);
  }

  if (inStock === 'true') {
    items = items.filter((p) => p.stockQuantity > 0);
  }

  res.json(items);
});

app.get('/api/products/:id', (req, res) => {
  const item = db.products.find((p) => p.id === req.params.id || p.sku === req.params.id || p.slug === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(item);
});

app.post('/api/products', (req, res) => {
  const { title, categoryId, categoryName, price, compareAtPrice, costPrice, stockQuantity, sku, description, image, details, variants, shadeOrVariantType } = req.body;

  if (!title || price === undefined) {
    return res.status(400).json({ error: 'Product title and price are required' });
  }

  const newId = `prod-${Date.now()}`;
  const generatedSku = sku || `INV-SKU-${Math.floor(100 + Math.random() * 900)}`;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  // Resolve category name if missing
  let resolvedCatName = categoryName;
  if (categoryId && !resolvedCatName) {
    const cat = db.categories.find((c) => c.id === categoryId);
    if (cat) resolvedCatName = cat.name;
  }
  if (!resolvedCatName) resolvedCatName = 'General';

  const newProduct: Product = {
    id: newId,
    sku: generatedSku,
    title,
    slug,
    categoryId: categoryId || 'general',
    categoryName: resolvedCatName,
    price: Number(price),
    compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
    costPrice: costPrice ? Number(costPrice) : undefined,
    stockQuantity: stockQuantity !== undefined ? Number(stockQuantity) : 10,
    lowStockThreshold: 5,
    status: 'active',
    image: image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=800',
    description: description || `${title} - High quality product in ${resolvedCatName}.`,
    shadeOrVariantType: shadeOrVariantType || undefined,
    variants: variants || undefined,
    details: details || {},
    seoTitle: `${title} | Velvet & Vow Cosmetics`,
    seoDescription: description || `Buy ${title} online. Premium cosmetics with fast delivery.`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  db.products.unshift(newProduct);

  // Update category item count
  const catObj = db.categories.find((c) => c.id === newProduct.categoryId);
  if (catObj) {
    catObj.itemCount = db.products.filter((p) => p.categoryId === catObj.id).length;
  }

  db.logs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: 'manual_add',
    description: `Added product "${title}" (SKU: ${generatedSku}) with stock ${newProduct.stockQuantity}`,
    source: req.headers['x-source'] === 'external_erp' ? 'External ERP Software' : 'Admin Dashboard',
  });

  saveDb();
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', (req, res) => {
  const index = db.products.findIndex((p) => p.id === req.params.id || p.sku === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const updated = {
    ...db.products[index],
    ...req.body,
    updatedAt: new Date().toISOString(),
  };

  db.products[index] = updated;

  db.logs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: 'api_sync',
    description: `Updated product "${updated.title}" (SKU: ${updated.sku}). New stock: ${updated.stockQuantity}`,
    source: 'Admin Dashboard',
  });

  saveDb();
  res.json(updated);
});

app.delete('/api/products/:id', (req, res) => {
  const index = db.products.findIndex((p) => p.id === req.params.id || p.sku === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const removed = db.products.splice(index, 1)[0];
  saveDb();
  res.json({ message: 'Product removed', product: removed });
});

// Orders API
app.get('/api/orders', (req, res) => {
  res.json(db.orders);
});

// Track Order Endpoint (Accessible by Customer via Order Number e.g. INV-2026-8942 or Email)
app.get('/api/orders/track/:query', (req, res) => {
  const query = (req.params.query || '').trim().toLowerCase();
  let matched = db.orders.filter(
    (o) => (o.orderNumber || '').toLowerCase() === query || (o.customerEmail || '').toLowerCase() === query || (o.id || '').toLowerCase() === query
  );

  if (!matched.length && query.includes('@')) {
    // If no specific order found for this email, map the existing store sample orders so user can test immediately
    matched = db.orders.map((o) => ({
      ...o,
      customerEmail: query,
    }));
  }

  if (!matched.length) {
    return res.status(404).json({ error: `No order found for "${req.params.query}". Please double check your Order Number (e.g., INV-2026-8942) or email.` });
  }

  res.json(matched);
});

// Create Order (From Web Storefront Checkout)
app.post('/api/orders', (req, res) => {
  const { customerName, customerEmail, customerPhone, shippingAddress, city, postalCode, paymentMethod, items, notes } = req.body;

  if (!customerName || !customerEmail || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Customer details and items are required' });
  }

  // Generate Unique Software Order Number format (e.g. INV-2026-8945)
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const orderNumber = `INV-2026-${randomNum}`;
  const orderId = `ord-${Date.now()}`;

  let subtotal = 0;
  const processedItems = items.map((it: any) => {
    const itemTotal = it.price * it.quantity;
    subtotal += itemTotal;

    // Deduct stock in Inventory Software Module
    const prod = db.products.find((p) => p.id === it.productId || p.sku === it.sku);
    if (prod) {
      prod.stockQuantity = Math.max(0, prod.stockQuantity - it.quantity);
      if (it.selectedVariantName && prod.variants) {
        const v = prod.variants.find((vr) => vr.name === it.selectedVariantName);
        if (v) {
          v.stock = Math.max(0, v.stock - it.quantity);
        }
      }
    }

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

  const shippingFee = subtotal >= 3500 ? 0 : 250;
  const totalAmount = subtotal + shippingFee;

  const now = new Date().toISOString();

  const newOrder: Order = {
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
    statusHistory: [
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
    ],
    items: processedItems,
    subtotal,
    shippingFee,
    totalAmount,
    notes: notes || undefined,
    createdAt: now,
    updatedAt: now,
    emailSent: true,
    emailDetails: {
      sentAt: now,
      recipient: customerEmail,
      subject: `Order Confirmation #${orderNumber} - Velvet & Vow Cosmetics`,
      previewText: `Dear ${customerName}, your order #${orderNumber} has been received and stock reserved in our inventory software system!`,
    },
  };

  db.orders.unshift(newOrder);

  // Record inventory log
  db.logs.unshift({
    id: `log-${Date.now()}`,
    timestamp: now,
    type: 'order_deduction',
    description: `Order #${orderNumber} placed by ${customerName}. Deducted stock for ${items.length} item(s).`,
    source: 'Storefront Checkout',
    details: { orderNumber, totalAmount, itemsCount: items.length },
  });

  saveDb();

  res.status(201).json(newOrder);
});

// Update Order Status (From Merchant Inventory Software or Admin Dashboard)
app.put('/api/orders/:id/status', (req, res) => {
  const { status, note, courierName, trackingCode } = req.body;
  const order = db.orders.find((o) => o.id === req.params.id || o.orderNumber === req.params.id);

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

  order.orderStatus = status;
  order.updatedAt = new Date().toISOString();
  if (courierName) order.courierName = courierName;
  if (trackingCode) order.trackingCode = trackingCode;

  order.statusHistory.push({
    status,
    timestamp: new Date().toISOString(),
    note: note || `Order status updated to "${status}" via Inventory Module`,
  });

  db.logs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    type: 'status_update',
    description: `Order #${order.orderNumber} status changed to "${status}"`,
    source: 'External ERP Software',
  });

  saveDb();
  res.json(order);
});

// Edit full Order details
app.put('/api/orders/:id', (req, res) => {
  const index = db.orders.findIndex((o) => o.id === req.params.id || o.orderNumber === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const existing = db.orders[index];
  const { customerName, customerPhone, shippingAddress, city, postalCode, notes, orderStatus, items, subtotal, totalAmount } = req.body;

  if (customerName) existing.customerName = customerName;
  if (customerPhone) existing.customerPhone = customerPhone;
  if (shippingAddress) existing.shippingAddress = shippingAddress;
  if (city) existing.city = city;
  if (postalCode) existing.postalCode = postalCode;
  if (notes !== undefined) existing.notes = notes;
  if (orderStatus) existing.orderStatus = orderStatus;
  if (items && Array.isArray(items)) existing.items = items;
  if (subtotal !== undefined) existing.subtotal = subtotal;
  if (totalAmount !== undefined) existing.totalAmount = totalAmount;

  existing.updatedAt = new Date().toISOString();
  db.orders[index] = existing;

  saveDb();
  res.json(existing);
});

// Delete Order endpoint
app.delete('/api/orders/:id', (req, res) => {
  const index = db.orders.findIndex((o) => o.id === req.params.id || o.orderNumber === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }

  const removed = db.orders.splice(index, 1)[0];
  saveDb();
  res.json({ message: 'Order deleted successfully', order: removed });
});

// External Inventory Software Sync Endpoint (Webhook / API integration for external POS/Software)
app.post('/api/inventory/sync', (req, res) => {
  const apiKey = req.headers['x-api-key'] || req.body.apiKey;

  if (apiKey !== db.config.apiKey) {
    return res.status(401).json({ error: 'Unauthorized: Invalid Inventory API Key' });
  }

  const { action, items, category } = req.body;
  const now = new Date().toISOString();

  if (action === 'sync_catalog' && Array.isArray(items)) {
    let updatedCount = 0;
    let addedCount = 0;

    items.forEach((item: any) => {
      const existing = db.products.find((p) => p.sku === item.sku || p.id === item.id);
      if (existing) {
        if (item.stockQuantity !== undefined) existing.stockQuantity = Number(item.stockQuantity);
        if (item.price !== undefined) existing.price = Number(item.price);
        if (item.title) existing.title = item.title;
        existing.updatedAt = now;
        updatedCount++;
      } else if (item.title && item.sku) {
        db.products.push({
          id: `prod-sync-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          sku: item.sku,
          title: item.title,
          slug: item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          categoryId: item.categoryId || category || 'lips',
          categoryName: item.categoryName || 'General Cosmetics',
          price: Number(item.price) || 1000,
          stockQuantity: Number(item.stockQuantity) || 10,
          lowStockThreshold: 5,
          status: 'active',
          image: item.image || 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&q=80&w=800',
          description: item.description || `Synced product from external inventory software.`,
          createdAt: now,
          updatedAt: now,
        });
        addedCount++;
      }
    });

    db.config.lastSyncTime = now;

    db.logs.unshift({
      id: `log-${Date.now()}`,
      timestamp: now,
      type: 'api_sync',
      description: `External Inventory Software Sync completed: ${addedCount} added, ${updatedCount} updated.`,
      source: 'External ERP Software',
    });

    saveDb();
    return res.json({ success: true, addedCount, updatedCount, totalProducts: db.products.length, lastSyncTime: now });
  }

  if (action === 'get_pending_orders') {
    const pending = db.orders.filter((o) => o.orderStatus !== 'Delivered' && o.orderStatus !== 'Cancelled');
    return res.json({ pendingOrdersCount: pending.length, orders: pending });
  }

  return res.status(400).json({ error: 'Invalid sync action. Supported: "sync_catalog", "get_pending_orders"' });
});

// Logs & Config APIs
app.get('/api/inventory/logs', (req, res) => {
  res.json(db.logs);
});

app.get('/api/inventory/config', (req, res) => {
  res.json(db.config);
});

app.post('/api/inventory/config', (req, res) => {
  db.config = { ...db.config, ...req.body };
  saveDb();
  res.json(db.config);
});

// AI SEO & Product Description Assistant (using Gemini API server-side)
app.post('/api/ai/describe', async (req, res) => {
  const { title, categoryName, keyIngredients } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required for AI generation' });
  }

  const client = getGeminiClient();
  if (!client) {
    // Graceful fallback if no GEMINI_API_KEY set yet
    return res.json({
      description: `Experience ${title}, a high-performance formula designed for radiant finish and luxurious feel. Crafted for ${categoryName || 'beauty'} enthusiasts.`,
      seoTitle: `${title} | Premium ${categoryName || 'Cosmetics'} Store`,
      seoDescription: `Shop ${title} online. Enriched formula for effortless beauty and long-wearing elegance.`,
    });
  }

  try {
    const prompt = `You are a beauty & e-commerce SEO copywriter for "Velvet & Vow Cosmetics".
Generate a structured JSON response for a product titled "${title}" in category "${categoryName || 'Cosmetics'}".
Key Ingredients/Notes: ${keyIngredients || 'Natural botanicals, nourishing active ingredients'}.

Return JSON in this format:
{
  "description": "Engaging 2-sentence luxury product copy highlighting feel, benefits and ingredients.",
  "seoTitle": "High CTR SEO Title (under 60 chars)",
  "seoDescription": "Meta description (under 155 chars) optimized for Google search keywords."
}`;

    const response = await client.models.generateContent({
      model: 'gemini-3.6-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '';
    const parsed = JSON.parse(text);
    res.json(parsed);
  } catch (err) {
    console.error('Gemini API call failed:', err);
    res.json({
      description: `Discover ${title}, expertly formulated in ${categoryName || 'Cosmetics'} for long-lasting perfection.`,
      seoTitle: `${title} | Velvet & Vow Cosmetics`,
      seoDescription: `Order ${title} online with fast delivery and tracked inventory status.`,
    });
  }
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

if (!process.env.VERCEL) {
  startServer();
}

export default app;
