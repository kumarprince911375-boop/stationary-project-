import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Coupon, Order, PaymentMethod } from '../types.ts';
import { StationeryVisual } from './StationeryVisual.tsx';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface CheckoutViewProps {
  onBackToShop: () => void;
  onViewOrders: () => void;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  onBackToShop,
  onViewOrders,
}) => {
  const {
    user,
    userProfile,
    cart,
    coupons,
    signInWithGoogle,
    updateUserProfile,
    placeOrder,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [saveProfile, setSaveProfile] = useState(true);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Sandbox Razorpay Checkout modal state (used when Razorpay live keys are not yet configured)
  const [sandboxModal, setSandboxModal] = useState<{
    orderId: string;
    amountPaise: number;
  } | null>(null);
  const [sandboxChannel, setSandboxChannel] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [sandboxUpiId, setSandboxUpiId] = useState('customer@okaxis');

  useEffect(() => {
    if (userProfile) {
      setCustomerName((prev) => prev || userProfile.displayName || '');
      setCustomerEmail((prev) => prev || userProfile.email || '');
      setCustomerPhone((prev) => prev || userProfile.phone || '');
      setShippingAddress((prev) => prev || userProfile.defaultAddress || '');
      setCity((prev) => prev || userProfile.city || '');
      setPostalCode((prev) => prev || userProfile.postalCode || '');
    } else if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user, userProfile]);

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const shippingFee = subtotal >= 499 || subtotal === 0 ? 0 : 49;

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.discountType === 'percent') {
      const raw = Math.round((subtotal * appliedCoupon.discountValue) / 100);
      return Math.min(raw, appliedCoupon.maxDiscount || raw);
    }
    return Math.min(appliedCoupon.discountValue, subtotal);
  }, [appliedCoupon, subtotal]);

  const totalAmount = Math.max(1, subtotal - discountAmount + shippingFee);

  const handleApplyCoupon = (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    setCouponError('');
    if (!code) {
      setCouponError('Enter a coupon code.');
      return;
    }
    const found = coupons.find((c) => c.code === code && c.isActive);
    if (!found) {
      setCouponError('Invalid or expired coupon code.');
      setAppliedCoupon(null);
      return;
    }
    if (subtotal < found.minOrderAmount) {
      setCouponError(`Minimum cart value of ₹${found.minOrderAmount} required for ${found.code}.`);
      return;
    }
    setAppliedCoupon(found);
    setCouponInput(found.code);
    showToast(`Coupon ${found.code} applied.`, 'success');
  };

  const validateShippingForm = (): boolean => {
    setFormError('');
    if (customerName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return false;
    }
    if (!/^[0-9+\-\s]{8,15}$/.test(customerPhone.trim())) {
      setFormError('Please enter a valid 10-digit phone number.');
      return false;
    }
    if (shippingAddress.trim().length < 6) {
      setFormError('Please enter a complete street / apartment shipping address.');
      return false;
    }
    if (city.trim().length < 2) {
      setFormError('Please enter your city.');
      return false;
    }
    if (!/^[a-zA-Z0-9\-\s]{4,10}$/.test(postalCode.trim())) {
      setFormError('Please enter a valid postal / PIN code.');
      return false;
    }
    return true;
  };

  const finalizeOrder = async (paymentStatus: 'pending' | 'paid', paymentId: string) => {
    if (saveProfile && user) {
      await updateUserProfile({
        displayName: customerName.trim(),
        phone: customerPhone.trim(),
        defaultAddress: shippingAddress.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
      }).catch(() => {});
    }
    const created = await placeOrder({
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      postalCode,
      couponCode: appliedCoupon?.code || '',
      discountAmount,
      shippingFee,
      paymentMethod,
      paymentStatus,
      paymentId,
    });
    setConfirmedOrder(created);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (!validateShippingForm()) return;

    setSubmitting(true);
    try {
      if (paymentMethod === 'cod') {
        await finalizeOrder('pending', 'COD');
        return;
      }

      // Razorpay Flow
      const idToken = await user.getIdToken();
      const orderRes = await fetch('/api/payments/razorpay/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          amount: totalAmount,
          receipt: `pc_${Date.now()}`,
        }),
      });
      const orderData = (await orderRes.json()) as {
        mode?: 'live' | 'sandbox';
        keyId?: string | null;
        orderId?: string;
        amount?: number;
        currency?: string;
        error?: string;
      };

      if (!orderRes.ok || !orderData.orderId) {
        throw new Error(orderData.error || 'Unable to start Razorpay checkout.');
      }

      if (orderData.mode === 'live' && orderData.keyId && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency || 'INR',
          name: 'PaperCraft Supply',
          description: 'Stationery Purchase',
          order_id: orderData.orderId,
          prefill: {
            name: customerName,
            email: customerEmail,
            contact: customerPhone,
          },
          theme: { color: '#1E40AF' },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              const verifyRes = await fetch('/api/payments/razorpay/verify', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${idToken}`,
                },
                body: JSON.stringify({ ...response, mode: 'live' }),
              });
              const verifyData = (await verifyRes.json()) as { verified?: boolean; paymentId?: string; error?: string };
              if (!verifyRes.ok || !verifyData.verified) {
                throw new Error(verifyData.error || 'Payment signature verification failed.');
              }
              await finalizeOrder('paid', verifyData.paymentId || response.razorpay_payment_id);
            } catch (err) {
              setFormError(err instanceof Error ? err.message : 'Payment verification failed.');
            } finally {
              setSubmitting(false);
            }
          },
          modal: {
            ondismiss: () => {
              setSubmitting(false);
              showToast('Payment window closed.', 'info');
            },
          },
        });
        rzp.open();
        return;
      }

      // Preview Sandbox Checkout Modal (when RAZORPAY_KEY_ID is not configured yet)
      setSandboxModal({
        orderId: orderData.orderId,
        amountPaise: orderData.amount || totalAmount * 100,
      });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      if (paymentMethod === 'cod') {
        setSubmitting(false);
      }
    }
  };

  const handleSandboxConfirm = async () => {
    if (!user || !sandboxModal) return;
    setSubmitting(true);
    try {
      const idToken = await user.getIdToken();
      const verifyRes = await fetch('/api/payments/razorpay/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          razorpay_order_id: sandboxModal.orderId,
          mode: 'sandbox',
        }),
      });
      const verifyData = (await verifyRes.json()) as { verified?: boolean; paymentId?: string; error?: string };
      if (!verifyRes.ok || !verifyData.verified) {
        throw new Error(verifyData.error || 'Payment verification failed.');
      }
      setSandboxModal(null);
      await finalizeOrder('paid', verifyData.paymentId || `pay_${Date.now()}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Payment confirmation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="font-mono-num text-xs font-semibold text-[#059669]">
                {confirmedOrder.orderNumber} Confirmed
              </p>
              <h1 className="font-display text-2xl font-bold text-[#14171F] mt-1">
                Thank you for your order, {confirmedOrder.customerName.split(' ')[0]}
              </h1>
              <p className="text-sm text-[#525866] mt-1">
                {confirmedOrder.paymentMethod === 'cod'
                  ? `Cash on Delivery selected. Please keep ₹${confirmedOrder.totalAmount.toLocaleString('en-IN')} ready upon delivery.`
                  : `Online payment confirmed (${confirmedOrder.paymentId}).`}
              </p>
            </div>
          </div>

          <div className="bg-[#F8F8FA] border border-[#E6E8EE] rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#64748B]">Deliver to</span>
              <span className="text-[#14171F] font-medium text-right">
                {confirmedOrder.shippingAddress}, {confirmedOrder.city} — {confirmedOrder.postalCode}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Total Amount</span>
              <span className="font-mono-num font-bold text-[#14171F]">
                ₹{confirmedOrder.totalAmount.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#64748B]">Status</span>
              <span className="font-medium text-[#1E40AF]">{confirmedOrder.orderStatus}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onViewOrders}
              className="h-11 px-5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors cursor-pointer"
            >
              Track Order History
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="h-11 px-5 text-sm font-semibold text-[#14171F] bg-[#F4F5F8] hover:bg-[#E8EBF2] rounded-lg transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#14171F]">Your cart is empty</h1>
        <p className="text-sm text-[#525866]">
          Add stationery items to your cart before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={onBackToShop}
          className="h-11 px-6 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
        >
          Browse Stationery
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={onBackToShop}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525866] hover:text-[#14171F] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Store</span>
      </button>

      <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14171F]">
        Checkout
      </h1>

      {!user && (
        <div className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#1E3A8A]">
              Sign in to place your order and track delivery
            </h2>
            <p className="text-xs text-[#3730A3] mt-0.5">
              Your cart items are preserved. Sign in with Google to verify your order.
            </p>
          </div>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="h-10 px-5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In with Google
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Shipping & Payment Form */}
        <form onSubmit={handleCheckoutSubmit} className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-[#E6E8EE] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#14171F]">
              1. Delivery Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  PIN / Postal Code *
                </label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="560001"
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Street Address, Flat / Building *
              </label>
              <input
                type="text"
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="14 MG Road, Indiranagar"
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                City / State *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Bengaluru, Karnataka"
                className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF] focus:bg-white"
              />
            </div>

            {user && (
              <label className="flex items-center gap-2 text-xs text-[#525866] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={saveProfile}
                  onChange={(e) => setSaveProfile(e.target.checked)}
                  className="rounded border-[#CBD5E1] text-[#1E40AF]"
                />
                <span>Save these shipping details to my profile</span>
              </label>
            )}
          </div>

          {/* Payment Method */}
          <div className="bg-white border border-[#E6E8EE] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#14171F]">
              2. Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  paymentMethod === 'razorpay'
                    ? 'border-[#1E40AF] bg-[#EEF2FF]/50'
                    : 'border-[#E6E8EE] hover:border-[#CBD2DF]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <CreditCard className="w-5 h-5 text-[#1E40AF]" />
                  <span className="text-xs font-semibold text-[#1E40AF]">Instant</span>
                </div>
                <p className="text-sm font-semibold text-[#14171F] mt-2">
                  Razorpay Online
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  UPI, Credit/Debit Cards, Netbanking
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  paymentMethod === 'cod'
                    ? 'border-[#1E40AF] bg-[#EEF2FF]/50'
                    : 'border-[#E6E8EE] hover:border-[#CBD2DF]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Wallet className="w-5 h-5 text-[#059669]" />
                  <span className="text-xs font-semibold text-[#059669]">Pay at Door</span>
                </div>
                <p className="text-sm font-semibold text-[#14171F] mt-2">
                  Cash on Delivery (COD)
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Pay via cash or UPI upon delivery
                </p>
              </button>
            </div>

            {formError && (
              <p className="text-sm text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 px-6 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] disabled:bg-[#94A3B8] rounded-lg transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Processing...'
                  : paymentMethod === 'razorpay'
                  ? `Pay ₹${totalAmount.toLocaleString('en-IN')} with Razorpay`
                  : `Place COD Order · ₹${totalAmount.toLocaleString('en-IN')}`}
              </span>
            </button>
          </div>
        </form>

        {/* Right: Order Summary & Coupons */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E6E8EE] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#14171F]">
              Order Summary ({cart.reduce((s, i) => s + i.quantity, 0)} items)
            </h2>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.productId} className="flex items-center gap-3">
                  <div className="w-14 h-12 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E6E8EE] shrink-0">
                    <StationeryVisual
                      imageUrl={item.imageUrl}
                      visualKey={item.visualKey}
                      alt={item.name}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#14171F] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#64748B] font-mono-num">
                      Qty {item.quantity} × ₹{item.price.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="font-mono-num text-sm font-semibold text-[#14171F]">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Box */}
            <div className="pt-3 border-t border-[#ECEEF3] space-y-2.5">
              <label className="text-xs font-medium text-[#374151] flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#1E40AF]" />
                <span>Have a discount coupon?</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. STUDENT10)"
                  className="flex-1 h-10 px-3 text-sm font-mono-num uppercase bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF]"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCoupon()}
                  className="h-10 px-4 text-xs font-semibold text-[#14171F] bg-[#F4F5F8] hover:bg-[#E8EBF2] rounded-lg cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-xs text-[#DC2626]">{couponError}</p>}

              {coupons.filter((c) => c.isActive).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {coupons
                    .filter((c) => c.isActive)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleApplyCoupon(c.code)}
                        className="text-[11px] font-mono-num px-2 py-1 rounded bg-[#F4F5F8] hover:bg-[#EEF2FF] text-[#1E40AF] border border-[#E6E8EE] cursor-pointer"
                      >
                        {c.code}
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="pt-3 border-t border-[#ECEEF3] space-y-2 text-sm">
              <div className="flex justify-between text-[#525866]">
                <span>Subtotal</span>
                <span className="font-mono-num">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#059669]">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="font-mono-num">-₹{discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-[#525866]">
                <span className="inline-flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  Shipping
                </span>
                <span className="font-mono-num">
                  {shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}
                </span>
              </div>
              <div className="pt-2 border-t border-[#ECEEF3] flex justify-between text-base font-bold text-[#14171F]">
                <span>Total Payable</span>
                <span className="font-mono-num">₹{totalAmount.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#64748B] pt-1">
              <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
              <span>SSL encrypted checkout · Real-time inventory reservation</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sandbox Razorpay Modal when server RAZORPAY_KEY_ID is not yet provided */}
      {sandboxModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden border border-[#E6E8EE] shadow-2xl">
            <div className="bg-[#072654] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-[#93C5FD]">Razorpay Checkout (Test Mode)</p>
                <p className="font-display text-lg font-bold">PaperCraft Supply</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-base font-bold">
                  ₹{(sandboxModal.amountPaise / 100).toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSandboxModal(null);
                    setSubmitting(false);
                  }}
                  aria-label="Cancel payment"
                  className="text-white/70 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex gap-1 p-1 bg-[#F4F5F8] rounded-lg">
                {(['upi', 'card', 'netbanking'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setSandboxChannel(ch)}
                    className={`flex-1 py-2 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                      sandboxChannel === ch ? 'bg-white text-[#14171F] shadow-xs' : 'text-[#525866]'
                    }`}
                  >
                    {ch === 'upi' ? 'UPI / QR' : ch === 'card' ? 'Card' : 'Netbanking'}
                  </button>
                ))}
              </div>

              {sandboxChannel === 'upi' && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#374151]">
                    UPI ID / VPA
                  </label>
                  <input
                    type="text"
                    value={sandboxUpiId}
                    onChange={(e) => setSandboxUpiId(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>
              )}

              {sandboxChannel === 'card' && (
                <div className="space-y-2 text-xs text-[#525866] bg-[#F8F8FA] p-3 rounded-lg border border-[#E6E8EE]">
                  <p className="font-medium text-[#14171F]">Test Card Selected</p>
                  <p className="font-mono-num">4111 •••• •••• 1111 · Exp 12/29</p>
                </div>
              )}

              {sandboxChannel === 'netbanking' && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#374151]">Select Bank</label>
                  <select className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg">
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>State Bank of India</option>
                    <option>Axis Bank</option>
                  </select>
                </div>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handleSandboxConfirm}
                className="w-full h-11 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Verifying Payment...'
                  : `Confirm Payment · ₹${(sandboxModal.amountPaise / 100).toLocaleString('en-IN')}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
