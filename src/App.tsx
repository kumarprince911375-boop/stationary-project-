import React, { useState } from 'react';
import { CheckCircle2, Info, X, AlertCircle } from 'lucide-react';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CatalogView } from './components/CatalogView.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HomeView } from './components/HomeView.tsx';
import { Navbar, type AppView } from './components/Navbar.tsx';
import { OrdersView } from './components/OrdersView.tsx';
import { ProductDetailModal } from './components/ProductDetailModal.tsx';
import { WishlistDrawer } from './components/WishlistDrawer.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import type { Product, SectionTag } from './types.ts';

function StorefrontShell() {
  const { addToCart, toastMessage, clearToast } = useStore();

  const [activeView, setActiveView] = useState<AppView>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSection, setSelectedSection] = useState<SectionTag | 'all'>('all');
  const [priceRange, setPriceRange] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('featured');

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [adminAddProductSignal, setAdminAddProductSignal] = useState(0);

  const navigateTo = (view: AppView, anchorId?: string) => {
    setActiveView(view);
    if (anchorId) {
      setTimeout(() => {
        document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setSelectedSection('all');
    navigateTo('catalog');
  };

  const handleSelectSection = (section: SectionTag | 'all') => {
    setSelectedSection(section);
    setSelectedCategoryId('all');
    navigateTo('catalog');
  };

  const handleBuyNow = (product: Product, qty: number) => {
    addToCart(product, qty);
    setSelectedProduct(null);
    navigateTo('checkout');
  };

  const handleOpenAddProduct = () => {
    setAdminAddProductSignal((n) => n + 1);
    navigateTo('admin');
  };

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[#14171F]">
      <Navbar
        activeView={activeView}
        onNavigate={navigateTo}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenCart={() => setCartOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            onSelectCategory={handleSelectCategory}
            onSelectSection={handleSelectSection}
            onSelectProduct={setSelectedProduct}
            onOpenCatalog={() => {
              setSelectedCategoryId('all');
              setSelectedSection('all');
              navigateTo('catalog');
            }}
          />
        )}

        {activeView === 'catalog' && (
          <CatalogView
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategoryId={selectedCategoryId}
            onCategoryChange={setSelectedCategoryId}
            selectedSection={selectedSection}
            onSectionChange={setSelectedSection}
            priceRange={priceRange}
            onPriceRangeChange={setPriceRange}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            onSelectProduct={setSelectedProduct}
            onOpenAddProduct={handleOpenAddProduct}
          />
        )}

        {activeView === 'checkout' && (
          <CheckoutView
            onBackToShop={() => navigateTo('catalog')}
            onViewOrders={() => navigateTo('orders')}
          />
        )}

        {activeView === 'orders' && (
          <OrdersView onShopNow={() => navigateTo('catalog')} />
        )}

        {activeView === 'admin' && (
          <AdminDashboard
            onBackToStore={() => navigateTo('home')}
            openAddProductSignal={adminAddProductSignal}
          />
        )}
      </main>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onBuyNow={handleBuyNow}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onCheckout={() => {
          setCartOpen(false);
          navigateTo('checkout');
        }}
      />

      <WishlistDrawer
        open={wishlistOpen}
        onClose={() => setWishlistOpen(false)}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#14171F] text-white px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 border border-white/10"
        >
          {toastMessage.type === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" />
          )}
          {toastMessage.type === 'error' && (
            <AlertCircle className="w-4 h-4 text-[#F87171] shrink-0" />
          )}
          {toastMessage.type === 'info' && (
            <Info className="w-4 h-4 text-[#60A5FA] shrink-0" />
          )}
          <span className="text-xs font-medium leading-snug">{toastMessage.text}</span>
          <button
            type="button"
            onClick={clearToast}
            aria-label="Dismiss notification"
            className="text-white/60 hover:text-white ml-1 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StorefrontShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
