import React from 'react';
import {
  Heart,
  LogOut,
  Search,
  ShieldCheck,
  ShoppingBag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export type AppView = 'home' | 'catalog' | 'checkout' | 'orders' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView, anchorId?: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  searchQuery,
  onSearchChange,
  onOpenCart,
  onOpenWishlist,
}) => {
  const { user, isAdmin, cart, wishlist, signInWithGoogle, logout } = useStore();
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <header className="sticky top-0 z-40 bg-[#FDFCF9]/95 backdrop-blur-sm border-b border-[#E4DFD3]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark + Primary Nav Links */}
        <div className="flex items-center gap-6 lg:gap-8 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="font-display text-xl font-bold tracking-tight text-[#14171F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            PaperCraft
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#525866]">
            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className={`hover:text-[#14171F] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'catalog' ? 'text-[#14171F] underline underline-offset-4 decoration-[#1E40AF] decoration-2' : ''
              }`}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home', 'categories-section')}
              className="hover:text-[#14171F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home', 'offers-section')}
              className="hover:text-[#14171F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Offers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className={`hover:text-[#14171F] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'orders' ? 'text-[#14171F] underline underline-offset-4 decoration-[#1E40AF] decoration-2' : ''
              }`}
            >
              Orders
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`inline-flex items-center gap-1.5 hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'admin' ? 'text-[#1E40AF] font-semibold underline underline-offset-4 decoration-2' : ''
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Admin
              </button>
            )}
          </nav>
        </div>

        {/* Zone 2: Live Product Search */}
        <div className="flex-1 max-w-md hidden sm:block">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                if (activeView !== 'catalog' && e.target.value.trim().length > 0) {
                  onNavigate('catalog');
                }
              }}
              placeholder="Search notebooks, pens, geometry, art..."
              aria-label="Search stationery products"
              className="w-full h-10 pl-9 pr-8 text-sm bg-[#F4F5F8] border border-transparent focus:border-[#1E40AF] focus:bg-white rounded-lg outline-none transition-colors text-[#14171F] placeholder:text-[#64748B]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#14171F]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Zone 3: Account, Wishlist & Cart Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenWishlist}
            aria-label="Open wishlist"
            className="relative h-10 px-2.5 inline-flex items-center gap-1.5 text-sm font-medium text-[#374151] hover:text-[#14171F] hover:bg-[#F4F5F8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Heart className="w-4 h-4" />
            <span className="hidden lg:inline">Wishlist</span>
            {wishlist.length > 0 && (
              <span className="text-xs font-mono-num text-[#1E40AF] font-semibold">
                ({wishlist.length})
              </span>
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="h-10 px-3 inline-flex items-center gap-2 text-sm font-medium text-[#14171F] bg-[#F4F5F8] hover:bg-[#E8EBF2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserIcon className="w-4 h-4 text-[#1E40AF]" />
                <span className="max-w-[96px] truncate">
                  {user.displayName?.split(' ')[0] || 'Account'}
                </span>
              </button>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                aria-label="Sign out"
                className="h-10 w-10 inline-flex items-center justify-center text-[#525866] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg transition-colors shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="h-10 px-3.5 inline-flex items-center gap-1.5 text-sm font-medium text-[#14171F] border border-[#D8DCE5] hover:bg-[#F4F5F8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserIcon className="w-4 h-4" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open shopping cart"
            className="h-10 px-4 inline-flex items-center gap-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart</span>
            <span className="font-mono-num text-xs bg-white/20 px-1.5 py-0.5 rounded">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile compact search & quick links */}
      <div className="md:hidden border-t border-[#ECEEF3] px-4 py-2 flex items-center gap-2 bg-white">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (activeView !== 'catalog' && e.target.value.trim().length > 0) {
                onNavigate('catalog');
              }
            }}
            placeholder="Search stationery..."
            aria-label="Search stationery products mobile"
            className="w-full h-9 pl-9 pr-3 text-sm bg-[#F4F5F8] rounded-lg outline-none text-[#14171F]"
          />
        </div>
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="h-9 px-3 text-xs font-medium text-[#14171F] bg-[#F4F5F8] rounded-lg whitespace-nowrap shrink-0"
        >
          Catalog
        </button>
        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="h-9 px-3 text-xs font-medium text-[#14171F] bg-[#F4F5F8] rounded-lg whitespace-nowrap shrink-0"
        >
          Orders
        </button>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className="h-9 px-3 text-xs font-medium text-white bg-[#14171F] rounded-lg whitespace-nowrap shrink-0"
          >
            Admin
          </button>
        )}
      </div>
    </header>
  );
};
