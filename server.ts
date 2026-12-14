import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_SITE_CONFIG } from './src/data/defaultSiteConfig';
import { PRODUCTS, SEED_ORDERS } from './src/data/products';
import type {
  AuthUser,
  DeliveryZone,
  Order,
  OrderStatus,
  PanjabiSize,
  PaymentMethod,
  Product,
  SiteConfig,
  UserRole,
} from './src/types/store';
import {
  calculateCartTotals,
  sanitizeAssetUrl,
  sanitizeExternalUrl,
  sanitizeHexColor,
  validateCheckoutInput,
  validateSignupInput,
} from './src/utils/storeLogic';

interface StoredUser {
  id: string;
  username: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer';
  salt: string;
  hash: string;
  createdAt: string;
}

interface StoredAdminCredential {
  username: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

interface StoreData {
  siteConfig: SiteConfig;
  products: Product[];
  orders: Order[];
  users: StoredUser[];
  adminCredential: StoredAdminCredential | null;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
const TOKEN_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

function loadStore(): StoreData {
  if (!fs.existsSync(STORE_FILE)) {
    const initial: StoreData = {
      siteConfig: { ...DEFAULT_SITE_CONFIG },
      products: [...PRODUCTS],
      orders: [...SEED_ORDERS],
      users: [],
      adminCredential: null,
    };
    saveStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      siteConfig: { ...DEFAULT_SITE_CONFIG, ...(parsed.siteConfig ?? {}) },
      products: Array.isArray(parsed.products) ? parsed.products : [...PRODUCTS],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [...SEED_ORDERS],
      users: Array.isArray(parsed.users) ? parsed.users : [],
      adminCredential: parsed.adminCredential ?? null,
    };
  } catch {
    const fallback: StoreData = {
      siteConfig: { ...DEFAULT_SITE_CONFIG },
      products: [...PRODUCTS],
      orders: [...SEED_ORDERS],
      users: [],
      adminCredential: null,
    };
    return fallback;
  }
}

function saveStore(data: StoreData): void {
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

let store: StoreData = loadStore();

function hashPassword(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hasEnvAdmin(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

function getEnvAdminUsername(): string {
  return (process.env.ADMIN_USERNAME || 'admin').trim();
}

function signToken(user: AuthUser): string {
  const payload = {
    sub: user.id,
    username: user.username,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  if (!timingSafeTextEqual(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as {
      sub: string;
      username: string;
      name: string;
      email: string;
      phone: string;
      role: UserRole;
      exp: number;
    };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (parsed.role !== 'admin' && parsed.role !== 'customer') return null;
    return {
      id: parsed.sub,
      username: parsed.username,
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone,
      role: parsed.role,
    };
  } catch {
    return null;
  }
}

function extractBearerUser(req: Request): AuthUser | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  const token = header.slice(7).trim();
  if (!token) return undefined;
  return verifyToken(token) ?? undefined;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Admin sign-in required.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Admin privileges required.' });
    return;
  }
  req.authUser = user;
  next();
}

function sanitizeSiteConfig(raw: Partial<SiteConfig>, current: SiteConfig): SiteConfig {
  const cleanLocations = Array.isArray(raw.storeLocations)
    ? raw.storeLocations
        .slice(0, 6)
        .map((loc) => ({
          name: String(loc?.name ?? '').trim().slice(0, 100),
          address: String(loc?.address ?? '').trim().slice(0, 200),
          hours: String(loc?.hours ?? '').trim().slice(0, 80),
          phone: String(loc?.phone ?? '').trim().slice(0, 40),
        }))
        .filter((loc) => loc.name.length > 0 && loc.address.length > 0)
    : current.storeLocations;

  return {
    siteTitle: String(raw.siteTitle ?? current.siteTitle).trim().slice(0, 120) || current.siteTitle,
    logoPrimary: String(raw.logoPrimary ?? current.logoPrimary).trim().slice(0, 40),
    logoAccent: String(raw.logoAccent ?? current.logoAccent).trim().slice(0, 40),
    logoImageUrl: sanitizeAssetUrl(String(raw.logoImageUrl ?? current.logoImageUrl), ''),
    faviconUrl: sanitizeAssetUrl(String(raw.faviconUrl ?? current.faviconUrl), ''),
    primaryColor: sanitizeHexColor(String(raw.primaryColor ?? current.primaryColor), current.primaryColor),
    pageBackground: sanitizeHexColor(String(raw.pageBackground ?? current.pageBackground), current.pageBackground),
    storeLocationButtonText:
      String(raw.storeLocationButtonText ?? current.storeLocationButtonText).trim().slice(0, 40) ||
      current.storeLocationButtonText,
    categorySectionTitle:
      String(raw.categorySectionTitle ?? current.categorySectionTitle).trim().slice(0, 80) ||
      current.categorySectionTitle,
    eidBannerTitle:
      String(raw.eidBannerTitle ?? current.eidBannerTitle).trim().slice(0, 60) ||
      current.eidBannerTitle,
    eidBannerImage: sanitizeAssetUrl(
      String(raw.eidBannerImage ?? current.eidBannerImage),
      current.eidBannerImage,
    ),
    eidBannerCta:
      String(raw.eidBannerCta ?? current.eidBannerCta).trim().slice(0, 30) ||
      current.eidBannerCta,
    bestSellingBannerTitle:
      String(raw.bestSellingBannerTitle ?? current.bestSellingBannerTitle).trim().slice(0, 60) ||
      current.bestSellingBannerTitle,
    bestSellingBannerImage: sanitizeAssetUrl(
      String(raw.bestSellingBannerImage ?? current.bestSellingBannerImage),
      current.bestSellingBannerImage,
    ),
    bestSellingBannerCta:
      String(raw.bestSellingBannerCta ?? current.bestSellingBannerCta).trim().slice(0, 30) ||
      current.bestSellingBannerCta,
    eidSectionTitle:
      String(raw.eidSectionTitle ?? current.eidSectionTitle).trim().slice(0, 80) ||
      current.eidSectionTitle,
    bestSellingSectionTitle:
      String(raw.bestSellingSectionTitle ?? current.bestSellingSectionTitle).trim().slice(0, 80) ||
      current.bestSellingSectionTitle,
    limitedOfferTitle:
      String(raw.limitedOfferTitle ?? current.limitedOfferTitle).trim().slice(0, 80) ||
      current.limitedOfferTitle,
    limitedOfferSubtitle:
      String(raw.limitedOfferSubtitle ?? current.limitedOfferSubtitle).trim().slice(0, 220) ||
      current.limitedOfferSubtitle,
    limitedOfferCta:
      String(raw.limitedOfferCta ?? current.limitedOfferCta).trim().slice(0, 30) ||
      current.limitedOfferCta,
    limitedOfferImage: sanitizeAssetUrl(
      String(raw.limitedOfferImage ?? current.limitedOfferImage),
      current.limitedOfferImage,
    ),
    recentSectionTitle:
      String(raw.recentSectionTitle ?? current.recentSectionTitle).trim().slice(0, 80) ||
      current.recentSectionTitle,
    footerTagline:
      String(raw.footerTagline ?? current.footerTagline).trim().slice(0, 260) ||
      current.footerTagline,
    facebookUrl: sanitizeExternalUrl(String(raw.facebookUrl ?? current.facebookUrl), current.facebookUrl),
    instagramUrl: sanitizeExternalUrl(String(raw.instagramUrl ?? current.instagramUrl), current.instagramUrl),
    whatsappUrl: sanitizeExternalUrl(String(raw.whatsappUrl ?? current.whatsappUrl), current.whatsappUrl),
    youtubeUrl: sanitizeExternalUrl(String(raw.youtubeUrl ?? current.youtubeUrl), current.youtubeUrl),
    copyrightText:
      String(raw.copyrightText ?? current.copyrightText).trim().slice(0, 100) ||
      current.copyrightText,
    designCreditText:
      String(raw.designCreditText ?? current.designCreditText).trim().slice(0, 100) ||
      current.designCreditText,
    aboutText: String(raw.aboutText ?? current.aboutText).trim().slice(0, 1200) || current.aboutText,
    privacyText: String(raw.privacyText ?? current.privacyText).trim().slice(0, 1200) || current.privacyText,
    refundText: String(raw.refundText ?? current.refundText).trim().slice(0, 1200) || current.refundText,
    contactText: String(raw.contactText ?? current.contactText).trim().slice(0, 600) || current.contactText,
    storeLocations: cleanLocations.length > 0 ? cleanLocations : current.storeLocations,
  };
}

function validateAndSanitizeProduct(
  raw: Partial<Product>,
  fallbackId?: string,
): { product?: Product; error?: string } {
  const title = String(raw.title ?? '').trim().slice(0, 140);
  const code = String(raw.code ?? '').trim().slice(0, 40);
  const originalPrice = Number(raw.originalPrice);
  const price = Number(raw.price);
  const image = sanitizeAssetUrl(String(raw.image ?? ''), '');

  if (title.length < 2) return { error: 'Product title is required.' };
  if (code.length < 1) return { error: 'Product code is required.' };
  if (!Number.isFinite(price) || price <= 0) return { error: 'Sale price must be positive.' };
  if (!Number.isFinite(originalPrice) || originalPrice < price) {
    return { error: 'Original price must be greater than or equal to sale price.' };
  }
  if (!image) return { error: 'A valid product image URL or upload is required.' };

  const badge: Product['badge'] =
    raw.badge === 'MEN' || raw.badge === 'SALE' || raw.badge === 'HOT'
      ? raw.badge
      : 'NEW';

  const categories: Product['categories'] = Array.isArray(raw.categories)
    ? raw.categories.filter(
        (c): c is 'eid' | 'best-selling' => c === 'eid' || c === 'best-selling',
      )
    : ['eid'];
  if (categories.length === 0) categories.push('eid');

  const sizes: PanjabiSize[] = Array.isArray(raw.sizes)
    ? raw.sizes.filter(
        (s): s is PanjabiSize => s === 'M' || s === 'L' || s === 'XL' || s === 'XXL',
      )
    : ['M', 'L', 'XL', 'XXL'];
  if (sizes.length === 0) sizes.push('M', 'L', 'XL', 'XXL');

  const ratingNum =
    raw.rating !== undefined && raw.rating !== null && raw.rating !== ('' as unknown)
      ? Math.min(5, Math.max(1, Math.round(Number(raw.rating))))
      : undefined;

  return {
    product: {
      id: fallbackId || `pb-${crypto.randomBytes(4).toString('hex')}`,
      code,
      title,
      originalPrice: Math.round(originalPrice),
      price: Math.round(price),
      image,
      badge,
      categories,
      rating: Number.isFinite(ratingNum) ? ratingNum : undefined,
      fabric: String(raw.fabric ?? '100% Premium Cotton').trim().slice(0, 80) || '100% Premium Cotton',
      color: String(raw.color ?? 'Classic').trim().slice(0, 60) || 'Classic',
      description:
        String(raw.description ?? 'Crafted for festive and everyday comfort.').trim().slice(0, 500) ||
        'Crafted for festive and everyday comfort.',
      sizes,
    },
  };
}

function detectImageExtension(mime: string, buffer: Buffer): string | null {
  if (
    mime === 'image/png' &&
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return '.png';
  }
  if (
    (mime === 'image/jpeg' || mime === 'image/jpg') &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return '.jpg';
  }
  if (
    mime === 'image/webp' &&
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  if (
    (mime === 'image/x-icon' || mime === 'image/vnd.microsoft.icon') &&
    buffer.length >= 4 &&
    buffer[0] === 0x00 &&
    buffer[1] === 0x00 &&
    (buffer[2] === 0x01 || buffer[2] === 0x02) &&
    buffer[3] === 0x00
  ) {
    return '.ico';
  }
  return null;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  app.use('/uploads', express.static(UPLOADS_DIR));

  // Public bootstrap (never returns user hashes or admin credentials)
  app.get('/api/bootstrap', (_req, res) => {
    const adminNeedsSetup = !hasEnvAdmin() && !store.adminCredential;
    res.json({
      siteConfig: store.siteConfig,
      products: store.products,
      adminNeedsSetup,
      adminControlledByEnv: hasEnvAdmin(),
    });
  });

  // One-time Admin bootstrap claim (active only when no ADMIN_PASSWORD env & no claimed credential)
  app.post('/api/auth/admin-claim', (req, res) => {
    if (hasEnvAdmin() || store.adminCredential) {
      res.status(409).json({
        error: 'Admin credentials are already configured.',
      });
      return;
    }
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');
    if (username.length < 3 || username.length > 32 || /\s/.test(username)) {
      res.status(400).json({
        error: 'Admin username must be 3–32 characters with no spaces.',
      });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({
        error: 'Admin password must be at least 6 characters long.',
      });
      return;
    }

    const { salt, hash } = hashPassword(password);
    store.adminCredential = {
      username,
      salt,
      hash,
      updatedAt: new Date().toISOString(),
    };
    saveStore(store);

    const adminUser: AuthUser = {
      id: 'admin',
      username,
      name: 'Store Admin',
      email: '',
      phone: '',
      role: 'admin',
    };
    res.status(201).json({
      token: signToken(adminUser),
      user: adminUser,
    });
  });

  // Customer Sign Up
  app.post('/api/auth/signup', (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const username = String(req.body?.username ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const password = String(req.body?.password ?? '');

    const validation = validateSignupInput({ name, username, password });
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const normalized = username.toLowerCase();
    const envAdminName = getEnvAdminUsername().toLowerCase();
    const claimedAdminName = store.adminCredential?.username.toLowerCase();

    if (
      normalized === envAdminName ||
      (claimedAdminName && normalized === claimedAdminName)
    ) {
      res.status(409).json({ error: 'That username is reserved.' });
      return;
    }

    const duplicate = store.users.find(
      (u) =>
        u.username.toLowerCase() === normalized ||
        (u.email && u.email.toLowerCase() === normalized),
    );
    if (duplicate) {
      res.status(409).json({
        error: 'An account with that email or username already exists.',
      });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const isEmail = username.includes('@');
    const newUser: StoredUser = {
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      username,
      name,
      email: isEmail ? username : '',
      phone,
      role: 'customer',
      salt,
      hash,
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore(store);

    const publicUser: AuthUser = {
      id: newUser.id,
      username: newUser.username,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: 'customer',
    };

    res.status(201).json({
      token: signToken(publicUser),
      user: publicUser,
    });
  });

  // Unified Login (Customer OR Admin using same form)
  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    // 1. Check Admin first (env override takes precedence)
    if (hasEnvAdmin()) {
      const expectedUser = getEnvAdminUsername();
      const expectedPass = process.env.ADMIN_PASSWORD!.trim();
      if (
        timingSafeTextEqual(username.toLowerCase(), expectedUser.toLowerCase()) &&
        timingSafeTextEqual(password, expectedPass)
      ) {
        const adminUser: AuthUser = {
          id: 'admin',
          username: expectedUser,
          name: 'Store Admin',
          email: '',
          phone: '',
          role: 'admin',
        };
        res.json({ token: signToken(adminUser), user: adminUser });
        return;
      }
    } else if (store.adminCredential) {
      if (
        timingSafeTextEqual(
          username.toLowerCase(),
          store.adminCredential.username.toLowerCase(),
        ) &&
        verifyPassword(
          password,
          store.adminCredential.salt,
          store.adminCredential.hash,
        )
      ) {
        const adminUser: AuthUser = {
          id: 'admin',
          username: store.adminCredential.username,
          name: 'Store Admin',
          email: '',
          phone: '',
          role: 'admin',
        };
        res.json({ token: signToken(adminUser), user: adminUser });
        return;
      }
    }

    // 2. Check Customer accounts
    const normalized = username.toLowerCase();
    const customer = store.users.find(
      (u) =>
        u.username.toLowerCase() === normalized ||
        (u.email && u.email.toLowerCase() === normalized),
    );
    if (customer && verifyPassword(password, customer.salt, customer.hash)) {
      const publicUser: AuthUser = {
        id: customer.id,
        username: customer.username,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: 'customer',
      };
      res.json({ token: signToken(publicUser), user: publicUser });
      return;
    }

    res.status(401).json({ error: 'Invalid username or password.' });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.authUser });
  });

  app.post(
    '/api/admin/credentials',
    requireAdmin,
    (req: AuthenticatedRequest, res) => {
      if (hasEnvAdmin()) {
        res.status(400).json({
          error:
            'Admin credentials are currently controlled by environment secrets (ADMIN_USERNAME / ADMIN_PASSWORD).',
        });
        return;
      }
      const username = String(req.body?.username ?? '').trim();
      const password = String(req.body?.password ?? '');
      if (username.length < 3 || username.length > 32 || /\s/.test(username)) {
        res.status(400).json({
          error: 'Username must be 3–32 characters with no spaces.',
        });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({
          error: 'Password must be at least 6 characters long.',
        });
        return;
      }
      const { salt, hash } = hashPassword(password);
      store.adminCredential = {
        username,
        salt,
        hash,
        updatedAt: new Date().toISOString(),
      };
      saveStore(store);

      const updatedUser: AuthUser = {
        id: 'admin',
        username,
        name: 'Store Admin',
        email: '',
        phone: '',
        role: 'admin',
      };
      res.json({ token: signToken(updatedUser), user: updatedUser });
    },
  );

  // Orders: create, track, and customer history
  app.post('/api/orders', (req, res) => {
    const customerName = String(req.body?.customerName ?? '').trim();
    const phone = String(req.body?.phone ?? '').trim();
    const address = String(req.body?.address ?? '').trim();
    const deliveryZone: DeliveryZone =
      req.body?.deliveryZone === 'outside' ? 'outside' : 'dhaka';
    const paymentMethod: PaymentMethod =
      req.body?.paymentMethod === 'bkash' || req.body?.paymentMethod === 'nagad'
        ? req.body.paymentMethod
        : 'cod';

    const validation = validateCheckoutInput({ customerName, phone, address });
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Cart cannot be empty.' });
      return;
    }

    const resolvedItems: Order['items'] = [];
    for (const rawItem of rawItems) {
      const product = store.products.find(
        (p) => p.id === String(rawItem?.productId ?? ''),
      );
      if (!product) {
        res.status(400).json({ error: 'One or more products are no longer available.' });
        return;
      }
      const size: PanjabiSize =
        rawItem?.size === 'M' ||
        rawItem?.size === 'L' ||
        rawItem?.size === 'XL' ||
        rawItem?.size === 'XXL'
          ? rawItem.size
          : 'L';
      const quantity = Math.min(20, Math.max(1, Math.floor(Number(rawItem?.quantity) || 1)));
      resolvedItems.push({ product, size, quantity });
    }

    const authUser = extractBearerUser(req);
    const totals = calculateCartTotals(resolvedItems, deliveryZone);
    const newOrder: Order = {
      id: `PB-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      userId: authUser?.id,
      customerName,
      phone,
      address,
      deliveryZone,
      paymentMethod,
      items: resolvedItems,
      subtotal: totals.subtotal,
      deliveryFee: totals.deliveryFee,
      total: totals.total,
      status: 'Confirmed',
    };

    store.orders.unshift(newOrder);
    saveStore(store);
    res.status(201).json({ order: newOrder });
  });

  app.get('/api/orders/my', requireAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.authUser!.id;
    const myOrders = store.orders.filter((o) => o.userId === userId);
    res.json({ orders: myOrders });
  });

  app.get('/api/orders/track/:id', (req, res) => {
    const queryId = String(req.params.id ?? '').trim().toUpperCase();
    const order = store.orders.find((o) => o.id.toUpperCase() === queryId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const authUser = extractBearerUser(req);
    const isPrivileged =
      authUser?.role === 'admin' ||
      (authUser && order.userId && order.userId === authUser.id);

    res.json({
      order: {
        id: order.id,
        createdAt: order.createdAt,
        customerName: isPrivileged
          ? order.customerName
          : `${order.customerName.slice(0, 2)}***`,
        phone: isPrivileged ? order.phone : '••••••',
        address: isPrivileged
          ? order.address
          : order.deliveryZone === 'dhaka'
            ? 'Inside Dhaka'
            : 'Outside Dhaka',
        deliveryZone: order.deliveryZone,
        paymentMethod: order.paymentMethod,
        items: order.items,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
        status: order.status,
      },
    });
  });

  // Admin CMS Endpoints
  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const updated = sanitizeSiteConfig(req.body ?? {}, store.siteConfig);
    store.siteConfig = updated;
    saveStore(store);
    res.json({ siteConfig: updated });
  });

  app.post('/api/admin/config/reset', requireAdmin, (_req, res) => {
    store.siteConfig = { ...DEFAULT_SITE_CONFIG };
    saveStore(store);
    res.json({ siteConfig: store.siteConfig });
  });

  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const { product, error } = validateAndSanitizeProduct(req.body ?? {});
    if (!product) {
      res.status(400).json({ error });
      return;
    }
    store.products.unshift(product);
    saveStore(store);
    res.status(201).json({ product, products: store.products });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id ?? '');
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const { product, error } = validateAndSanitizeProduct(req.body ?? {}, id);
    if (!product) {
      res.status(400).json({ error });
      return;
    }
    store.products[idx] = product;
    saveStore(store);
    res.json({ product, products: store.products });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id ?? '');
    const before = store.products.length;
    store.products = store.products.filter((p) => p.id !== id);
    if (store.products.length === before) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    saveStore(store);
    res.json({ products: store.products });
  });

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    res.json({ orders: store.orders });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const id = String(req.params.id ?? '');
    const status = String(req.body?.status ?? '') as OrderStatus;
    if (
      status !== 'Confirmed' &&
      status !== 'Packed' &&
      status !== 'Shipped' &&
      status !== 'Delivered'
    ) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const order = store.orders.find((o) => o.id === id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    order.status = status;
    saveStore(store);
    res.json({ order });
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
    const dataUrl = String(req.body?.dataUrl ?? '').trim();
    const match =
      /^data:(image\/(?:png|jpeg|jpg|webp|x-icon|vnd\.microsoft\.icon));base64,([A-Za-z0-9+/=]+)$/i.exec(
        dataUrl,
      );
    if (!match) {
      res.status(400).json({
        error: 'Only PNG, JPG, WEBP, or ICO image files are supported.',
      });
      return;
    }

    const mime = match[1].toLowerCase();
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image must be smaller than 2 MB.' });
      return;
    }

    const ext = detectImageExtension(mime, buffer);
    if (!ext) {
      res.status(400).json({
        error: 'File content does not match a valid PNG, JPG, WEBP, or ICO image.',
      });
      return;
    }

    const fileName = `${crypto.randomUUID()}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, fileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${fileName}` });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PanjabiBari server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
