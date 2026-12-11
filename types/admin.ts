export type AdminPermissionKey =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'customers'
  | 'content'
  | 'media'
  | 'discounts'
  | 'seo'
  | 'reports'
  | 'settings'
  | 'support'
  | 'security'
  | 'system'
  | 'backups';

export type AdminRoleKey =
  | 'super_admin'
  | 'store_manager'
  | 'accountant'
  | 'content_editor'
  | 'support_agent';

export interface NavMenuItem {
  id: string;
  label: string;
  href: string;
  type: 'anchor' | 'page' | 'blog' | 'category' | 'modal' | 'external';
  targetSlug?: string;
  visible: boolean;
}

export interface SeoSettingsConfig {
  siteUrl: string;
  defaultOgImage: string;
  canonicalBase: string;
  robotsIndex: boolean;
  sitemapIncludeProducts: boolean;
  sitemapIncludePages: boolean;
  sitemapIncludeBlog: boolean;
}

export interface MarketingSettingsConfig {
  activeCampaignEnabled: boolean;
  activeCampaignBadge: string;
  activeCampaignTitle: string;
  activeCampaignSubtitle: string;
  activeCampaignCta: string;
  activeCampaignCode: string;
  specialOfferProductIds: number[];
}

export interface ShippingMethodConfig {
  id: string;
  name: string;
  cost: number;
  estimatedDays: string;
  enabled: boolean;
}

export interface PaymentGatewayConfig {
  id: string;
  name: string;
  provider: 'cod' | 'zarinpal' | 'idpay' | 'saman';
  enabled: boolean;
  sandbox: boolean;
  merchantLabel: string;
}

export interface StoreSettingsConfig {
  currencyLabel: string;
  currencyCode: 'IRT' | 'IRR' | 'USD';
  taxEnabled: boolean;
  taxRatePercent: number;
  taxId: string;
  freeShippingThreshold: number;
  contactEmail: string;
  shippingMethods: ShippingMethodConfig[];
  paymentGateways: PaymentGatewayConfig[];
  emailNotifications: {
    onOrder: boolean;
    onShipping: boolean;
    onLowStock: boolean;
    adminEmail: string;
  };
  smsNotifications: {
    enabled: boolean;
    senderNumber: string;
    onOrder: boolean;
    onShipping: boolean;
  };
  termsAndConditions: string;
  maintenanceMode: boolean;
}

export type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type PaymentStatus = 'paid' | 'pending' | 'refunded' | 'failed';

export interface OrderLineItem {
  productId: number;
  title: string;
  sku: string;
  colorName?: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  customerId?: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  postalCode?: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  transactionRef?: string;
  trackingNumber?: string;
  shippingMethod?: string;
  items: OrderLineItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  taxAmount: number;
  shippingCost: number;
  total: number;
  refundAmount?: number;
  refundReason?: string;
  internalNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export type CustomerGroup = 'regular' | 'vip' | 'painter' | 'contractor';

export interface CustomerRecord {
  id: number;
  name: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
  group: CustomerGroup;
  status: 'active' | 'blocked';
  totalSpent: number;
  ordersCount: number;
  internalNotes?: string;
  createdAt: string;
  lastOrderAt?: string;
}

export type PublishStatus = 'draft' | 'published' | 'scheduled';

export interface CmsPageRecord {
  id: number;
  slug: string;
  title: string;
  pageType: 'custom' | 'about' | 'contact' | 'faq' | 'terms';
  excerpt: string;
  content: string;
  status: PublishStatus;
  scheduledAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface BlogPostRecord {
  id: number;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  coverImage?: string;
  author: string;
  tags: string[];
  status: PublishStatus;
  scheduledAt?: string;
  seoTitle?: string;
  seoDescription?: string;
  readMinutes: number;
  publishedAt: string;
  updatedAt: string;
}

export interface FaqRecord {
  id: number;
  question: string;
  answer: string;
  category: string;
  sortOrder: number;
  isPublished: boolean;
}

export type MediaFolder = 'products' | 'heroes' | 'blog' | 'branding' | 'general';

export interface MediaAssetRecord {
  id: number;
  name: string;
  folder: MediaFolder;
  url: string;
  altText: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  createdAt: string;
}

export interface DiscountCodeRecord {
  id: number;
  code: string;
  title: string;
  type: 'percent' | 'fixed';
  value: number;
  minPurchase: number;
  maxUses: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  appliesToCategory?: string;
  appliesToProductIds?: number[];
  isActive: boolean;
  createdAt: string;
}

export interface SeoRedirectRecord {
  id: number;
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
  hits: number;
  isActive: boolean;
  createdAt: string;
}

export interface ProductReviewRecord {
  id: number;
  productId: number;
  productTitle: string;
  authorName: string;
  rating: number;
  comment: string;
  adminReply?: string;
  status: 'pending' | 'approved' | 'rejected';
  kind: 'review' | 'question';
  createdAt: string;
}

export interface TicketMessage {
  sender: 'customer' | 'admin';
  author: string;
  text: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: number;
  ticketNumber: string;
  customerName: string;
  customerContact: string;
  subject: string;
  category: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserRecord {
  id: number;
  username: string;
  displayName: string;
  email: string;
  role: AdminRoleKey;
  permissions: AdminPermissionKey[];
  isActive: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt?: string;
  lastIp?: string;
  createdAt: string;
}

export interface AdminSessionView {
  tokenHashPrefix: string;
  adminUserId?: number;
  username: string;
  role: AdminRoleKey;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface AuditLogRecord {
  id: number;
  actorName: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export interface SystemLogRecord {
  id: number;
  level: 'info' | 'warn' | 'error';
  source: 'api' | 'auth' | 'db' | 'cron' | 'storefront';
  message: string;
  details?: string;
  createdAt: string;
}

export interface ContentRevisionRecord {
  id: number;
  entityType: 'site_config' | 'page' | 'blog_post';
  entityId: string;
  title: string;
  snapshot: unknown;
  actorName: string;
  createdAt: string;
}

export interface BackupRecord {
  id: number;
  label: string;
  trigger: 'manual' | 'scheduled';
  status: 'completed' | 'failed';
  sizeBytes: number;
  tablesIncluded: string[];
  createdBy: string;
  errorMessage?: string;
  createdAt: string;
}

export interface BackupScheduleConfig {
  enabled: boolean;
  frequency: 'daily' | 'weekly';
  retentionCount: number;
  lastRunAt?: string;
  lastFailedNotice?: string;
}

export interface TrafficStatPoint {
  date: string;
  visits: number;
  uniqueVisitors: number;
  pageViews: number;
  ordersCount: number;
  revenue: number;
}

export interface CronJobRecord {
  id: string;
  nameFa: string;
  nameEn: string;
  schedule: string;
  lastRunAt: string;
  lastStatus: 'ok' | 'pending' | 'failed';
  enabled: boolean;
  summary: string;
}

export interface SystemHealthSnapshot {
  serverTime: string;
  uptimeSeconds: number;
  nodeVersion: string;
  nextVersion: string;
  platform: string;
  cpuLoadAvg: number[];
  cpuCount: number;
  memoryUsedMb: number;
  memoryTotalMb: number;
  heapUsedMb: number;
  diskEstimateMb: number;
  supabaseConfigured: boolean;
  supabaseConnected: boolean;
  dbLatencyMs: number | null;
  storageBucketReady: boolean;
  storageBucketName: string;
  tableStatus: Record<string, { ready: boolean; count: number }>;
  tableCounts: Record<string, number>;
  appUrl: string;
  sslStatus: 'valid' | 'not-https' | 'local';
  sslDaysRemaining: number | null;
  domainHost: string;
  apiHealth: {
    storefront: 'ok';
    database: 'ok' | 'preview';
    auth: 'ok';
  };
  cacheClearedAt?: string;
}

export interface WebsiteConnectivityStatus {
  ok: boolean;
  connected: boolean;
  tablesReady: boolean;
  settingsPresent: boolean;
  latencyMs: number | null;
  checkedAt: string;
  counts: {
    products: number;
    pages: number;
    blogPosts: number;
    activeDiscounts: number;
  };
  error?: string;
}

export interface PanelConnectivityStatus {
  ok: boolean;
  connected: boolean;
  readOk: boolean;
  writeOk: boolean | null;
  tablesReadyCount: number;
  totalTables: number;
  storageBucketReady: boolean;
  latencyMs: number | null;
  writeLatencyMs: number | null;
  checkedAt: string;
  error?: string;
}

export interface ConnectivityReport {
  overall: 'connected' | 'degraded' | 'disconnected';
  website: WebsiteConnectivityStatus;
  panel: PanelConnectivityStatus;
  checkedAt: string;
}

export interface EnterpriseWorkspacePayload {
  dbConnected?: boolean;
  dbError?: string;
  orders: OrderRecord[];
  customers: CustomerRecord[];
  pages: CmsPageRecord[];
  blogPosts: BlogPostRecord[];
  faqs: FaqRecord[];
  mediaAssets: MediaAssetRecord[];
  discounts: DiscountCodeRecord[];
  redirects: SeoRedirectRecord[];
  reviews: ProductReviewRecord[];
  tickets: SupportTicketRecord[];
  adminUsers: AdminUserRecord[];
  sessions: AdminSessionView[];
  auditLogs: AuditLogRecord[];
  systemLogs: SystemLogRecord[];
  revisions: ContentRevisionRecord[];
  backups: BackupRecord[];
  backupSchedule: BackupScheduleConfig;
  trafficStats: TrafficStatPoint[];
  cronJobs: CronJobRecord[];
}
