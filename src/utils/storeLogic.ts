import type {
  CartItem,
  DeliveryZone,
  Order,
  PanjabiSize,
  PaymentMethod,
  Product,
} from '../types/store';

export const DELIVERY_FEE_DHAKA = 70;
export const DELIVERY_FEE_OUTSIDE = 130;

export function formatTaka(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')}৳`;
}

export function getDeliveryFee(zone: DeliveryZone, itemCount: number): number {
  if (itemCount <= 0) return 0;
  return zone === 'dhaka' ? DELIVERY_FEE_DHAKA : DELIVERY_FEE_OUTSIDE;
}

export function addToCart(
  cart: CartItem[],
  product: Product,
  size: PanjabiSize,
  quantity = 1,
): CartItem[] {
  const safeQty = Math.max(1, Math.floor(quantity));
  const existingIndex = cart.findIndex(
    (item) => item.product.id === product.id && item.size === size,
  );
  if (existingIndex === -1) {
    return [...cart, { product, size, quantity: safeQty }];
  }
  return cart.map((item, idx) =>
    idx === existingIndex
      ? { ...item, quantity: item.quantity + safeQty }
      : item,
  );
}

export function updateCartQuantity(
  cart: CartItem[],
  productId: string,
  size: PanjabiSize,
  quantity: number,
): CartItem[] {
  if (quantity <= 0) {
    return cart.filter(
      (item) => !(item.product.id === productId && item.size === size),
    );
  }
  return cart.map((item) =>
    item.product.id === productId && item.size === size
      ? { ...item, quantity: Math.floor(quantity) }
      : item,
  );
}

export function calculateCartTotals(
  cart: CartItem[],
  zone: DeliveryZone,
): { itemCount: number; subtotal: number; deliveryFee: number; total: number } {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const deliveryFee = getDeliveryFee(zone, itemCount);
  return {
    itemCount,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
  };
}

export function filterProducts(
  products: Product[],
  options: {
    category?: 'all' | 'eid' | 'best-selling';
    query?: string;
    sort?: 'featured' | 'price-asc' | 'price-desc';
  },
): Product[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'all';
  const filtered = products.filter((p) => {
    const matchesCat =
      category === 'all' || p.categories.includes(category);
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      p.title.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.color.toLowerCase().includes(q)
    );
  });

  if (options.sort === 'price-asc') {
    return [...filtered].sort((a, b) => a.price - b.price);
  }
  if (options.sort === 'price-desc') {
    return [...filtered].sort((a, b) => b.price - a.price);
  }
  return filtered;
}

export function pushRecentProductId(
  recentIds: string[],
  productId: string,
  maxItems = 4,
): string[] {
  const next = [productId, ...recentIds.filter((id) => id !== productId)];
  return next.slice(0, maxItems);
}

export function validateCheckoutInput(input: {
  customerName: string;
  phone: string;
  address: string;
}): { valid: boolean; error?: string } {
  if (input.customerName.trim().length < 2) {
    return { valid: false, error: 'Please enter your full name.' };
  }
  const cleanPhone = input.phone.replace(/[\s-]/g, '');
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(cleanPhone)) {
    return {
      valid: false,
      error: 'Please enter a valid Bangladeshi phone number (e.g. 017XXXXXXXX).',
    };
  }
  if (input.address.trim().length < 6) {
    return { valid: false, error: 'Please enter your full delivery address.' };
  }
  return { valid: true };
}

export function validateSignupInput(input: {
  name: string;
  username: string;
  password: string;
}): { valid: boolean; error?: string } {
  if (input.name.trim().length < 2) {
    return { valid: false, error: 'Please enter your full name.' };
  }
  const uname = input.username.trim();
  if (uname.length < 3 || uname.length > 64 || /\s/.test(uname)) {
    return {
      valid: false,
      error: 'Username or email must be 3–64 characters with no spaces.',
    };
  }
  if (input.password.length < 6) {
    return {
      valid: false,
      error: 'Password must be at least 6 characters long.',
    };
  }
  return { valid: true };
}

export function sanitizeAssetUrl(url: string, fallback = ''): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/uploads/')) {
    return trimmed;
  }
  if (
    /^data:image\/(png|jpeg|jpg|webp|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/=]+$/i.test(
      trimmed,
    )
  ) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function sanitizeExternalUrl(url: string, fallback = '#'): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function sanitizeHexColor(color: string, fallback: string): string {
  const trimmed = (color ?? '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export function createOrder(params: {
  idSuffix?: number;
  userId?: string;
  customerName: string;
  phone: string;
  address: string;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  items: CartItem[];
}): Order {
  const totals = calculateCartTotals(params.items, params.deliveryZone);
  const suffix = params.idSuffix ?? Math.floor(1000 + Math.random() * 9000);
  return {
    id: `PB-2026-${suffix}`,
    createdAt: new Date().toISOString(),
    userId: params.userId,
    customerName: params.customerName.trim(),
    phone: params.phone.trim(),
    address: params.address.trim(),
    deliveryZone: params.deliveryZone,
    paymentMethod: params.paymentMethod,
    items: params.items,
    subtotal: totals.subtotal,
    deliveryFee: totals.deliveryFee,
    total: totals.total,
    status: 'Confirmed',
  };
}

export function findOrderById(orders: Order[], queryId: string): Order | undefined {
  const normalized = queryId.trim().toUpperCase();
  if (!normalized) return undefined;
  return orders.find((o) => o.id.toUpperCase() === normalized);
}
