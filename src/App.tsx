import { useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { LimitedOfferBanner } from './components/LimitedOfferBanner';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { PromoBanners } from './components/PromoBanners';
import { SectionHeaderBar } from './components/SectionHeaderBar';
import { ShopView } from './components/ShopView';
import {
  InfoModal,
  MyAccountModal,
  StoreLocationModal,
  TrackOrderModal,
} from './components/StoreModals';
import { DEFAULT_SITE_CONFIG } from './data/defaultSiteConfig';
import { PRODUCTS, SEED_ORDERS } from './data/products';
import type {
  ActiveNav,
  AuthUser,
  CartItem,
  CustomerProfile,
  DeliveryZone,
  InfoModalTopic,
  Order,
  PanjabiSize,
  PaymentMethod,
  Product,
  SiteConfig,
} from './types/store';
import {
  addToCart,
  pushRecentProductId,
  sanitizeAssetUrl,
  sanitizeHexColor,
  updateCartQuantity,
} from './utils/storeLogic';

const STORAGE_KEYS = {
  cart: 'pb_cart_v1',
  orders: 'pb_orders_v1',
  recent: 'pb_recent_v1',
  profile: 'pb_profile_v1',
};

const DEFAULT_PROFILE: CustomerProfile = {
  name: '',
  phone: '',
  email: '',
  address: '',
  deliveryZone: 'dhaka',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);
  const [adminControlledByEnv, setAdminControlledByEnv] = useState(false);

  // Auth token & user stay strictly in React memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  const [activeNav, setActiveNav] = useState<ActiveNav>('home');
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, []),
  );
  const [orders, setOrders] = useState<Order[]>(() =>
    readStorage<Order[]>(STORAGE_KEYS.orders, SEED_ORDERS),
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.recent, []),
  );
  const [profile, setProfile] = useState<CustomerProfile>(() =>
    readStorage<CustomerProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE),
  );

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [trackOrderOpen, setTrackOrderOpen] = useState(false);
  const [trackOrderId, setTrackOrderId] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const [storeLocOpen, setStoreLocOpen] = useState(false);
  const [infoTopic, setInfoTopic] = useState<InfoModalTopic>(null);

  // Load persisted storefront config & products from backend
  useEffect(() => {
    fetch('/api/bootstrap')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.siteConfig) setSiteConfig(data.siteConfig);
        if (Array.isArray(data.products)) setProducts(data.products);
        setAdminNeedsSetup(Boolean(data.adminNeedsSetup));
        setAdminControlledByEnv(Boolean(data.adminControlledByEnv));
      })
      .catch(() => {});
  }, []);

  // Sync dynamic document.title & <link rel="icon"> whenever siteConfig updates
  useEffect(() => {
    document.title = siteConfig.siteTitle || DEFAULT_SITE_CONFIG.siteTitle;
    const safeFavicon = sanitizeAssetUrl(siteConfig.faviconUrl, '');
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (safeFavicon) {
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = safeFavicon;
    } else if (link) {
      link.removeAttribute('href');
    }
  }, [siteConfig.siteTitle, siteConfig.faviconUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recentIds));
    } catch {
      // ignore
    }
  }, [recentIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  // Load authenticated customer's order history when logged in
  useEffect(() => {
    if (!authToken || !authUser || authUser.role !== 'customer') return;
    fetch('/api/orders/my', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.orders) && data.orders.length > 0) {
          setOrders(data.orders);
        }
      })
      .catch(() => {});
  }, [authToken, authUser]);

  const eidProducts = useMemo(
    () => products.filter((p) => p.categories.includes('eid')),
    [products],
  );

  const bestSellingProducts = useMemo(
    () => products.filter((p) => p.categories.includes('best-selling')),
    [products],
  );

  const recentProducts = useMemo(
    () =>
      recentIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [recentIds, products],
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const handleAuthenticated = (token: string, user: AuthUser) => {
    setAuthToken(token);
    setAuthUser(user);
    if (user.role === 'admin') {
      setAdminNeedsSetup(false);
      setShowAdminPanel(true);
    } else {
      setShowAdminPanel(false);
      setProfile((prev) => ({
        ...prev,
        name: prev.name || user.name,
        phone: prev.phone || user.phone,
        email: prev.email || user.email,
      }));
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setAuthUser(null);
    setShowAdminPanel(false);
  };

  const handleOpenProduct = (product: Product) => {
    setSelectedProduct(product);
    setRecentIds((prev) => pushRecentProductId(prev, product.id, 4));
  };

  const handleAddToCart = (
    product: Product,
    size: PanjabiSize,
    quantity: number,
  ) => {
    setCart((prev) => addToCart(prev, product, size, quantity));
  };

  const handleOrderNow = (
    product: Product,
    size: PanjabiSize,
    quantity: number,
  ) => {
    setCart((prev) => addToCart(prev, product, size, quantity));
    setSelectedProduct(null);
    setCartOpen(true);
  };

  const handleUpdateQty = (
    productId: string,
    size: PanjabiSize,
    qty: number,
  ) => {
    setCart((prev) => updateCartQuantity(prev, productId, size, qty));
  };

  const handlePlaceOrder = async (payload: {
    customerName: string;
    phone: string;
    address: string;
    deliveryZone: DeliveryZone;
    paymentMethod: PaymentMethod;
  }): Promise<Order> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...payload,
        items: cart.map((item) => ({
          productId: item.product.id,
          size: item.size,
          quantity: item.quantity,
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not place order.');
    }
    const newOrder = data.order as Order;
    setOrders((prev) => [newOrder, ...prev]);
    setProfile((prev) => ({
      ...prev,
      name: payload.customerName,
      phone: payload.phone,
      address: payload.address,
      deliveryZone: payload.deliveryZone,
    }));
    setCart([]);
    return newOrder;
  };

  const handleNavigate = (nav: ActiveNav) => {
    setActiveNav(nav);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTrackOrder = (orderId = '') => {
    setTrackOrderId(orderId);
    setTrackOrderOpen(true);
  };

  if (showAdminPanel && authToken && authUser?.role === 'admin') {
    return (
      <AdminPanel
        token={authToken}
        user={authUser}
        siteConfig={siteConfig}
        products={products}
        adminControlledByEnv={adminControlledByEnv}
        onConfigUpdated={setSiteConfig}
        onProductsUpdated={setProducts}
        onAuthUpdated={(t, u) => {
          setAuthToken(t);
          setAuthUser(u);
        }}
        onViewStore={() => setShowAdminPanel(false)}
        onLogout={handleLogout}
      />
    );
  }

  const pageBg = sanitizeHexColor(siteConfig.pageBackground, '#f2f4f8');
  const accentColor = sanitizeHexColor(siteConfig.primaryColor, '#e85d04');

  return (
    <div
      style={{ backgroundColor: pageBg }}
      className="min-h-screen flex flex-col text-[#111827]"
    >
      <Navbar
        activeNav={activeNav}
        cartCount={cartCount}
        siteConfig={siteConfig}
        authUser={authUser}
        onNavigate={handleNavigate}
        onOpenTrackOrder={() => handleOpenTrackOrder()}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenStoreLocation={() => setStoreLocOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenAdminPanel={() => setShowAdminPanel(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activeNav === 'home' ? (
          <>
            {/* Category Section */}
            <section
              aria-label="Category Section"
              className="max-w-[1250px] mx-auto px-4 xl:px-0 pt-5 pb-4 space-y-5"
            >
              <SectionHeaderBar
                title={siteConfig.categorySectionTitle}
                onSeeMore={() => handleNavigate('shop')}
              />
              <PromoBanners
                siteConfig={siteConfig}
                onSelectEid={() => handleNavigate('eid')}
                onSelectBestSelling={() => handleNavigate('best-selling')}
              />
            </section>

            {/* Eid Panjabi Collection */}
            <section
              aria-label="Eid Panjabi Collection"
              className="max-w-[1250px] mx-auto px-4 xl:px-0 pt-5 pb-4 space-y-5"
            >
              <SectionHeaderBar
                title={siteConfig.eidSectionTitle}
                onSeeMore={() => handleNavigate('eid')}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {eidProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    badgeText={product.badge}
                    buttonVariant="black"
                    accentColor={accentColor}
                    onSelect={handleOpenProduct}
                  />
                ))}
              </div>
            </section>

            {/* Best Selling Panjabi */}
            <section
              aria-label="Best Selling Panjabi"
              className="max-w-[1250px] mx-auto px-4 xl:px-0 pt-6 pb-8 space-y-5"
            >
              <SectionHeaderBar
                title={siteConfig.bestSellingSectionTitle}
                onSeeMore={() => handleNavigate('best-selling')}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {bestSellingProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    badgeText="MEN"
                    buttonVariant="orange"
                    accentColor={accentColor}
                    onSelect={handleOpenProduct}
                  />
                ))}
              </div>
            </section>

            {/* Limited Time Offer Banner */}
            <LimitedOfferBanner
              siteConfig={siteConfig}
              onShopNow={() => handleNavigate('shop')}
            />

            {/* Recent Products */}
            <section
              aria-label="Recent Products"
              className="max-w-[1250px] mx-auto px-4 xl:px-0 pt-7 pb-10 space-y-5"
            >
              <SectionHeaderBar
                title={siteConfig.recentSectionTitle}
                onSeeMore={() => handleNavigate('shop')}
              />
              {recentProducts.length > 0 ? (
                <div
                  data-testid="recent-products-grid"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                  {recentProducts.map((product) => (
                    <ProductCard
                      key={`recent-${product.id}`}
                      product={product}
                      badgeText={product.badge}
                      buttonVariant="black"
                      accentColor={accentColor}
                      onSelect={handleOpenProduct}
                    />
                  ))}
                </div>
              ) : (
                <div className="h-[72px]" aria-hidden="true" />
              )}
            </section>
          </>
        ) : (
          <ShopView
            key={activeNav}
            products={products}
            initialCategory={activeNav === 'shop' ? 'all' : activeNav}
            onBackHome={() => handleNavigate('home')}
            onSelectProduct={handleOpenProduct}
          />
        )}
      </main>

      <Footer
        siteConfig={siteConfig}
        onNavigateShop={() => handleNavigate('shop')}
        onNavigateEid={() => handleNavigate('eid')}
        onOpenTrackOrder={() => handleOpenTrackOrder()}
        onOpenInfo={(topic) => setInfoTopic(topic)}
      />

      {/* Interactive Modals & Drawers */}
      <ProductModal
        key={selectedProduct?.id ?? 'none'}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onOrderNow={handleOrderNow}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        profile={profile}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onPlaceOrder={handlePlaceOrder}
        onTrackOrder={(orderId) => handleOpenTrackOrder(orderId)}
      />

      <AuthModal
        open={authOpen}
        adminNeedsSetup={adminNeedsSetup}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <TrackOrderModal
        key={trackOrderId || 'default-track'}
        open={trackOrderOpen}
        orders={orders}
        token={authToken}
        initialOrderId={trackOrderId}
        onClose={() => setTrackOrderOpen(false)}
      />

      <MyAccountModal
        open={accountOpen}
        authUser={authUser}
        profile={profile}
        orders={orders}
        onSaveProfile={setProfile}
        onTrackOrder={(orderId) => handleOpenTrackOrder(orderId)}
        onOpenLogin={() => setAuthOpen(true)}
        onOpenAdminPanel={() => setShowAdminPanel(true)}
        onClose={() => setAccountOpen(false)}
      />

      <StoreLocationModal
        open={storeLocOpen}
        siteConfig={siteConfig}
        onClose={() => setStoreLocOpen(false)}
      />

      <InfoModal
        topic={infoTopic}
        siteConfig={siteConfig}
        onClose={() => setInfoTopic(null)}
      />
    </div>
  );
}
