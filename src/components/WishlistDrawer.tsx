import React from 'react';
import { Heart, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { StationeryVisual } from './StationeryVisual.tsx';

interface WishlistDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({ open, onClose }) => {
  const { wishlist, products, toggleWishlist, addToCart } = useStore();

  if (!open) return null;

  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#E6E8EE] shadow-2xl"
        aria-label="Saved wishlist"
      >
        <div className="px-6 py-4 border-b border-[#ECEEF3] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#DC2626]" />
            <h2 className="font-display text-lg font-bold text-[#14171F]">
              Saved Wishlist ({savedProducts.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close wishlist"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#525866] hover:text-[#14171F] hover:bg-[#F4F5F8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {savedProducts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#F4F5F8] flex items-center justify-center text-[#64748B]">
                <Heart className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-semibold text-[#14171F]">
                No saved items yet
              </h3>
              <p className="text-sm text-[#64748B] max-w-xs">
                Tap the heart icon on any stationery item to save it for later.
              </p>
            </div>
          ) : (
            savedProducts.map((product) => (
              <div
                key={product.id}
                className="flex gap-3.5 pb-4 border-b border-[#F1F3F7] last:border-b-0"
              >
                <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E6E8EE] shrink-0">
                  <StationeryVisual
                    imageUrl={product.imageUrl}
                    visualKey={product.visualKey}
                    alt={product.name}
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#64748B]">{product.categoryName}</p>
                      <h4 className="text-sm font-semibold text-[#14171F] line-clamp-1">
                        {product.name}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={`Remove ${product.name} from wishlist`}
                      className="text-[#94A3B8] hover:text-[#DC2626] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono-num text-sm font-bold text-[#14171F]">
                      ₹{product.price.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      disabled={product.stock <= 0}
                      onClick={() => {
                        addToCart(product, 1);
                        onClose();
                      }}
                      className="h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] disabled:bg-[#CBD5E1] rounded-lg cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Move to Cart</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
};
