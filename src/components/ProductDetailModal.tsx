import React, { useState } from 'react';
import {
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Product } from '../types.ts';
import { StationeryVisual } from './StationeryVisual.tsx';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onBuyNow: (product: Product, qty: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onBuyNow,
}) => {
  const {
    user,
    reviews,
    wishlist,
    addToCart,
    toggleWishlist,
    submitReview,
    signInWithGoogle,
    showToast,
  } = useStore();

  const [qty, setQty] = useState(1);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  if (!product) return null;

  const isWishlisted = wishlist.includes(product.id);
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      await signInWithGoogle();
      return;
    }
    if (reviewComment.trim().length < 3) {
      showToast('Please enter at least 3 characters for your review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      await submitReview(product.id, reviewRating, reviewComment);
      setReviewComment('');
      setReviewRating(5);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
    >
      <div className="bg-white border border-[#E6E8EE] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-[#ECEEF3] px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-xs text-[#64748B] truncate">
            {product.categoryName} <span aria-hidden="true">/</span> {product.brand}{' '}
            <span aria-hidden="true">/</span>{' '}
            <span className="font-mono-num text-[#14171F]">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#525866] hover:text-[#14171F] hover:bg-[#F4F5F8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left: Product Image */}
          <div className="space-y-4">
            <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#F3F4F6] border border-[#E6E8EE]">
              <StationeryVisual
                imageUrl={product.imageUrl}
                visualKey={product.visualKey}
                alt={product.name}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-[#525866]">
              <div className="p-3 bg-[#F8F8FA] rounded-lg border border-[#ECEEF3] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#1E40AF] shrink-0" />
                <span>Free delivery on orders ₹499+</span>
              </div>
              <div className="p-3 bg-[#F8F8FA] rounded-lg border border-[#ECEEF3] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                <span>100% genuine stationery</span>
              </div>
            </div>
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <span className="font-medium text-[#1E40AF]">{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#14171F] font-medium tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                  {product.rating.toFixed(1)} ({product.reviewCount + productReviews.length} reviews)
                </span>
              </div>

              <h2 id="pdp-title" className="font-display text-2xl font-bold text-[#14171F] leading-snug">
                {product.name}
              </h2>

              <div className="flex items-baseline gap-3">
                <span className="font-mono-num text-2xl font-bold text-[#14171F]">
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="font-mono-num text-sm text-[#94A3B8] line-through">
                      ₹{product.mrp.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs font-semibold text-[#059669]">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>

              <div className="text-sm">
                {product.stock > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-[#059669] font-medium">
                    <Check className="w-4 h-4" />
                    In Stock ({product.stock} units available)
                  </span>
                ) : (
                  <span className="text-[#DC2626] font-medium">Currently Out of Stock</span>
                )}
              </div>

              <p className="text-sm text-[#525866] leading-relaxed">{product.description}</p>
            </div>

            {/* Stepper + Buy CTAs */}
            <div className="space-y-3 pt-4 border-t border-[#ECEEF3]">
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-[#374151]">Quantity</span>
                <div className="inline-flex items-center border border-[#D8DCE5] rounded-lg bg-white">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="w-9 h-9 flex items-center justify-center text-[#525866] hover:text-[#14171F] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono-num text-sm font-semibold text-[#14171F]">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    aria-label="Increase quantity"
                    className="w-9 h-9 flex items-center justify-center text-[#525866] hover:text-[#14171F] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  className={`ml-auto h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    isWishlisted
                      ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                      : 'border-[#D8DCE5] text-[#525866] hover:text-[#14171F]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                  <span>{isWishlisted ? 'Saved' : 'Wishlist'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => {
                    addToCart(product, qty);
                    onClose();
                  }}
                  className="h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-[#14171F] bg-[#F4F5F8] hover:bg-[#E8EBF2] disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Add to Cart</span>
                </button>
                <button
                  type="button"
                  disabled={product.stock <= 0}
                  onClick={() => onBuyNow(product, qty)}
                  className="h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] disabled:bg-[#CBD5E1] rounded-lg transition-colors cursor-pointer"
                >
                  <span>Buy Now</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Product Reviews */}
        <div className="px-6 pb-6 pt-4 border-t border-[#ECEEF3] space-y-4">
          <h3 className="font-display text-base font-semibold text-[#14171F]">
            Customer Reviews ({productReviews.length})
          </h3>

          <form onSubmit={handleReviewSubmit} className="bg-[#F8F8FA] border border-[#E6E8EE] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-[#14171F]">Write a review</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= reviewRating ? 'fill-[#D97706] text-[#D97706]' : 'text-[#CBD5E1]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder={
                  user
                    ? 'Share paper quality, ink smoothness, or build feedback...'
                    : 'Sign in with Google to leave a verified review'
                }
                maxLength={600}
                className="flex-1 h-10 px-3 text-sm bg-white border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF]"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="h-10 px-4 text-sm font-medium text-white bg-[#14171F] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? (submittingReview ? 'Posting...' : 'Post Review') : 'Sign In to Review'}
              </button>
            </div>
          </form>

          {productReviews.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No customer reviews submitted for this item yet. Be the first to review it above.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {productReviews.map((rev) => (
                <div key={rev.id} className="p-3.5 bg-white border border-[#E6E8EE] rounded-lg space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#14171F]">{rev.authorName}</span>
                    <span className="inline-flex items-center gap-1 font-mono-num text-[#D97706]">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-[#525866]">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
