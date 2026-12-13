import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Product } from '../types.ts';
import { StationeryVisual } from './StationeryVisual.tsx';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

const SECTION_LABELS: Record<string, string> = {
  bestseller: 'Best Seller',
  trending: 'Trending',
  new_arrival: 'New Arrival',
  special_offer: 'Special Offer',
  recommended: 'Recommended',
};

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const isWishlisted = wishlist.includes(product.id);
  const discountPct =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const tagLabel = SECTION_LABELS[product.sectionTag];

  return (
    <article className="group bg-white border border-[#E6E8EE] rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#CBD2DF]">
      {/* 4:3 Media Zone */}
      <div className="relative aspect-[4/3] bg-[#F3F4F6] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="w-full h-full block text-left cursor-pointer"
          aria-label={`View ${product.name}`}
        >
          <StationeryVisual
            imageUrl={product.imageUrl}
            visualKey={product.visualKey}
            alt={product.name}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center border transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
              : 'bg-white/95 border-[#E6E8EE] text-[#525866] hover:text-[#14171F]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Body */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-1.5">
          {/* Clean unboxed metadata with typographic separator */}
          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="truncate">
              {product.brand} <span aria-hidden="true">·</span> {product.categoryName}
            </span>
            {tagLabel && (
              <span className="text-[#1E40AF] font-medium whitespace-nowrap shrink-0">
                {tagLabel}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onSelect(product)}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="text-[15px] font-semibold text-[#14171F] leading-snug line-clamp-2 group-hover:text-[#1E40AF] transition-colors">
              {product.name}
            </h3>
          </button>

          <div className="flex items-center gap-2 text-xs text-[#525866]">
            <span className="inline-flex items-center gap-1 font-medium text-[#14171F] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
              {product.rating.toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{product.reviewCount} reviews</span>
            <span aria-hidden="true">·</span>
            <span className={product.stock > 0 ? 'text-[#059669]' : 'text-[#DC2626]'}>
              {product.stock > 5
                ? 'In Stock'
                : product.stock > 0
                ? `${product.stock} left`
                : 'Out of Stock'}
            </span>
          </div>
        </div>

        {/* Price & Action */}
        <div className="pt-2 border-t border-[#F1F3F7] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-mono-num text-base font-bold text-[#14171F]">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {discountPct > 0 && (
              <>
                <span className="font-mono-num text-xs text-[#94A3B8] line-through">
                  ₹{product.mrp.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-medium text-[#059669] whitespace-nowrap">
                  {discountPct}% off
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
            className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#14171F] hover:bg-[#1E40AF] disabled:bg-[#CBD5E1] disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{product.stock > 0 ? 'Add' : 'Sold Out'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
