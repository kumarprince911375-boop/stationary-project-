import React from 'react';
import { Check, Package, Truck, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { OrderStatus } from '../types.ts';

const TRACK_STEPS: OrderStatus[] = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];

interface OrdersViewProps {
  onShopNow: () => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({ onShopNow }) => {
  const { user, orders, signInWithGoogle, cancelOrder } = useStore();

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF2FF] text-[#1E40AF] flex items-center justify-center">
          <Package className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#14171F]">
          Sign in to track your orders
        </h1>
        <p className="text-sm text-[#525866]">
          View past purchases, download payment receipts, and follow real-time dispatch updates.
        </p>
        <button
          type="button"
          onClick={signInWithGoogle}
          className="h-11 px-6 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const myOrders = orders.filter((o) => o.userId === user.uid);

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E8EE] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14171F]">
            Order History &amp; Tracking
          </h1>
          <p className="text-sm text-[#525866] mt-1">
            Signed in as <span className="font-medium text-[#14171F]">{user.email}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onShopNow}
          className="h-10 px-4 text-sm font-medium text-[#14171F] bg-white border border-[#D8DCE5] hover:border-[#1E40AF] rounded-lg cursor-pointer self-start sm:self-auto"
        >
          Continue Shopping
        </button>
      </div>

      {myOrders.length === 0 ? (
        <div className="bg-white border border-[#E6E8EE] rounded-xl p-12 text-center space-y-3">
          <Truck className="w-8 h-8 text-[#64748B] mx-auto" />
          <h2 className="font-display text-lg font-semibold text-[#14171F]">No orders yet</h2>
          <p className="text-sm text-[#525866]">
            Once you place an order, its fulfillment progress and receipt will appear here.
          </p>
          <button
            type="button"
            onClick={onShopNow}
            className="h-10 px-5 text-sm font-semibold text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] cursor-pointer"
          >
            Explore Stationery
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {myOrders.map((order) => {
            const currentStepIdx = TRACK_STEPS.indexOf(order.orderStatus);
            const isCancelled = order.orderStatus === 'Cancelled';

            return (
              <article
                key={order.id}
                className="bg-white border border-[#E6E8EE] rounded-xl p-6 space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1F3F7] pb-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span className="font-mono-num font-bold text-sm text-[#14171F]">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay Online'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          order.paymentStatus === 'paid'
                            ? 'text-[#059669] font-medium'
                            : 'text-[#D97706] font-medium'
                        }
                      >
                        Payment: {order.paymentStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      Deliver to: {order.shippingAddress}, {order.city} ({order.postalCode})
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xs text-[#64748B]">Total</p>
                      <p className="font-mono-num text-base font-bold text-[#14171F]">
                        ₹{order.totalAmount.toLocaleString('en-IN')}
                      </p>
                    </div>

                    {order.orderStatus === 'Placed' && (
                      <button
                        type="button"
                        onClick={() => cancelOrder(order.id)}
                        className="h-9 px-3 text-xs font-medium text-[#DC2626] border border-[#FECACA] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>

                {/* Order Status Progress */}
                {isCancelled ? (
                  <div className="flex items-center gap-2 text-sm text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-4 py-2.5">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>Order Cancelled</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-5 gap-2">
                    {TRACK_STEPS.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              done ? 'bg-[#1E40AF]' : 'bg-[#E2E8F0]'
                            }`}
                          />
                          <div className="flex items-center gap-1 text-[11px] font-medium">
                            {done && <Check className="w-3 h-3 text-[#1E40AF] shrink-0" />}
                            <span className={done ? 'text-[#14171F]' : 'text-[#94A3B8]'}>
                              {step}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Items */}
                <div className="divide-y divide-[#F1F3F7]">
                  {order.items.map((item, idx) => (
                    <div key={`${order.id}-${idx}`} className="py-2.5 flex items-center justify-between text-sm">
                      <div className="min-w-0 pr-4">
                        <p className="font-medium text-[#14171F] truncate">{item.name}</p>
                        <p className="text-xs text-[#64748B] font-mono-num">
                          Qty: {item.quantity} × ₹{item.price.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <span className="font-mono-num font-semibold text-[#14171F]">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
