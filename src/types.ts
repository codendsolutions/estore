export interface CustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  billingAddress?: string;
  city?: string;
  postalCode?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface CustomerReview {
  id: string;
  customerName: string;
  location: string;
  rating: number;
  comment: string;
  productTitle?: string;
  avatarInitials: string;
  avatarBgColor?: string;
  isVerified: boolean;
  approved: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  itemCount: number;
  image?: string;
}

export interface ProductVariant {
  id: string;
  name: string; // e.g. "Velvet Nude", "Ruby Red", "100ml"
  hexColor?: string;
  stock: number;
}

export type GenderTarget = 'all' | 'women' | 'men' | 'unisex';

export interface Product {
  id: string;
  sku: string; // Software SKU, e.g. "COSM-LIP-001"
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  stockQuantity: number;
  lowStockThreshold: number;
  status: 'active' | 'draft' | 'archived';
  image: string;
  galleryImages?: string[];
  description: string;
  targetGender?: GenderTarget;
  rating?: number;
  reviewCount?: number;
  shadeOrVariantType?: string; // e.g., "Shade", "Size", "Type"
  variants?: ProductVariant[];
  details?: {
    volumeOrWeight?: string;
    keyIngredients?: string;
    howToUse?: string;
    finish?: string;
    skinType?: string;
  };
  seoTitle?: string;
  seoDescription?: string;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  targetGender: GenderTarget;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  date: string;
  readTime: string;
  image: string;
  excerpt: string;
  content: string[];
  tags: string[];
  relatedProductSku?: string;
}

export type AppView = 'home' | 'products' | 'about' | 'blogs' | 'contact' | 'tracker' | 'inventory';

export interface CartItem {
  id: string; // unique cart entry id
  product: Product;
  quantity: number;
  selectedVariant?: ProductVariant;
}

export type OrderStatus =
  | 'Order Received'
  | 'Stock Reserved'
  | 'Processing & Packing'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderStatusHistory {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface OrderItem {
  productId: string;
  title: string;
  sku: string;
  quantity: number;
  price: number;
  selectedVariantName?: string;
  image: string;
}

export interface Order {
  id: string;
  orderNumber: string; // Software Order Number, e.g., "INV-2026-8942"
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  city: string;
  postalCode: string;
  paymentMethod: 'cod' | 'card' | 'bank';
  paymentStatus: 'unpaid' | 'paid';
  orderStatus: OrderStatus;
  statusHistory: OrderStatusHistory[];
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  courierName?: string;
  trackingCode?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  emailSent: boolean;
  emailDetails?: {
    sentAt: string;
    recipient: string;
    subject: string;
    previewText: string;
  };
}

export interface InventorySyncLog {
  id: string;
  timestamp: string;
  type: 'api_sync' | 'manual_add' | 'order_deduction' | 'status_update' | 'category_added';
  description: string;
  source: 'External ERP Software' | 'Storefront Checkout' | 'Admin Dashboard';
  details?: Record<string, unknown>;
}

export interface InventoryConfig {
  apiKey: string;
  webhookUrl: string;
  softwareName: string;
  autoSyncEnabled: boolean;
  lastSyncTime?: string;
  logoUrl?: string;
}
