import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { StationeryVisual } from './StationeryVisual.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ open, onClose, onCheckout }) => {
  const { cart, updateCartQuantity, removeFromCart } = useStore();

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const mrpTotal = cart.reduce((sum, item) => sum + item.mrp * item.quantity, 0);
  const totalSavings = Math.max(0, mrpTotal - subtotal);
  const freeShippingThreshold = 499;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#E6E8EE] shadow-2xl"
        aria-label="Shopping cart"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#ECEEF3] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#1E40AF]" />
            <h2 className="font-display text-lg font-bold text-[#14171F]">
              Your Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#525866] hover:text-[#14171F] hover:bg-[#F4F5F8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping indicator */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F8F8FA] border-b border-[#ECEEF3] space-y-1.5">
            <p className="text-xs font-medium text-[#374151]">
              {remainingForFreeShipping === 0
                ? 'Your order qualifies for FREE standard shipping.'
                : `Add ₹${remainingForFreeShipping.toLocaleString('en-IN')} more for free shipping.`}
            </p>
            <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1E40AF] transition-all duration-300"
                style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#F4F5F8] flex items-center justify-center text-[#64748B]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#14171F]">
                Your stationery bag is empty
              </h3>
              <p className="text-sm text-[#64748B] max-w-xs">
                Browse notebooks, pens, geometry sets, and studio art supplies to get started.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-5 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.productId}
                className="flex gap-3.5 pb-4 border-b border-[#F1F3F7] last:border-b-0"
              >
                <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E6E8EE] shrink-0">
                  <StationeryVisual
                    imageUrl={item.imageUrl}
                    visualKey={item.visualKey}
                    alt={item.name}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#64748B]">{item.categoryName}</p>
                      <h4 className="text-sm font-semibold text-[#14171F] line-clamp-2">
                        {item.name}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#94A3B8] hover:text-[#DC2626] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-[#D8DCE5] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#525866] hover:text-[#14171F] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono-num text-xs font-semibold text-[#14171F]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#525866] hover:text-[#14171F] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-[#14171F]">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="p-6 border-t border-[#ECEEF3] bg-[#F8F8FA] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-[#525866]">
                <span>Subtotal</span>
                <span className="font-mono-num font-semibold text-[#14171F]">
                  ₹{subtotal.toLocaleString('en-IN')}
                </span>
              </div>
              {totalSavings > 0 && (
                <div className="flex items-center justify-between text-[#059669] text-xs">
                  <span>Catalog savings</span>
                  <span className="font-mono-num font-medium">
                    -₹{totalSavings.toLocaleString('en-IN')}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-[#525866] text-xs">
                <span>Shipping</span>
                <span>{remainingForFreeShipping === 0 ? 'Free' : '₹49 (calculated at checkout)'}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-11 px-5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors cursor-pointer"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
