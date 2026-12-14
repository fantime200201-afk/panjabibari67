import {
  Check,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LogOut,
  Package,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Shield,
  ShoppingCart,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AuthUser,
  Order,
  OrderStatus,
  PanjabiSize,
  Product,
  ProductBadge,
  ProductCategory,
  SiteConfig,
} from '../types/store';
import { formatTaka } from '../utils/storeLogic';

interface AdminPanelProps {
  token: string;
  user: AuthUser;
  siteConfig: SiteConfig;
  products: Product[];
  adminControlledByEnv: boolean;
  onConfigUpdated: (config: SiteConfig) => void;
  onProductsUpdated: (products: Product[]) => void;
  onAuthUpdated: (token: string, user: AuthUser) => void;
  onViewStore: () => void;
  onLogout: () => void;
}

type AdminTab = 'branding' | 'sections' | 'products' | 'orders' | 'footer' | 'security';

const EMPTY_PRODUCT_FORM: Omit<Product, 'id'> = {
  code: '',
  title: '',
  originalPrice: 1200,
  price: 499,
  image: '/assets/images/panjabi-200.png',
  badge: 'NEW',
  categories: ['eid'],
  rating: undefined,
  fabric: '100% Premium Cotton',
  color: 'Classic',
  description: 'Crafted for festive and everyday comfort.',
  sizes: ['M', 'L', 'XL', 'XXL'],
};

export function AdminPanel({
  token,
  user,
  siteConfig,
  products,
  adminControlledByEnv,
  onConfigUpdated,
  onProductsUpdated,
  onAuthUpdated,
  onViewStore,
  onLogout,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('branding');
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [orders, setOrders] = useState<Order[]>([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Product editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<Omit<Product, 'id'>>(EMPTY_PRODUCT_FORM);

  // Admin credentials update state
  const [newAdminUsername, setNewAdminUsername] = useState(user.username);
  const [newAdminPassword, setNewAdminPassword] = useState('');

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    if (activeTab === 'orders') {
      fetch('/api/admin/orders', {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((data) => {
          if (Array.isArray(data.orders)) setOrders(data.orders);
        })
        .catch(() => {});
    }
  }, [activeTab, token]);

  const showToast = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 2500);
  };

  const uploadFileToServer = async (file: File): Promise<string | null> => {
    setErrorMsg('');
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Image file must be under 2 MB.');
      return null;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ dataUrl }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Upload failed.');
      return null;
    }
    return data.url as string;
  };

  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save settings.');
        return;
      }
      onConfigUpdated(data.siteConfig);
      showToast('Website settings saved and published.');
    } catch {
      setErrorMsg('Network error while saving settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfig = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/config/reset', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.siteConfig) {
        setDraft(data.siteConfig);
        onConfigUpdated(data.siteConfig);
        showToast('Restored default site settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const url = editingProductId
        ? `/api/admin/products/${editingProductId}`
        : '/api/admin/products';
      const method = editingProductId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(productForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not save product.');
        return;
      }
      onProductsUpdated(data.products);
      setEditingProductId(null);
      setProductForm(EMPTY_PRODUCT_FORM);
      showToast(editingProductId ? 'Product updated.' : 'New product added.');
    } catch {
      setErrorMsg('Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setErrorMsg('');
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.products)) {
      onProductsUpdated(data.products);
      if (editingProductId === id) {
        setEditingProductId(null);
        setProductForm(EMPTY_PRODUCT_FORM);
      }
      showToast('Product removed.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? data.order : o)),
      );
      showToast(`Order ${orderId} marked as ${status}.`);
    }
  };

  const handleUpdateAdminCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/credentials', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          username: newAdminUsername,
          password: newAdminPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not update credentials.');
        return;
      }
      onAuthUpdated(data.token, data.user);
      setNewAdminPassword('');
      showToast('Admin credentials updated.');
    } finally {
      setSaving(false);
    }
  };

  const toggleProductCategory = (cat: ProductCategory) => {
    setProductForm((prev) => {
      const exists = prev.categories.includes(cat);
      const next = exists
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat];
      return { ...prev, categories: next.length > 0 ? next : [cat] };
    });
  };

  const toggleProductSize = (size: PanjabiSize) => {
    setProductForm((prev) => {
      const exists = prev.sizes.includes(size);
      const next = exists
        ? prev.sizes.filter((s) => s !== size)
        : [...prev.sizes, size];
      return { ...prev, sizes: next.length > 0 ? next : [size] };
    });
  };

  const tabs: { id: AdminTab; label: string; icon: typeof Palette }[] = [
    { id: 'branding', label: 'Logo, Favicon & Colors', icon: Palette },
    { id: 'sections', label: 'Banners & Sections', icon: Layers },
    { id: 'products', label: `Products (${products.length})`, icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'footer', label: 'Footer & Outlets', icon: ImageIcon },
    { id: 'security', label: 'Admin Access', icon: Shield },
  ];

  return (
    <div data-testid="admin-panel" className="min-h-screen bg-[#f2f4f8] text-gray-900">
      {/* Admin Top Header */}
      <header className="bg-[#000000] text-white sticky top-0 z-40 border-b border-white/15">
        <div className="max-w-[1250px] mx-auto px-4 h-[54px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="bg-[#e85d04] text-white text-[11px] font-bold px-2.5 py-1 rounded-[4px] uppercase tracking-wider">
              Admin Panel
            </span>
            <span className="text-[13px] text-gray-300 hidden sm:inline">
              Signed in as <strong className="text-white">{user.username}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onViewStore}
              className="bg-white/10 hover:bg-white/20 text-white text-[12px] font-semibold px-3.5 py-1.5 rounded-[4px] flex items-center gap-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>View Live Store</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="bg-[#e85d04] hover:bg-[#d15203] text-white text-[12px] font-semibold px-3.5 py-1.5 rounded-[4px] flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-[1250px] mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-2">
          <div className="bg-white border border-[#e2e2e2] rounded-[4px] p-2 space-y-1">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[4px] text-[13px] font-semibold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#000000] text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#e85d04]' : 'text-gray-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleResetConfig}
            disabled={saving}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-[4px] border border-gray-300 bg-white hover:bg-gray-50 text-[12px] font-semibold text-gray-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Site Text &amp; Branding</span>
          </button>
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-4">
          {statusMsg && (
            <div
              role="status"
              className="bg-green-50 border border-green-300 text-green-900 rounded-[4px] px-4 py-2.5 text-[13px] font-medium flex items-center gap-2"
            >
              <Check className="w-4 h-4 text-green-600" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="bg-red-50 border border-red-300 text-red-900 rounded-[4px] px-4 py-2.5 text-[13px] font-medium"
            >
              {errorMsg}
            </div>
          )}

          {/* TAB 1: BRANDING, LOGO & FAVICON */}
          {activeTab === 'branding' && (
            <form
              onSubmit={handleSaveConfig}
              className="bg-white border border-[#e2e2e2] rounded-[4px] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div>
                  <h2 className="text-[17px] font-bold">Website Logo, Favicon &amp; Theme</h2>
                  <p className="text-[12.5px] text-gray-500">
                    Control your brand logo, browser tab title, favicon icon, and theme colors.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#e85d04] hover:bg-[#d15203] text-white text-[12px] font-bold px-4 py-2 rounded-[4px] flex items-center gap-1.5 uppercase cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="cfg-title" className="block text-[12px] font-semibold mb-1">
                    Browser Tab Title (&lt;title&gt;)
                  </label>
                  <input
                    id="cfg-title"
                    type="text"
                    value={draft.siteTitle}
                    onChange={(e) => setDraft({ ...draft, siteTitle: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-logo1" className="block text-[12px] font-semibold mb-1">
                    Logo Primary Text
                  </label>
                  <input
                    id="cfg-logo1"
                    type="text"
                    value={draft.logoPrimary}
                    onChange={(e) => setDraft({ ...draft, logoPrimary: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="cfg-logo2" className="block text-[12px] font-semibold mb-1">
                    Logo Accent Text
                  </label>
                  <input
                    id="cfg-logo2"
                    type="text"
                    value={draft.logoAccent}
                    onChange={(e) => setDraft({ ...draft, logoAccent: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                {/* Logo Image Upload / URL */}
                <div>
                  <label htmlFor="cfg-logo-img" className="block text-[12px] font-semibold mb-1">
                    Logo Image URL (Optional — replaces text logo)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="cfg-logo-img"
                      type="text"
                      value={draft.logoImageUrl}
                      onChange={(e) => setDraft({ ...draft, logoImageUrl: e.target.value })}
                      placeholder="/uploads/logo.png or https://..."
                      className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                    <label className="bg-black hover:bg-gray-800 text-white text-[12px] font-semibold px-3 py-2 rounded-[4px] flex items-center gap-1 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadFileToServer(f);
                          if (url) setDraft({ ...draft, logoImageUrl: url });
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* Favicon Upload / URL */}
                <div>
                  <label htmlFor="cfg-favicon" className="block text-[12px] font-semibold mb-1">
                    Favicon Icon URL / Upload (PNG, JPG, ICO)
                  </label>
                  <div className="flex gap-2 items-center">
                    <input
                      id="cfg-favicon"
                      type="text"
                      value={draft.faviconUrl}
                      onChange={(e) => setDraft({ ...draft, faviconUrl: e.target.value })}
                      placeholder="/uploads/favicon.png"
                      className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                    <label className="bg-black hover:bg-gray-800 text-white text-[12px] font-semibold px-3 py-2 rounded-[4px] flex items-center gap-1 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/x-icon,.ico"
                        className="sr-only"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadFileToServer(f);
                          if (url) setDraft({ ...draft, faviconUrl: url });
                        }}
                      />
                    </label>
                    {draft.faviconUrl && (
                      <img
                        src={draft.faviconUrl}
                        alt="Favicon preview"
                        className="w-8 h-8 rounded border border-gray-300 object-contain bg-white"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="cfg-primary-color" className="block text-[12px] font-semibold mb-1">
                    Brand Accent Color
                  </label>
                  <div className="flex gap-2 items-center">
                    <input
                      id="cfg-primary-color"
                      type="color"
                      value={draft.primaryColor}
                      onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                      className="h-9 w-12 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      aria-label="Brand accent hex color"
                      value={draft.primaryColor}
                      onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                      className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cfg-bg-color" className="block text-[12px] font-semibold mb-1">
                    Page Background Color
                  </label>
                  <div className="flex gap-2 items-center">
                    <input
                      id="cfg-bg-color"
                      type="color"
                      value={draft.pageBackground}
                      onChange={(e) => setDraft({ ...draft, pageBackground: e.target.value })}
                      className="h-9 w-12 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      aria-label="Page background hex color"
                      value={draft.pageBackground}
                      onChange={(e) => setDraft({ ...draft, pageBackground: e.target.value })}
                      className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cfg-store-btn" className="block text-[12px] font-semibold mb-1">
                    Header Store Location Button Text
                  </label>
                  <input
                    id="cfg-store-btn"
                    type="text"
                    value={draft.storeLocationButtonText}
                    onChange={(e) =>
                      setDraft({ ...draft, storeLocationButtonText: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: BANNERS & SECTION HEADERS */}
          {activeTab === 'sections' && (
            <form
              onSubmit={handleSaveConfig}
              className="bg-white border border-[#e2e2e2] rounded-[4px] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div>
                  <h2 className="text-[17px] font-bold">Homepage Banners &amp; Section Headings</h2>
                  <p className="text-[12.5px] text-gray-500">
                    Edit section bars, promo cards, and the Limited Time Offer banner.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#e85d04] hover:bg-[#d15203] text-white text-[12px] font-bold px-4 py-2 rounded-[4px] flex items-center gap-1.5 uppercase cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sec-cat" className="block text-[12px] font-semibold mb-1">
                    Category Section Header
                  </label>
                  <input
                    id="sec-cat"
                    type="text"
                    value={draft.categorySectionTitle}
                    onChange={(e) => setDraft({ ...draft, categorySectionTitle: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="sec-eid" className="block text-[12px] font-semibold mb-1">
                    Eid Collection Section Header
                  </label>
                  <input
                    id="sec-eid"
                    type="text"
                    value={draft.eidSectionTitle}
                    onChange={(e) => setDraft({ ...draft, eidSectionTitle: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="sec-best" className="block text-[12px] font-semibold mb-1">
                    Best Selling Section Header
                  </label>
                  <input
                    id="sec-best"
                    type="text"
                    value={draft.bestSellingSectionTitle}
                    onChange={(e) =>
                      setDraft({ ...draft, bestSellingSectionTitle: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="sec-recent" className="block text-[12px] font-semibold mb-1">
                    Recent Products Section Header
                  </label>
                  <input
                    id="sec-recent"
                    type="text"
                    value={draft.recentSectionTitle}
                    onChange={(e) => setDraft({ ...draft, recentSectionTitle: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ban-eid-t" className="block text-[12px] font-semibold mb-1">
                    Left Promo Banner Title
                  </label>
                  <input
                    id="ban-eid-t"
                    type="text"
                    value={draft.eidBannerTitle}
                    onChange={(e) => setDraft({ ...draft, eidBannerTitle: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ban-best-t" className="block text-[12px] font-semibold mb-1">
                    Right Promo Banner Title
                  </label>
                  <input
                    id="ban-best-t"
                    type="text"
                    value={draft.bestSellingBannerTitle}
                    onChange={(e) =>
                      setDraft({ ...draft, bestSellingBannerTitle: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ban-eid-img" className="block text-[12px] font-semibold mb-1">
                    Left Promo Banner Image
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="ban-eid-img"
                      type="text"
                      value={draft.eidBannerImage}
                      onChange={(e) => setDraft({ ...draft, eidBannerImage: e.target.value })}
                      className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                    <label className="bg-black text-white text-[12px] font-semibold px-3 py-2 rounded-[4px] cursor-pointer">
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadFileToServer(f);
                          if (url) setDraft({ ...draft, eidBannerImage: url });
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label htmlFor="ban-best-img" className="block text-[12px] font-semibold mb-1">
                    Right Promo Banner Image
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="ban-best-img"
                      type="text"
                      value={draft.bestSellingBannerImage}
                      onChange={(e) =>
                        setDraft({ ...draft, bestSellingBannerImage: e.target.value })
                      }
                      className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                    <label className="bg-black text-white text-[12px] font-semibold px-3 py-2 rounded-[4px] cursor-pointer">
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadFileToServer(f);
                          if (url) setDraft({ ...draft, bestSellingBannerImage: url });
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="sm:col-span-2 pt-2 border-t border-gray-200">
                  <label htmlFor="offer-title" className="block text-[12px] font-semibold mb-1">
                    Limited Time Offer Heading
                  </label>
                  <input
                    id="offer-title"
                    type="text"
                    value={draft.limitedOfferTitle}
                    onChange={(e) => setDraft({ ...draft, limitedOfferTitle: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="offer-sub" className="block text-[12px] font-semibold mb-1">
                    Limited Time Offer Subtitle
                  </label>
                  <input
                    id="offer-sub"
                    type="text"
                    value={draft.limitedOfferSubtitle}
                    onChange={(e) =>
                      setDraft({ ...draft, limitedOfferSubtitle: e.target.value })
                    }
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="offer-cta" className="block text-[12px] font-semibold mb-1">
                    Offer Button Text
                  </label>
                  <input
                    id="offer-cta"
                    type="text"
                    value={draft.limitedOfferCta}
                    onChange={(e) => setDraft({ ...draft, limitedOfferCta: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="offer-img" className="block text-[12px] font-semibold mb-1">
                    Offer Backdrop Image
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="offer-img"
                      type="text"
                      value={draft.limitedOfferImage}
                      onChange={(e) => setDraft({ ...draft, limitedOfferImage: e.target.value })}
                      className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                    <label className="bg-black text-white text-[12px] font-semibold px-3 py-2 rounded-[4px] cursor-pointer">
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadFileToServer(f);
                          if (url) setDraft({ ...draft, limitedOfferImage: url });
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* TAB 3: PRODUCTS CRUD */}
          {activeTab === 'products' && (
            <div className="space-y-5">
              <form
                onSubmit={handleSaveProduct}
                className="bg-white border border-[#e2e2e2] rounded-[4px] p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                  <h2 className="text-[17px] font-bold">
                    {editingProductId ? 'Edit Product' : 'Add New Product'}
                  </h2>
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProductId(null);
                        setProductForm(EMPTY_PRODUCT_FORM);
                      }}
                      className="text-[12px] font-semibold text-gray-600 underline cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label htmlFor="prod-title" className="block text-[12px] font-semibold mb-1">
                      Product Title
                    </label>
                    <input
                      id="prod-title"
                      type="text"
                      required
                      value={productForm.title}
                      onChange={(e) =>
                        setProductForm({ ...productForm, title: e.target.value })
                      }
                      placeholder="e.g. Royal Navy Embroidery Panjabi / Code 710"
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="prod-code" className="block text-[12px] font-semibold mb-1">
                      Product Code
                    </label>
                    <input
                      id="prod-code"
                      type="text"
                      required
                      value={productForm.code}
                      onChange={(e) =>
                        setProductForm({ ...productForm, code: e.target.value })
                      }
                      placeholder="710"
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="prod-orig" className="block text-[12px] font-semibold mb-1">
                      Original Price (৳)
                    </label>
                    <input
                      id="prod-orig"
                      type="number"
                      min={1}
                      required
                      value={productForm.originalPrice}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          originalPrice: Number(e.target.value),
                        })
                      }
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="prod-price" className="block text-[12px] font-semibold mb-1">
                      Sale Price (৳)
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      min={1}
                      required
                      value={productForm.price}
                      onChange={(e) =>
                        setProductForm({ ...productForm, price: Number(e.target.value) })
                      }
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>

                  <div>
                    <label htmlFor="prod-badge" className="block text-[12px] font-semibold mb-1">
                      Badge
                    </label>
                    <select
                      id="prod-badge"
                      value={productForm.badge}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          badge: e.target.value as ProductBadge,
                        })
                      }
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    >
                      <option value="NEW">NEW</option>
                      <option value="MEN">MEN</option>
                      <option value="SALE">SALE</option>
                      <option value="HOT">HOT</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="prod-img" className="block text-[12px] font-semibold mb-1">
                      Product Image URL or Upload
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="prod-img"
                        type="text"
                        required
                        value={productForm.image}
                        onChange={(e) =>
                          setProductForm({ ...productForm, image: e.target.value })
                        }
                        className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                      />
                      <label className="bg-black text-white text-[12px] font-semibold px-3 py-2 rounded-[4px] flex items-center gap-1 cursor-pointer shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="sr-only"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const url = await uploadFileToServer(f);
                            if (url) setProductForm({ ...productForm, image: url });
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prod-fabric" className="block text-[12px] font-semibold mb-1">
                      Fabric
                    </label>
                    <input
                      id="prod-fabric"
                      type="text"
                      value={productForm.fabric}
                      onChange={(e) =>
                        setProductForm({ ...productForm, fabric: e.target.value })
                      }
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>

                  <div>
                    <span className="block text-[12px] font-semibold mb-1">Sections</span>
                    <div className="flex gap-2">
                      {(['eid', 'best-selling'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => toggleProductCategory(cat)}
                          className={`px-3 py-1.5 rounded-[4px] text-[12px] font-semibold border cursor-pointer ${
                            productForm.categories.includes(cat)
                              ? 'bg-black text-white border-black'
                              : 'bg-white text-gray-700 border-gray-300'
                          }`}
                        >
                          {cat === 'eid' ? 'Eid Collection' : 'Best Selling'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block text-[12px] font-semibold mb-1">Available Sizes</span>
                    <div className="flex gap-1.5">
                      {(['M', 'L', 'XL', 'XXL'] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => toggleProductSize(s)}
                          className={`px-2.5 py-1.5 rounded-[4px] text-[12px] font-semibold border cursor-pointer ${
                            productForm.sizes.includes(s)
                              ? 'bg-[#e85d04] text-white border-[#e85d04]'
                              : 'bg-white text-gray-700 border-gray-300'
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prod-color" className="block text-[12px] font-semibold mb-1">
                      Color
                    </label>
                    <input
                      id="prod-color"
                      type="text"
                      value={productForm.color}
                      onChange={(e) =>
                        setProductForm({ ...productForm, color: e.target.value })
                      }
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label htmlFor="prod-desc" className="block text-[12px] font-semibold mb-1">
                      Description
                    </label>
                    <textarea
                      id="prod-desc"
                      rows={2}
                      value={productForm.description}
                      onChange={(e) =>
                        setProductForm({ ...productForm, description: e.target.value })
                      }
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#e85d04] hover:bg-[#d15203] text-white text-[12.5px] font-bold px-5 py-2.5 rounded-[4px] uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingProductId ? 'Update Product' : 'Add Product'}</span>
                </button>
              </form>

              {/* Product Inventory List */}
              <div className="bg-white border border-[#e2e2e2] rounded-[4px] p-5">
                <h3 className="text-[15px] font-bold mb-3">
                  Catalog Products ({products.length})
                </h3>
                <div className="divide-y divide-gray-200">
                  {products.map((p) => (
                    <div
                      key={p.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.image}
                          alt={p.title}
                          className="w-12 h-14 object-cover rounded border border-gray-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-[13px] font-bold text-gray-900 truncate">
                            {p.title}
                          </p>
                          <p className="text-[12px] text-gray-500">
                            Code {p.code} · {formatTaka(p.price)} (was{' '}
                            {formatTaka(p.originalPrice)}) · {p.categories.join(', ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProductId(p.id);
                            setProductForm({
                              code: p.code,
                              title: p.title,
                              originalPrice: p.originalPrice,
                              price: p.price,
                              image: p.image,
                              badge: p.badge,
                              categories: p.categories,
                              rating: p.rating,
                              fabric: p.fabric,
                              color: p.color,
                              description: p.description,
                              sizes: p.sizes,
                            });
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-3 py-1.5 rounded-[4px] bg-black text-white text-[11.5px] font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${p.title}`}
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-1.5 rounded-[4px] border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ORDERS */}
          {activeTab === 'orders' && (
            <div className="bg-white border border-[#e2e2e2] rounded-[4px] p-6 space-y-4">
              <h2 className="text-[17px] font-bold border-b border-gray-200 pb-3">
                Customer Orders ({orders.length})
              </h2>
              {orders.length === 0 ? (
                <p className="text-[13px] text-gray-500 py-8 text-center">
                  No orders yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-gray-200 rounded-[4px] p-4 bg-[#f9fafb] flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1 text-[13px]">
                        <div className="font-bold text-gray-900">
                          {order.id} ·{' '}
                          <span className="text-[#e85d04]">{formatTaka(order.total)}</span>
                        </div>
                        <div className="text-gray-700">
                          {order.customerName} ({order.phone}) — {order.address}
                        </div>
                        <div className="text-[12px] text-gray-500">
                          {order.items
                            .map((i) => `${i.product.title} (${i.size} x${i.quantity})`)
                            .join(', ')}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`order-status-${order.id}`}
                          className="text-[12px] font-semibold text-gray-600"
                        >
                          Status:
                        </label>
                        <select
                          id={`order-status-${order.id}`}
                          value={order.status}
                          onChange={(e) =>
                            handleUpdateOrderStatus(
                              order.id,
                              e.target.value as OrderStatus,
                            )
                          }
                          className="border border-gray-300 bg-white rounded-[4px] px-2.5 py-1.5 text-[12.5px] font-semibold"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Packed">Packed</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: FOOTER, LINKS & STORE LOCATIONS */}
          {activeTab === 'footer' && (
            <form
              onSubmit={handleSaveConfig}
              className="bg-white border border-[#e2e2e2] rounded-[4px] p-6 space-y-5"
            >
              <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                <div>
                  <h2 className="text-[17px] font-bold">Footer, Policies &amp; Store Outlets</h2>
                  <p className="text-[12.5px] text-gray-500">
                    Update footer tagline, copyright, social links, policy text, and store locations.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-[#e85d04] hover:bg-[#d15203] text-white text-[12px] font-bold px-4 py-2 rounded-[4px] flex items-center gap-1.5 uppercase cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="ft-tagline" className="block text-[12px] font-semibold mb-1">
                    Footer Brand Tagline
                  </label>
                  <textarea
                    id="ft-tagline"
                    rows={2}
                    value={draft.footerTagline}
                    onChange={(e) => setDraft({ ...draft, footerTagline: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ft-copy" className="block text-[12px] font-semibold mb-1">
                    Copyright Text
                  </label>
                  <input
                    id="ft-copy"
                    type="text"
                    value={draft.copyrightText}
                    onChange={(e) => setDraft({ ...draft, copyrightText: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ft-credit" className="block text-[12px] font-semibold mb-1">
                    Design Credit Text
                  </label>
                  <input
                    id="ft-credit"
                    type="text"
                    value={draft.designCreditText}
                    onChange={(e) => setDraft({ ...draft, designCreditText: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ft-fb" className="block text-[12px] font-semibold mb-1">
                    Facebook URL
                  </label>
                  <input
                    id="ft-fb"
                    type="url"
                    value={draft.facebookUrl}
                    onChange={(e) => setDraft({ ...draft, facebookUrl: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ft-ig" className="block text-[12px] font-semibold mb-1">
                    Instagram URL
                  </label>
                  <input
                    id="ft-ig"
                    type="url"
                    value={draft.instagramUrl}
                    onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ft-wa" className="block text-[12px] font-semibold mb-1">
                    WhatsApp URL
                  </label>
                  <input
                    id="ft-wa"
                    type="url"
                    value={draft.whatsappUrl}
                    onChange={(e) => setDraft({ ...draft, whatsappUrl: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label htmlFor="ft-yt" className="block text-[12px] font-semibold mb-1">
                    YouTube URL
                  </label>
                  <input
                    id="ft-yt"
                    type="url"
                    value={draft.youtubeUrl}
                    onChange={(e) => setDraft({ ...draft, youtubeUrl: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ft-about" className="block text-[12px] font-semibold mb-1">
                    About Us Content
                  </label>
                  <textarea
                    id="ft-about"
                    rows={2}
                    value={draft.aboutText}
                    onChange={(e) => setDraft({ ...draft, aboutText: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="ft-contact" className="block text-[12px] font-semibold mb-1">
                    Contact Us Details
                  </label>
                  <textarea
                    id="ft-contact"
                    rows={2}
                    value={draft.contactText}
                    onChange={(e) => setDraft({ ...draft, contactText: e.target.value })}
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                  />
                </div>
              </div>
            </form>
          )}

          {/* TAB 6: ADMIN SECURITY */}
          {activeTab === 'security' && (
            <div className="bg-white border border-[#e2e2e2] rounded-[4px] p-6 space-y-4">
              <h2 className="text-[17px] font-bold border-b border-gray-200 pb-3">
                Admin Login Credentials
              </h2>
              {adminControlledByEnv ? (
                <p className="text-[13px] text-gray-600">
                  Admin username and password are set via server environment secrets (
                  <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code>). Update them in
                  your project Secrets settings.
                </p>
              ) : (
                <form onSubmit={handleUpdateAdminCredentials} className="max-w-md space-y-3">
                  <div>
                    <label htmlFor="sec-admin-u" className="block text-[12px] font-semibold mb-1">
                      Admin Username
                    </label>
                    <input
                      id="sec-admin-u"
                      type="text"
                      required
                      value={newAdminUsername}
                      onChange={(e) => setNewAdminUsername(e.target.value)}
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="sec-admin-p" className="block text-[12px] font-semibold mb-1">
                      New Admin Password (min. 6 characters)
                    </label>
                    <input
                      id="sec-admin-p"
                      type="password"
                      required
                      minLength={6}
                      value={newAdminPassword}
                      onChange={(e) => setNewAdminPassword(e.target.value)}
                      className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="bg-[#000000] hover:bg-[#1f2937] text-white text-[12px] font-bold px-5 py-2.5 rounded-[4px] uppercase cursor-pointer"
                  >
                    Update Admin Credentials
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
