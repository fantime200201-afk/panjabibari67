export type PanjabiSize = 'M' | 'L' | 'XL' | 'XXL';

export type ProductBadge = 'NEW' | 'MEN' | 'SALE' | 'HOT';

export type ProductCategory = 'eid' | 'best-selling';

export interface Product {
  id: string;
  code: string;
  title: string;
  originalPrice: number;
  price: number;
  image: string;
  badge: ProductBadge;
  categories: ProductCategory[];
  rating?: number;
  fabric: string;
  color: string;
  description: string;
  sizes: PanjabiSize[];
}

export interface CartItem {
  product: Product;
  size: PanjabiSize;
  quantity: number;
}

export type DeliveryZone = 'dhaka' | 'outside';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad';

export type OrderStatus = 'Confirmed' | 'Packed' | 'Shipped' | 'Delivered';

export interface Order {
  id: string;
  createdAt: string;
  userId?: string;
  customerName: string;
  phone: string;
  address: string;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  email: string;
  address: string;
  deliveryZone: DeliveryZone;
}

export type UserRole = 'admin' | 'customer';

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
}

export interface FooterLinkItem {
  label: string;
  url: string;
}

export interface StoreLocationItem {
  name: string;
  address: string;
  hours: string;
  phone: string;
}

export interface SiteConfig {
  siteTitle: string;
  logoPrimary: string;
  logoAccent: string;
  logoImageUrl: string;
  faviconUrl: string;
  primaryColor: string;
  pageBackground: string;
  storeLocationButtonText: string;
  categorySectionTitle: string;
  eidBannerTitle: string;
  eidBannerImage: string;
  eidBannerCta: string;
  bestSellingBannerTitle: string;
  bestSellingBannerImage: string;
  bestSellingBannerCta: string;
  eidSectionTitle: string;
  bestSellingSectionTitle: string;
  limitedOfferTitle: string;
  limitedOfferSubtitle: string;
  limitedOfferCta: string;
  limitedOfferImage: string;
  recentSectionTitle: string;
  footerTagline: string;
  facebookUrl: string;
  instagramUrl: string;
  whatsappUrl: string;
  youtubeUrl: string;
  copyrightText: string;
  designCreditText: string;
  aboutText: string;
  privacyText: string;
  refundText: string;
  contactText: string;
  storeLocations: StoreLocationItem[];
}

export type ActiveNav = 'home' | 'shop' | 'eid' | 'best-selling';

export type InfoModalTopic = 'about' | 'privacy' | 'refund' | 'contact' | null;
