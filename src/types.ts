export type UaeEmirate =
  | 'Abu Dhabi'
  | 'Dubai'
  | 'Sharjah'
  | 'Ajman'
  | 'Umm Al Quwain'
  | 'Ras Al Khaimah'
  | 'Fujairah';

export type OrderStatus =
  | 'Order Placed'
  | 'Order Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Dispatched'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Return Requested'
  | 'Returned'
  | 'Refunded';

export type PieceType =
  | 'Stitched'
  | 'Unstitched 1-Piece'
  | 'Unstitched 2-Piece'
  | 'Unstitched 3-Piece';

export interface SizeGuideRow {
  size: string;
  chestIn: string;
  chestCm: string;
  waistIn: string;
  waistCm: string;
  hipIn: string;
  hipCm: string;
  shoulderIn: string;
  shirtLengthIn: string;
  sleeveLengthIn: string;
  trouserLengthIn: string;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  originCity: string;
  bannerImage: string;
  featured: boolean;
  active: boolean;
  categories: string[];
  sizeGuide?: {
    note: string;
    rows: SizeGuideRow[];
  };
  updatedAt?: unknown;
}

export interface ProductMeasurements {
  shirtLength?: string;
  sleeveLength?: string;
  trouserLength?: string;
  dupattaLength?: string;
  fabricWidth?: string;
}

export interface Product {
  id: string;
  sku: string;
  title: string;
  brandId: string;
  brandName: string;
  category: string;
  collectionTags: string[];
  fabric: string;
  color: string;
  colors: string[];
  sizes: string[];
  pieceType: PieceType;
  unstitchedDetails?: string;
  measurements?: ProductMeasurements;
  careInstructions: string;
  priceAed: number;
  originalPriceAed?: number;
  discountPercent?: number;
  stock: number;
  salesCount: number;
  images: string[];
  description: string;
  published: boolean;
  featured: boolean;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string; // productId + "::" + selectedSizeOrVariant
  productId: string;
  brandId: string;
  brandName: string;
  title: string;
  sku: string;
  image: string;
  selectedVariant: string;
  pieceType: PieceType;
  priceAed: number;
  originalPriceAed?: number;
  quantity: number;
  maxStock: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  emirate: UaeEmirate;
  area: string;
  building: string;
  street: string;
  apartment?: string;
  addressNotes?: string;
  isDefault?: boolean;
}

export interface CustomerProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  savedAddresses?: SavedAddress[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderItem {
  productId: string;
  sku: string;
  title: string;
  brandId: string;
  brandName: string;
  selectedVariant: string;
  pieceType: string;
  quantity: number;
  unitPriceAed: number;
  lineTotalAed: number;
  image: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  note: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  emirate: UaeEmirate;
  area: string;
  building: string;
  street: string;
  apartment?: string;
  addressNotes?: string;
  deliveryInstructions?: string;
  deliveryMethod: string;
  deliveryFeeAed: number;
  paymentMethod: 'Cash on Delivery (COD)';
  couponCode?: string;
  couponDiscountAed?: number;
  subtotalAed: number;
  totalAed: number;
  items: OrderItem[];
  status: OrderStatus;
  statusHistory: OrderStatusEvent[];
  courierName?: string;
  courierTrackingNumber?: string;
  trackingHash: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrderTrackingRecord {
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  statusHistory: OrderStatusEvent[];
  itemsSummary: Array<{
    title: string;
    brandName: string;
    quantity: number;
    selectedVariant: string;
    lineTotalAed: number;
  }>;
  totalAed: number;
  paymentMethod: string;
  emirate: UaeEmirate;
  estimatedDelivery?: string;
  courierName?: string;
  courierTrackingNumber?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAed: number;
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
  description?: string;
  updatedAt?: unknown;
}

export interface EmirateShippingConfig {
  emirate: UaeEmirate;
  standardFeeAed: number;
  expressFeeAed: number;
  freeThresholdAed: number;
  estimatedStandard: string;
  estimatedExpress: string;
  codAvailable: boolean;
}

export interface SiteContentConfig {
  id: string;
  announcements: string[];
  heroHeadline: string;
  heroSubheadline: string;
  heroCtaText: string;
  aboutText: string;
  contactEmail: string;
  contactWhatsapp: string;
  deliveryPolicy: string;
  returnPolicy: string;
  emirateRates: Record<UaeEmirate, EmirateShippingConfig>;
  featuredBrandIds: string[];
  updatedAt?: unknown;
}

export interface ContactMessage {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'resolved';
  createdAt?: unknown;
}
