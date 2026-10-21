import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

const timestamps = {
  createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`),
  updatedAt: text('updated_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`)
};

export const ROLES = ['customer', 'root', 'sales', 'inventory', 'finance', 'ops', 'marketing'] as const;
export type Role = (typeof ROLES)[number];

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ROLES }).notNull().default('customer'),
  phone: text('phone'),
  ...timestamps
});

export const categories = sqliteTable('categories', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  headline: text('headline').notNull().default(''),
  description: text('description').notNull().default(''),
  /** Longer "About" copy shown below the products; paragraphs separated by a blank line. */
  intro: text('intro').notNull().default(''),
  metaTitle: text('meta_title'),
  metaDescription: text('meta_description'),
  sortOrder: integer('sort_order').notNull().default(0),
  ...timestamps
});

export const PRODUCT_STATUS = ['active', 'draft', 'archived'] as const;
export const PILLARS = ['play', 'craft', 'company'] as const;
// Art tones map to flat Pop Doodle fills + blob accents in globals.css (.art-<tone>)
export const TONES = ['lavender', 'orchid', 'sun', 'mint', 'salmon', 'sky', 'blush'] as const;

export const products = sqliteTable(
  'products',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sku: text('sku').notNull().unique(),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    categoryId: integer('category_id').notNull().references(() => categories.id),
    shortDescription: text('short_description').notNull().default(''),
    description: text('description').notNull().default(''),
    /** What a robot or print is made of, or what a gift box holds. The column keeps its pre-pivot name. */
    materials: text('ingredients').notNull().default(''),
    size: text('size').notNull().default(''),
    /** All money is stored in paise (₹1 = 100) to match Razorpay. */
    price: integer('price').notNull(),
    compareAtPrice: integer('compare_at_price'),
    stock: integer('stock').notNull().default(0),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(5),
    status: text('status', { enum: PRODUCT_STATUS }).notNull().default('active'),
    pillar: text('pillar', { enum: PILLARS }),
    tone: text('tone', { enum: TONES }).notNull().default('lavender'),
    badge: text('badge'),
    imageUrl: text('image_url'),
    imageAlt: text('image_alt'),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    featured: integer('featured', { mode: 'boolean' }).notNull().default(false),
    /** Has crochet made by single mothers and rural women: shown under "Made by her" in corporate gifting. */
    madeByHer: integer('made_by_her', { mode: 'boolean' }).notNull().default(false),
    ...timestamps
  },
  (t) => [index('products_category_idx').on(t.categoryId), index('products_status_idx').on(t.status)]
);

export const MOVEMENT_REASONS = ['restock', 'sale', 'cancel', 'return', 'adjustment', 'damaged'] as const;

export const inventoryMovements = sqliteTable(
  'inventory_movements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    productId: integer('product_id').notNull().references(() => products.id),
    delta: integer('delta').notNull(),
    stockAfter: integer('stock_after').notNull(),
    reason: text('reason', { enum: MOVEMENT_REASONS }).notNull(),
    note: text('note'),
    orderId: integer('order_id'),
    userId: integer('user_id'),
    createdAt: timestamps.createdAt
  },
  (t) => [index('movements_product_idx').on(t.productId)]
);

export const affiliates = sqliteTable('affiliates', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  code: text('code').notNull().unique(),
  /** Commission in basis points: 1500 = 15%. */
  commissionBps: integer('commission_bps').notNull().default(1500),
  /** Discount the code gives the customer, in basis points. */
  discountBps: integer('discount_bps').notNull().default(1000),
  status: text('status', { enum: ['active', 'paused'] }).notNull().default('active'),
  platform: text('platform'),
  handle: text('handle'),
  ...timestamps
});

export const ORDER_STATUS = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const;
export const PAYMENT_STATUS = ['pending', 'paid', 'failed', 'refunded'] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

export const orders = sqliteTable(
  'orders',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    number: text('number').notNull().unique(),
    /** Unguessable token so guests can view their own confirmation page. */
    accessToken: text('access_token').notNull(),
    userId: integer('user_id').references(() => users.id),
    email: text('email').notNull(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    addressLine1: text('address_line1').notNull(),
    addressLine2: text('address_line2'),
    city: text('city').notNull(),
    state: text('state').notNull(),
    postcode: text('postcode').notNull(),
    subtotal: integer('subtotal').notNull(),
    discount: integer('discount').notNull().default(0),
    shipping: integer('shipping').notNull().default(0),
    codFee: integer('cod_fee').notNull().default(0),
    total: integer('total').notNull(),
    paymentMethod: text('payment_method', { enum: ['razorpay', 'cod'] }).notNull(),
    paymentStatus: text('payment_status', { enum: PAYMENT_STATUS }).notNull().default('pending'),
    status: text('status', { enum: ORDER_STATUS }).notNull().default('pending'),
    razorpayOrderId: text('razorpay_order_id'),
    razorpayPaymentId: text('razorpay_payment_id'),
    affiliateId: integer('affiliate_id').references(() => affiliates.id),
    promoCode: text('promo_code'),
    giftNote: text('gift_note'),
    trackingNumber: text('tracking_number'),
    ...timestamps
  },
  (t) => [index('orders_status_idx').on(t.status), index('orders_email_idx').on(t.email), uniqueIndex('orders_rzp_idx').on(t.razorpayOrderId)]
);

export const orderItems = sqliteTable('order_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  orderId: integer('order_id').notNull().references(() => orders.id),
  productId: integer('product_id').notNull().references(() => products.id),
  sku: text('sku').notNull(),
  name: text('name').notNull(),
  unitPrice: integer('unit_price').notNull(),
  qty: integer('qty').notNull()
});

export const ORDER_EMAIL_KINDS = ['confirmation', 'shipped', 'cancelled', 'shop_alert'] as const;
export type OrderEmailKind = (typeof ORDER_EMAIL_KINDS)[number];
/** not_sent: no RESEND_API_KEY yet, so nothing left the server. failed: Resend refused or was unreachable. */
export const ORDER_EMAIL_STATUS = ['sending', 'sent', 'not_sent', 'failed'] as const;

/** One row per order per email kind, so the checkout callback and webhook can't both send a confirmation. */
export const orderEmails = sqliteTable(
  'order_emails',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    orderId: integer('order_id').notNull().references(() => orders.id),
    kind: text('kind', { enum: ORDER_EMAIL_KINDS }).notNull(),
    to: text('to').notNull(),
    status: text('status', { enum: ORDER_EMAIL_STATUS }).notNull().default('sending'),
    error: text('error'),
    ...timestamps
  },
  (t) => [uniqueIndex('order_emails_order_kind_idx').on(t.orderId, t.kind)]
);

export const affiliateApplications = sqliteTable('affiliate_applications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  platform: text('platform').notNull(),
  handle: text('handle').notNull(),
  audience: text('audience').notNull().default(''),
  message: text('message').notNull().default(''),
  status: text('status', { enum: ['pending', 'approved', 'declined'] }).notNull().default('pending'),
  affiliateId: integer('affiliate_id').references(() => affiliates.id),
  reviewedBy: integer('reviewed_by').references(() => users.id),
  reviewedAt: text('reviewed_at'),
  createdAt: timestamps.createdAt
});

export const affiliateCommissions = sqliteTable('affiliate_commissions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  affiliateId: integer('affiliate_id').notNull().references(() => affiliates.id),
  orderId: integer('order_id').notNull().unique().references(() => orders.id),
  amount: integer('amount').notNull(),
  status: text('status', { enum: ['pending', 'approved', 'paid', 'void'] }).notNull().default('pending'),
  paidAt: text('paid_at'),
  createdAt: timestamps.createdAt
});

export const newsletterSubscribers = sqliteTable('newsletter_subscribers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  email: text('email').notNull().unique(),
  createdAt: timestamps.createdAt
});
