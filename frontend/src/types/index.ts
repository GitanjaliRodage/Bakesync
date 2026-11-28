export type Role = 'ADMIN' | 'CUSTOMER';

export type OrderStatus =
  | 'PLACED'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'BAKING'
  | 'QUALITY_CHECK'
  | 'READY'
  | 'PICKED_UP'
  | 'CANCELLED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'NOT_REQUIRED';

export type BookingStatus = 'PENDING' | 'QUOTED' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export type MediaKind =
  | 'PRODUCT'
  | 'CATEGORY'
  | 'GALLERY'
  | 'BANNER'
  | 'BLOG'
  | 'CUSTOM_CAKE_REFERENCE'
  | 'PROFILE'
  | 'GENERAL';

export type StockMovementType = 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT' | 'ORDER_DEDUCTION' | 'ORDER_RESTORATION';

export type NotificationType = 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT';

export interface ApiError {
  status: number;
  message: string;
  errors: Record<string, string>;
  path: string;
  timestamp: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: UserResponse;
}

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  role: Role;
  active: boolean | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UpdateProfileRequest {
  fullName?: string;
  phone?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
}

export interface BusinessSettingsRequest {
  businessName: string;
  tagline?: string | null;
  aboutText?: string | null;
  address?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  openingHours?: string | null;
  logoMediaId?: number | null;
  faviconMediaId?: number | null;
  currencyCode?: string | null;
  taxLabel?: string | null;
  taxNumber?: string | null;
  taxRatePercent?: number | null;
  invoiceFooter?: string | null;
  facebookUrl?: string | null;
  instagramUrl?: string | null;
  youtubeUrl?: string | null;
}

export interface BusinessSettingsResponse {
  id: number;
  businessName: string;
  tagline: string | null;
  aboutText: string | null;
  address: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  openingHours: string | null;
  logoMediaId: number | null;
  faviconMediaId: number | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  currencyCode: string | null;
  taxLabel: string | null;
  taxNumber: string | null;
  taxRatePercent: number | null;
  invoiceFooter: string | null;
  facebookUrl: string | null;
  instagramUrl: string | null;
  youtubeUrl: string | null;
}

export interface CategoryRequest {
  name: string;
  slug?: string | null;
  description?: string | null;
  imageMediaId?: number | null;
  displayOrder?: number | null;
  active?: boolean | null;
}

export interface CategoryResponse {
  id: number;
  name: string;
  slug: string | null;
  description: string | null;
  imageMediaId: number | null;
  imageUrl: string | null;
  displayOrder: number | null;
  active: boolean | null;
}

export interface ProductRequest {
  categoryId: number;
  name: string;
  slug?: string | null;
  description?: string | null;
  active?: boolean | null;
  featured?: boolean | null;
  bestSeller?: boolean | null;
  preparationNotes?: string | null;
}

export interface ProductResponse {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  slug: string | null;
  description: string | null;
  active: boolean;
  featured: boolean;
  bestSeller: boolean;
  preparationNotes: string | null;
  variants: ProductVariantResponse[];
  images: ProductImageResponse[];
}

export interface ProductVariantRequest {
  name: string;
  weightGrams?: number | null;
  customWeight: boolean;
  sku: string;
  price: number;
  compareAtPrice?: number | null;
  active?: boolean | null;
}

export interface ProductVariantResponse {
  id: number;
  productId: number;
  name: string;
  weightGrams: number | null;
  customWeight: boolean;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  active: boolean;
}

export interface ProductImageRequest {
  mediaId: number;
  displayOrder?: number | null;
  primaryImage: boolean;
}

export interface ProductImageResponse {
  id: number;
  mediaId: number;
  url: string;
  displayOrder: number | null;
  primaryImage: boolean;
}

export interface CartItemRequest {
  variantId: number;
  quantity: number;
}

export interface CartItemResponse {
  id: number;
  variantId: number;
  productName: string;
  variantName: string;
  sku: string | null;
  unitPrice: number | null;
  quantity: number | null;
  lineTotal: number | null;
  active: boolean;
}

export interface CartResponse {
  items: CartItemResponse[];
  itemCount: number | null;
  subtotal: number | null;
}

export interface WishlistItemRequest {
  productId: number;
}

export interface WishlistItemResponse {
  id: number;
  productId: number;
  productName: string;
  slug: string | null;
  startingPrice: number | null;
  active: boolean;
}

export interface WishlistResponse {
  items: WishlistItemResponse[];
  itemCount: number | null;
}

export interface BookingRequest {
  flavour: string;
  weightLabel: string;
  shapeDesign: string;
  theme?: string | null;
  referenceMediaId?: number | null;
  customMessage?: string | null;
  pickupDate: string;
  pickupTime: string;
  specialInstructions?: string | null;
}

export interface BookingResponse {
  id: number;
  customerId: number;
  customerName: string | null;
  flavour: string;
  weightLabel: string;
  shapeDesign: string;
  theme: string | null;
  referenceMediaId: number | null;
  referenceImageUrl: string | null;
  customMessage: string | null;
  pickupDate: string;
  pickupTime: string;
  specialInstructions: string | null;
  status: BookingStatus;
  quotedPrice: number | null;
  adminNotes: string | null;
  createdAt: string | null;
}

export interface BookingQuoteRequest {
  quotedPrice: number;
  adminNotes?: string | null;
}

export interface BookingStatusRequest {
  status: BookingStatus;
  adminNotes?: string | null;
}

export interface StockBalanceResponse {
  id: number;
  variantId: number;
  productName: string;
  variantName: string;
  sku: string | null;
  quantityOnHand: number | null;
  reservedQuantity: number | null;
}

export interface StockMovementRequest {
  movementType: StockMovementType;
  quantityDelta: number;
  reason?: string | null;
}

export interface StockMovementResponse {
  id: number;
  variantId: number;
  movementType: string;
  quantityDelta: number | null;
  balanceAfter: number | null;
  reason: string | null;
  referenceType: string | null;
  referenceId: number | null;
  createdAt: string | null;
}

export interface CheckoutItemRequest {
  variantId: number;
  quantity: number;
}

export interface CheckoutRequest {
  items?: CheckoutItemRequest[] | null;
  bookingId?: number | null;
  pickupDate: string;
  pickupTime: string;
  notes?: string | null;
}

export interface OrderItemResponse {
  id: number;
  variantId: number | null;
  bookingId: number | null;
  productName: string;
  variantName: string | null;
  unitPrice: number | null;
  quantity: number | null;
  lineTotal: number | null;
  notes: string | null;
}

export interface OrderResponse {
  id: number;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal: number | null;
  taxAmount: number | null;
  totalAmount: number | null;
  pickupDate: string;
  pickupTime: string;
  pickupConfirmedAt: string | null;
  items: OrderItemResponse[];
  createdAt: string | null;
}

export interface OrderHistoryResponse {
  id: number;
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus;
  notes: string | null;
  createdAt: string | null;
}

export interface OrderStatusUpdateRequest {
  status: OrderStatus;
  notes?: string | null;
}

export interface CancelRequest {
  reason?: string | null;
}

export interface PaymentSessionResponse {
  provider: string;
  checkoutUrl: string | null;
  paymentId: number | null;
  message: string | null;
}

export interface PaymentResponse {
  id: number;
  orderId: number;
  provider: string;
  providerReference: string | null;
  status: PaymentStatus;
  amount: number | null;
  currency: string | null;
}

export interface InvoiceResponse {
  id: number;
  orderId: number;
  invoiceNumber: string;
  issuedAt: string | null;
  subtotal: number | null;
  taxAmount: number | null;
  totalAmount: number | null;
  businessName: string | null;
  businessAddress: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  taxLabel: string | null;
  taxNumber: string | null;
  currencyCode: string | null;
  notes: string | null;
}

export interface MediaResponse {
  id: number;
  originalFilename: string | null;
  storedFilename: string;
  contentType: string | null;
  sizeBytes: number | null;
  kind: MediaKind;
  altText: string | null;
  publicUrl: string | null;
  createdByUserId: number | null;
}

export interface AuditLogResponse {
  id: number;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: number | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string | null;
}

export interface ReviewRequest {
  productId?: number | null;
  title: string;
  comment: string;
  rating: number;
}

export interface ReviewResponse {
  id: number;
  customerId: number | null;
  customerName: string | null;
  productId: number | null;
  productName: string | null;
  title: string | null;
  comment: string | null;
  rating: number | null;
  approved: boolean;
  createdAt: string | null;
}

export interface GalleryRequest {
  mediaId: number;
  title?: string | null;
  description?: string | null;
  displayOrder?: number | null;
  active: boolean;
}

export interface GalleryResponse {
  id: number;
  mediaId: number | null;
  imageUrl: string | null;
  title: string | null;
  description: string | null;
  displayOrder: number | null;
  active: boolean;
}

export interface BlogRequest {
  title: string;
  slug?: string | null;
  excerpt?: string | null;
  content: string;
  coverMediaId?: number | null;
  published: boolean;
}

export interface BlogResponse {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverMediaId: number | null;
  coverImageUrl: string | null;
  published: boolean;
  publishedAt: string | null;
  createdAt: string | null;
}

export interface FaqRequest {
  question: string;
  answer: string;
  displayOrder?: number | null;
  active: boolean;
}

export interface FaqResponse {
  id: number;
  question: string;
  answer: string;
  displayOrder: number | null;
  active: boolean;
}

export interface BannerRequest {
  title: string;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaLink?: string | null;
  mediaId?: number | null;
  active: boolean;
  displayOrder?: number | null;
}

export interface BannerResponse {
  id: number;
  title: string;
  subtitle: string | null;
  ctaLabel: string | null;
  ctaLink: string | null;
  mediaId: number | null;
  imageUrl: string | null;
  active: boolean;
  displayOrder: number | null;
}

export interface NotificationRequest {
  title: string;
  message: string;
  type?: NotificationType | null;
  customerId?: number | null;
  relatedType?: string | null;
  relatedId?: number | null;
}

export interface NotificationResponse {
  id: number;
  customerId: number | null;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  relatedType: string | null;
  relatedId: number | null;
  createdAt: string | null;
}

export interface ReportSummaryResponse {
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  activeProducts: number;
  pendingBookings: number;
  lowStockVariants: number;
  totalRevenue: number | null;
  paidRevenue: number | null;
  generatedAt: string | null;
}

export interface SalesPointResponse {
  label: string | null;
  amount: number | null;
  orders: number;
}

export interface OrderStatusCountResponse {
  status: string;
  count: number;
}

export interface BookingStatusCountResponse {
  status: string;
  count: number;
}

export interface LowStockResponse {
  variantId: number | null;
  productName: string | null;
  variantName: string | null;
  quantityOnHand: number | null;
  reservedQuantity: number | null;
}

export interface ReportBundleResponse {
  summary: ReportSummaryResponse;
  salesByDay: SalesPointResponse[];
  ordersByStatus: OrderStatusCountResponse[];
  bookingsByStatus: BookingStatusCountResponse[];
  lowStock: LowStockResponse[];
}
