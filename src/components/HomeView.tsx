import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Tag,
  Truck,
} from 'lucide-react';
import { HERO_BANNER_IMAGE, SAMPLE_TESTIMONIALS } from '../data/seedCatalog.ts';
import { useStore } from '../context/StoreContext.tsx';
import type { Product, SectionTag } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';
import { CategoryIcon } from './StationeryVisual.tsx';

interface HomeViewProps {
  onSelectCategory: (categoryId: string) => void;
  onSelectSection: (section: SectionTag | 'all') => void;
  onSelectProduct: (product: Product) => void;
  onOpenCatalog: () => void;
}

const SHOWCASE_TABS: Array<{ key: SectionTag; label: string }> = [
  { key: 'bestseller', label: 'Best Selling' },
  { key: 'trending', label: 'Trending' },
  { key: 'new_arrival', label: 'New Arrivals' },
  { key: 'special_offer', label: 'Special Offers' },
  { key: 'recommended', label: 'Recommended' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  onSelectCategory,
  onSelectSection,
  onSelectProduct,
  onOpenCatalog,
}) => {
  const { categories, products, coupons, reviews, showToast } = useStore();
  const [activeShowcase, setActiveShowcase] = useState<SectionTag>('bestseller');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive !== false),
    [products]
  );

  const showcaseProducts = useMemo(() => {
    const filtered = activeProducts.filter((p) => p.sectionTag === activeShowcase);
    return (filtered.length > 0 ? filtered : activeProducts).slice(0, 6);
  }, [activeProducts, activeShowcase]);

  const activeCoupons = useMemo(() => coupons.filter((c) => c.isActive), [coupons]);

  const copyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    showToast(`Coupon code ${code} copied.`, 'success');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-16 pb-16">
      {/* 1. Hero Banner (Editorial Atelier Backdrop + Split Showcase) */}
      <section className="hero-atelier-bg border-b border-[#1E293B]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6 py-2">
              <div className="space-y-4">
                <p className="text-xs font-medium tracking-wide text-[#FCD34D]">
                  PaperCraft Supply · School, Studio &amp; Office Essentials
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-bold text-white leading-[1.12] tracking-tight text-balance max-w-xl">
                  Precision stationery for study, studio, and desk.
                </h1>
                <p className="text-base text-[#CBD5E1] leading-relaxed max-w-lg">
                  Explore archival linen notebooks, smooth-flow writing instruments, technical geometry sets, fine art pigments, and everyday office supplies—ready for same-day dispatch.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="h-11 px-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] bg-[#F59E0B] hover:bg-[#FBBF24] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Shop All Products</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('special_offer')}
                  className="h-11 px-6 inline-flex items-center gap-2 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/15 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>View Special Offers</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] lg:min-h-[390px] rounded-2xl overflow-hidden border border-white/15 bg-[#1E293B] shadow-2xl">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Curated stationery desk featuring sage linen notebooks, brass pen, ceramic watercolor palette, and precision compass"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column Storefront Value Strip */}
          <div className="mt-10 bg-white/95 backdrop-blur-sm border border-[#E4DFD3] rounded-xl p-5 grid grid-cols-2 lg:grid-cols-4 gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#1E40AF] flex items-center justify-center shrink-0">
                <Truck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#14171F]">Free Delivery ₹499+</p>
                <p className="text-xs text-[#64748B]">Pan-India tracked shipping</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#ECFDF5] text-[#059669] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#14171F]">Razorpay &amp; COD</p>
                <p className="text-xs text-[#64748B]">UPI, cards, or cash on delivery</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#FFFBEB] text-[#D97706] flex items-center justify-center shrink-0">
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#14171F]">Campus Bundles</p>
                <p className="text-xs text-[#64748B]">Use STUDENT10 for 10% off</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#F4EFE6] text-[#14171F] flex items-center justify-center shrink-0">
                <Star className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#14171F] tabular-nums">4.8 / 5.0 Rated</p>
                <p className="text-xs text-[#64748B]">Trusted by students &amp; studios</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Shop by Category */}
      <section id="categories-section" className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#14171F]">
              Shop by Category
            </h2>
            <p className="text-sm text-[#525866] mt-1">
              Seven complete stationery departments curated for classrooms, artists, and workspaces.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCatalog}
            className="text-sm font-semibold text-[#1E40AF] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Browse all {activeProducts.length} items</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => {
            const count = activeProducts.filter((p) => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className="group text-left p-5 bg-white/95 border border-[#E4DFD3] hover:border-[#1E40AF] rounded-xl transition-all hover:-translate-y-0.5 hover:shadow-sm flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#F4EFE6] group-hover:bg-[#EEF2FF] text-[#14171F] group-hover:text-[#1E40AF] flex items-center justify-center transition-colors">
                    <CategoryIcon visualKey={cat.visualKey} className="w-5 h-5" />
                  </div>
                  <span className="font-mono-num text-xs text-[#64748B]">
                    {count} items
                  </span>
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#14171F] group-hover:text-[#1E40AF] transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Curated Collections (Best Selling, Trending, New Arrivals, Special Offers, Recommended) */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#14171F]">
              Curated Highlights
            </h2>
            <p className="text-sm text-[#525866] mt-1">
              Switch collections to browse best sellers, trending picks, new arrivals, and offers.
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-[#EAE5DA] rounded-lg"
            role="tablist"
            aria-label="Product showcase collections"
          >
            {SHOWCASE_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeShowcase === tab.key}
                onClick={() => setActiveShowcase(tab.key)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeShowcase === tab.key
                    ? 'bg-white text-[#14171F] shadow-xs'
                    : 'text-[#525866] hover:text-[#14171F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {showcaseProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
            />
          ))}
        </div>

        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => onSelectSection(activeShowcase)}
            className="h-11 px-6 inline-flex items-center gap-2 text-sm font-semibold text-[#14171F] bg-white border border-[#D8DCE5] hover:border-[#1E40AF] hover:text-[#1E40AF] rounded-lg transition-colors cursor-pointer"
          >
            <span>
              Explore all {SHOWCASE_TABS.find((t) => t.key === activeShowcase)?.label}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. Special Offers & Active Discount Coupons */}
      {activeCoupons.length > 0 && (
        <section id="offers-section" className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
          <div className="bg-[#14171F] text-white rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#93C5FD]">
                  Seasonal Savings &amp; Bulk Offers
                </p>
                <h2 className="font-display text-2xl font-bold text-white">
                  Apply a coupon code at checkout
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectSection('special_offer')}
                className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-[#14171F] bg-white hover:bg-[#F1F5F9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Shop Discounted Items</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {activeCoupons.map((coupon) => (
                <div
                  key={coupon.id}
                  className="bg-white/6 border border-white/12 rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-sm font-bold text-[#93C5FD]">
                        {coupon.code}
                      </span>
                      <span className="text-xs text-[#CBD5E1] font-mono-num">
                        Min ₹{coupon.minOrderAmount}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-white">{coupon.title}</h3>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      {coupon.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyCoupon(coupon.code)}
                    className="h-9 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
                  >
                    {copiedCode === coupon.code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#34D399]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Customer Reviews */}
      <section className="max-w-[1320px] mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#14171F]">
            Customer Reviews
          </h2>
          <p className="text-sm text-[#525866] mt-1">
            Feedback from architecture students, schools, illustrators, and office procurement leads.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_TESTIMONIALS.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#E6E8EE] rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-[#D97706]">
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm text-[#374151] leading-relaxed">
                  &ldquo;{item.comment}&rdquo;
                </p>
              </div>

              <div className="pt-3 border-t border-[#F1F3F7]">
                <p className="text-sm font-semibold text-[#14171F]">{item.authorName}</p>
                <p className="text-xs text-[#64748B]">{item.role}</p>
              </div>
            </div>
          ))}
        </div>

        {reviews.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {reviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="bg-[#F8F8FA] border border-[#E6E8EE] rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#14171F]">{rev.authorName}</span>
                  <span className="font-mono-num text-[#D97706] inline-flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {rev.rating}.0
                  </span>
                </div>
                <p className="text-sm text-[#525866]">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Contact Information & Footer */}
      <footer className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-8 border-t border-[#E6E8EE]">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8">
          <div className="space-y-3">
            <span className="font-display text-lg font-bold text-[#14171F]">PaperCraft</span>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Modern stationery storefront supplying school essentials, technical drafting tools, studio art materials, and office staples across India.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#14171F] uppercase tracking-wider">
              Departments
            </h3>
            <ul className="space-y-1.5 text-xs text-[#525866]">
              {categories.slice(0, 5).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(c.id)}
                    className="hover:text-[#1E40AF] transition-colors cursor-pointer"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#14171F] uppercase tracking-wider">
              Contact Support
            </h3>
            <ul className="space-y-2 text-xs text-[#525866]">
              <li className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
                <span>support@papercraftsupply.in</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#1E40AF] shrink-0" />
                <span className="font-mono-num">+91 80 4129 7740</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#1E40AF] shrink-0 mt-0.5" />
                <span>42 Church Street, Shanthala Nagar, Bengaluru 560001</span>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-[#14171F] uppercase tracking-wider">
              Store Hours &amp; Billing
            </h3>
            <p className="text-xs text-[#525866] leading-relaxed">
              Mon – Sat: 9:30 AM – 8:00 PM IST
              <br />
              Bulk institutional &amp; GST invoices available on all office orders.
            </p>
          </div>
        </div>

        <div className="pt-6 border-t border-[#ECEEF3] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p>© {new Date().getFullYear()} PaperCraft Supply. All rights reserved.</p>
          <p>Secure online payments via Razorpay &amp; Cash on Delivery.</p>
        </div>
      </footer>
    </div>
  );
};
