import { Clock, MapPin, PackageCheck, Phone, Search, Truck, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AuthUser,
  CustomerProfile,
  InfoModalTopic,
  Order,
  SiteConfig,
} from '../types/store';
import { findOrderById, formatTaka } from '../utils/storeLogic';

interface TrackOrderModalProps {
  open: boolean;
  orders: Order[];
  token: string | null;
  initialOrderId?: string;
  onClose: () => void;
}

export function TrackOrderModal({
  open,
  orders,
  token,
  initialOrderId = '',
  onClose,
}: TrackOrderModalProps) {
  const [queryId, setQueryId] = useState(
    initialOrderId || orders[0]?.id || 'PB-2026-1042',
  );
  const [searchedId, setSearchedId] = useState(
    initialOrderId || orders[0]?.id || 'PB-2026-1042',
  );
  const [serverOrder, setServerOrder] = useState<Order | null>(null);
  const [notFound, setNotFound] = useState(false);

  const performLookup = async (targetId: string) => {
    const clean = targetId.trim();
    if (!clean) return;
    setSearchedId(clean);
    setNotFound(false);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`, {
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setServerOrder(data.order);
        return;
      }
      setServerOrder(null);
      setNotFound(true);
    } catch {
      const localMatch = findOrderById(orders, clean);
      setServerOrder(localMatch ?? null);
      setNotFound(!localMatch);
    }
  };

  useEffect(() => {
    if (open) {
      const target = initialOrderId || orders[0]?.id || 'PB-2026-1042';
      setQueryId(target);
      performLookup(target);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialOrderId]);

  if (!open) return null;

  const matchedOrder = serverOrder ?? findOrderById(orders, searchedId);
  const steps = ['Confirmed', 'Packed', 'Shipped', 'Delivered'] as const;
  const activeStepIdx = matchedOrder
    ? steps.indexOf(matchedOrder.status)
    : -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-order-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[6px] max-w-lg w-full p-6 shadow-2xl border border-[#e2e2e2] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close track order"
          className="absolute top-3.5 right-3.5 p-1.5 text-gray-500 hover:text-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 id="track-order-title" className="text-[18px] font-bold text-gray-900 mb-1">
          Track Your Order
        </h2>
        <p className="text-[12.5px] text-gray-500 mb-4">
          Enter your order ID (e.g. {orders[0]?.id ?? 'PB-2026-1042'})
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(queryId);
          }}
          className="flex gap-2 mb-5"
        >
          <input
            type="text"
            aria-label="Order ID"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value)}
            placeholder="PB-2026-XXXX"
            className="flex-1 border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
          />
          <button
            type="submit"
            className="bg-[#e85d04] hover:bg-[#d15203] text-white text-[12px] font-bold px-4 py-2 rounded-[4px] uppercase flex items-center gap-1.5 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Track</span>
          </button>
        </form>

        {matchedOrder && !notFound ? (
          <div className="bg-[#f8f9fb] border border-gray-200 rounded-[4px] p-4 space-y-4">
            <div className="flex items-center justify-between text-[13px]">
              <div>
                <span className="font-bold text-gray-900">{matchedOrder.id}</span>
                <p className="text-[12px] text-gray-500">
                  {matchedOrder.customerName} · {matchedOrder.phone}
                </p>
              </div>
              <span className="bg-[#000000] text-white text-[11px] font-bold px-2.5 py-1 rounded-[4px]">
                {matchedOrder.status}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1">
              {steps.map((step, idx) => {
                const done = idx <= activeStepIdx;
                return (
                  <div key={step} className="text-center">
                    <div
                      className={`h-1.5 rounded-full mb-1.5 ${
                        done ? 'bg-[#e85d04]' : 'bg-gray-200'
                      }`}
                    />
                    <span
                      className={`text-[11px] font-semibold ${
                        done ? 'text-gray-900' : 'text-gray-400'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="text-[12.5px] text-gray-700 border-t border-gray-200 pt-3 space-y-1">
              <div className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-[#e85d04]" />
                <span>{matchedOrder.address}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5 text-[#e85d04]" />
                <span>
                  {matchedOrder.items.reduce((s, i) => s + i.quantity, 0)} item(s) · Total{' '}
                  <strong>{formatTaka(matchedOrder.total)}</strong>
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-[4px] p-4 text-[13px] text-amber-800">
            No order found with ID &ldquo;{searchedId}&rdquo;. Check your confirmation or try{' '}
            <button
              type="button"
              onClick={() => {
                const fallback = orders[0]?.id ?? 'PB-2026-1042';
                setQueryId(fallback);
                performLookup(fallback);
              }}
              className="underline font-semibold cursor-pointer"
            >
              {orders[0]?.id ?? 'PB-2026-1042'}
            </button>
            .
          </div>
        )}
      </div>
    </div>
  );
}

interface MyAccountModalProps {
  open: boolean;
  authUser: AuthUser | null;
  profile: CustomerProfile;
  orders: Order[];
  onSaveProfile: (profile: CustomerProfile) => void;
  onTrackOrder: (orderId: string) => void;
  onOpenLogin: () => void;
  onOpenAdminPanel: () => void;
  onClose: () => void;
}

export function MyAccountModal({
  open,
  authUser,
  profile,
  orders,
  onSaveProfile,
  onTrackOrder,
  onOpenLogin,
  onOpenAdminPanel,
  onClose,
}: MyAccountModalProps) {
  const [form, setForm] = useState<CustomerProfile>(profile);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[6px] max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl border border-[#e2e2e2] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close my account"
          className="absolute top-3.5 right-3.5 p-1.5 text-gray-500 hover:text-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center justify-between gap-2 mb-5 pr-8">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#e85d04]" />
            <h2 id="account-modal-title" className="text-[18px] font-bold text-gray-900">
              My Account
            </h2>
          </div>

          {!authUser ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              className="bg-[#e85d04] hover:bg-[#d15203] text-white text-[12px] font-bold px-3.5 py-1.5 rounded-[4px] uppercase cursor-pointer"
            >
              Login / Sign Up
            </button>
          ) : authUser.role === 'admin' ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdminPanel();
              }}
              className="bg-[#000000] text-white text-[12px] font-bold px-3.5 py-1.5 rounded-[4px] uppercase cursor-pointer"
            >
              Open Admin Panel
            </button>
          ) : (
            <span className="text-[12px] font-semibold bg-gray-100 px-3 py-1 rounded-[4px] text-gray-700">
              {authUser.username}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Profile Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveProfile(form);
              setSavedMsg(true);
              setTimeout(() => setSavedMsg(false), 1800);
            }}
            className="space-y-3"
          >
            <h3 className="text-[14px] font-bold text-gray-800">
              Saved Delivery Details
            </h3>
            <div>
              <label htmlFor="acc-name" className="block text-[12px] text-gray-600 mb-1">
                Name
              </label>
              <input
                id="acc-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-gray-300 rounded-[4px] px-3 py-1.5 text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="acc-phone" className="block text-[12px] text-gray-600 mb-1">
                Phone
              </label>
              <input
                id="acc-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border border-gray-300 rounded-[4px] px-3 py-1.5 text-[13px]"
              />
            </div>
            <div>
              <label htmlFor="acc-address" className="block text-[12px] text-gray-600 mb-1">
                Address
              </label>
              <textarea
                id="acc-address"
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full border border-gray-300 rounded-[4px] px-3 py-1.5 text-[13px]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2 rounded-[4px] bg-[#000000] hover:bg-[#1f2937] text-white text-[12px] font-bold uppercase cursor-pointer"
            >
              {savedMsg ? 'Details Saved' : 'Save Details'}
            </button>
          </form>

          {/* Order History */}
          <div>
            <h3 className="text-[14px] font-bold text-gray-800 mb-3">
              Order History ({orders.length})
            </h3>
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {orders.length === 0 ? (
                <p className="text-[12.5px] text-gray-500">No orders placed yet.</p>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-[#f8f9fb] border border-gray-200 rounded-[4px] p-3 text-[12.5px] space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-900">{order.id}</span>
                      <span className="text-[#e85d04] font-semibold">{order.status}</span>
                    </div>
                    <p className="text-gray-600">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) ·{' '}
                      {formatTaka(order.total)}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onTrackOrder(order.id);
                      }}
                      className="text-[11.5px] font-semibold underline text-black hover:text-[#e85d04] cursor-pointer"
                    >
                      View Tracking
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StoreLocationModal({
  open,
  siteConfig,
  onClose,
}: {
  open: boolean;
  siteConfig: SiteConfig;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="store-loc-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[6px] max-w-md w-full p-6 shadow-2xl border border-[#e2e2e2] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close store locations"
          className="absolute top-3.5 right-3.5 p-1.5 text-gray-500 hover:text-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-5 h-5 text-[#e85d04]" />
          <h2 id="store-loc-title" className="text-[18px] font-bold text-gray-900">
            {siteConfig.logoPrimary}
            {siteConfig.logoAccent} Showrooms
          </h2>
        </div>

        <div className="space-y-3 text-[13px]">
          {siteConfig.storeLocations.map((loc) => (
            <div
              key={loc.name}
              className="bg-[#f8f9fb] border border-gray-200 rounded-[4px] p-3.5 space-y-1"
            >
              <p className="font-bold text-gray-900">{loc.name}</p>
              <p className="text-gray-600">{loc.address}</p>
              <p className="text-gray-600 flex items-center gap-1.5 pt-1">
                <Clock className="w-3.5 h-3.5 text-[#e85d04]" /> {loc.hours}
              </p>
              {loc.phone && (
                <p className="text-gray-600 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#e85d04]" /> {loc.phone}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function InfoModal({
  topic,
  siteConfig,
  onClose,
}: {
  topic: InfoModalTopic;
  siteConfig: SiteConfig;
  onClose: () => void;
}) {
  if (!topic) return null;

  const content: Record<
    Exclude<InfoModalTopic, null>,
    { title: string; body: string }
  > = {
    about: {
      title: `About ${siteConfig.logoPrimary}${siteConfig.logoAccent}`,
      body: siteConfig.aboutText,
    },
    privacy: {
      title: 'Privacy Policy',
      body: siteConfig.privacyText,
    },
    refund: {
      title: 'Refund & Exchange Policy',
      body: siteConfig.refundText,
    },
    contact: {
      title: `Contact ${siteConfig.logoPrimary}${siteConfig.logoAccent}`,
      body: siteConfig.contactText,
    },
  };

  const info = content[topic];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-modal-title"
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-[6px] max-w-md w-full p-6 shadow-2xl border border-[#e2e2e2] relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close information dialog"
          className="absolute top-3.5 right-3.5 p-1.5 text-gray-500 hover:text-black cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 id="info-modal-title" className="text-[18px] font-bold text-gray-900 mb-3">
          {info.title}
        </h2>
        <p className="text-[13px] text-gray-600 leading-relaxed whitespace-pre-line">
          {info.body}
        </p>
      </div>
    </div>
  );
}
