import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type {
  CartItem,
  CustomerProfile,
  DeliveryZone,
  Order,
  PanjabiSize,
  PaymentMethod,
} from '../types/store';
import {
  calculateCartTotals,
  DELIVERY_FEE_DHAKA,
  DELIVERY_FEE_OUTSIDE,
  formatTaka,
  validateCheckoutInput,
} from '../utils/storeLogic';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  profile: CustomerProfile;
  onClose: () => void;
  onUpdateQty: (productId: string, size: PanjabiSize, qty: number) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    phone: string;
    address: string;
    deliveryZone: DeliveryZone;
    paymentMethod: PaymentMethod;
  }) => Promise<Order>;
  onTrackOrder: (orderId: string) => void;
}

export function CartDrawer({
  open,
  cart,
  profile,
  onClose,
  onUpdateQty,
  onPlaceOrder,
  onTrackOrder,
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [address, setAddress] = useState(profile.address);
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>(profile.deliveryZone);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  if (!open) return null;

  const totals = calculateCartTotals(cart, deliveryZone);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCheckoutInput({ customerName, phone, address });
    if (!validation.valid) {
      setError(validation.error ?? 'Please complete all delivery fields.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const created = await onPlaceOrder({
        customerName,
        phone,
        address,
        deliveryZone,
        paymentMethod,
      });
      setPlacedOrder(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
      className="fixed inset-0 z-50 bg-black/55 flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="bg-[#000000] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#e85d04]" />
            <h2 className="text-[15px] font-bold">
              Shopping Cart ({totals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlacedOrder(null);
              onClose();
            }}
            aria-label="Close shopping cart"
            className="p-1 text-gray-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {placedOrder ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
              <h3 className="text-[18px] font-bold text-gray-900">
                Order Confirmed!
              </h3>
              <p className="text-[13px] text-gray-600">
                Thank you, <span className="font-semibold">{placedOrder.customerName}</span>. Your PanjabiBari order has been received.
              </p>
              <div className="bg-[#f2f4f8] border border-gray-200 rounded-[4px] p-4 text-left text-[13px] space-y-1.5">
                <div>
                  <span className="font-semibold">Order ID:</span>{' '}
                  <span className="font-bold text-[#e85d04]" data-testid="confirmed-order-id">
                    {placedOrder.id}
                  </span>
                </div>
                <div>
                  <span className="font-semibold">Total Payable:</span>{' '}
                  {formatTaka(placedOrder.total)}
                </div>
                <div>
                  <span className="font-semibold">Payment:</span>{' '}
                  {placedOrder.paymentMethod === 'cod'
                    ? 'Cash on Delivery'
                    : placedOrder.paymentMethod.toUpperCase()}
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const id = placedOrder.id;
                    setPlacedOrder(null);
                    onClose();
                    onTrackOrder(id);
                  }}
                  className="flex-1 py-2.5 rounded-[4px] bg-[#e85d04] hover:bg-[#d15203] text-white text-[12px] font-bold uppercase cursor-pointer"
                >
                  Track Order
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlacedOrder(null);
                    onClose();
                  }}
                  className="flex-1 py-2.5 rounded-[4px] bg-[#000000] hover:bg-[#1f2937] text-white text-[12px] font-bold uppercase cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <ShoppingBag className="w-10 h-10 mx-auto mb-3 text-gray-300" />
              <p className="text-[14px] font-medium text-gray-700 mb-1">
                Your shopping cart is empty
              </p>
              <p className="text-[12.5px] mb-5">
                Add any Eid or Best Selling Panjabi to place an order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="bg-[#000000] text-white text-[12px] font-semibold px-6 py-2.5 rounded-[4px] uppercase cursor-pointer"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Cart Items */}
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={`${item.product.id}-${item.size}`}
                    className="flex gap-3 bg-[#f9fafb] border border-gray-200 rounded-[4px] p-2.5"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.title}
                      className="w-16 h-20 object-cover rounded-[3px] bg-white border border-gray-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[12.5px] font-semibold text-gray-900 truncate">
                        {item.product.title}
                      </p>
                      <p className="text-[11.5px] text-gray-500 mb-1.5">
                        Size: <span className="font-semibold text-gray-800">{item.size}</span> ·{' '}
                        {formatTaka(item.product.price)}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center border border-gray-300 bg-white rounded-[3px]">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.product.title}`}
                            onClick={() =>
                              onUpdateQty(item.product.id, item.size, item.quantity - 1)
                            }
                            className="p-1 text-gray-700 hover:bg-gray-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-[12px] font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.product.title}`}
                            onClick={() =>
                              onUpdateQty(item.product.id, item.size, item.quantity + 1)
                            }
                            className="p-1 text-gray-700 hover:bg-gray-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          aria-label={`Remove ${item.product.title}`}
                          onClick={() => onUpdateQty(item.product.id, item.size, 0)}
                          className="text-gray-400 hover:text-red-600 p-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Summary */}
              <div className="bg-[#f2f4f8] rounded-[4px] border border-gray-200 p-3.5 text-[13px] space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold">{formatTaka(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">
                    Delivery ({deliveryZone === 'dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})
                  </span>
                  <span className="font-semibold">{formatTaka(totals.deliveryFee)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-gray-300 text-[14.5px] font-bold">
                  <span>Total</span>
                  <span className="text-[#e85d04]">{formatTaka(totals.total)}</span>
                </div>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                <h3 className="text-[14px] font-bold text-gray-900">
                  Cash on Delivery / Express Checkout
                </h3>

                {error && (
                  <div
                    role="alert"
                    className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-[4px] px-3 py-2"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-[12px] font-medium text-gray-700 mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Tanvir Ahmed"
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-phone"
                    className="block text-[12px] font-medium text-gray-700 mb-1"
                  >
                    Mobile Number
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-[12px] font-medium text-gray-700 mb-1"
                  >
                    Full Delivery Address
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House, Road, Area, District"
                    className="w-full border border-gray-300 rounded-[4px] px-3 py-2 text-[13px] focus:outline-none focus:border-black"
                  />
                </div>

                <div>
                  <span className="block text-[12px] font-medium text-gray-700 mb-1">
                    Delivery Area
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-[12px]">
                    <button
                      type="button"
                      onClick={() => setDeliveryZone('dhaka')}
                      className={`py-2 px-2.5 rounded-[4px] border font-medium cursor-pointer ${
                        deliveryZone === 'dhaka'
                          ? 'bg-black text-white border-black'
                          : 'bg-white text-gray-700 border-gray-300'
                      }`}
                    >
                      Inside Dhaka ({formatTaka(DELIVERY_FEE_DHAKA)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryZone('outside')}
                      className={`py-2 px-2.5 rounded-[4px] border font-medium cursor-pointer ${
                        deliveryZone === 'outside'
                          ? 'bg-black text-white border-black'
                          : 'bg-white text-gray-700 border-gray-300'
                      }`}
                    >
                      Outside Dhaka ({formatTaka(DELIVERY_FEE_OUTSIDE)})
                    </button>
                  </div>
                </div>

                <div>
                  <span className="block text-[12px] font-medium text-gray-700 mb-1">
                    Payment Method
                  </span>
                  <div className="grid grid-cols-3 gap-2 text-[12px]">
                    {(
                      [
                        { id: 'cod', label: 'Cash on Delivery' },
                        { id: 'bkash', label: 'bKash' },
                        { id: 'nagad', label: 'Nagad' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`py-2 px-2 rounded-[4px] border font-medium cursor-pointer ${
                          paymentMethod === m.id
                            ? 'bg-[#e85d04] text-white border-[#e85d04]'
                            : 'bg-white text-gray-700 border-gray-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-[4px] bg-[#e85d04] hover:bg-[#d15203] disabled:opacity-60 text-white text-[13px] font-bold uppercase tracking-wide cursor-pointer transition-colors"
                >
                  {submitting
                    ? 'Confirming Order...'
                    : `Confirm Order (${formatTaka(totals.total)})`}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
