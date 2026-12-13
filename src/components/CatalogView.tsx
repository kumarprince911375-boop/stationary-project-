import React, { useMemo } from 'react';
import { Filter, Plus, RotateCcw, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Product, SectionTag } from '../types.ts';
import { ProductCard } from './ProductCard.tsx';

interface CatalogViewProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategoryId: string;
  onCategoryChange: (catId: string) => void;
  selectedSection: SectionTag | 'all';
  onSectionChange: (sec: SectionTag | 'all') => void;
  priceRange: string;
  onPriceRangeChange: (range: string) => void;
  sortBy: string;
  onSortByChange: (sort: string) => void;
  onSelectProduct: (product: Product) => void;
  onOpenAddProduct?: () => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategoryId,
  onCategoryChange,
  selectedSection,
  onSectionChange,
  priceRange,
  onPriceRangeChange,
  sortBy,
  onSortByChange,
  onSelectProduct,
  onOpenAddProduct,
}) => {
  const { categories, products, isAdmin } = useStore();

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (p.isActive === false) return false;
      if (selectedCategoryId !== 'all' && p.categoryId !== selectedCategoryId) return false;
      if (selectedSection !== 'all' && p.sectionTag !== selectedSection) return false;

      if (priceRange === 'under250' && p.price >= 250) return false;
      if (priceRange === '250to500' && (p.price < 250 || p.price > 500)) return false;
      if (priceRange === '500to1000' && (p.price <= 500 || p.price > 1000)) return false;
      if (priceRange === 'over1000' && p.price <= 1000) return false;

      if (q) {
        const hay = `${p.name} ${p.brand} ${p.categoryName} ${p.description} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [products, searchQuery, selectedCategoryId, selectedSection, priceRange, sortBy]);

  const resetFilters = () => {
    onSearchChange('');
    onCategoryChange('all');
    onSectionChange('all');
    onPriceRangeChange('all');
    onSortByChange('featured');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategoryId !== 'all' ||
    selectedSection !== 'all' ||
    priceRange !== 'all';

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4DFD3] pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14171F]">
            Stationery Catalog
          </h1>
          <p className="text-sm text-[#525866] mt-1">
            Filter by department, price tier, or collection to find the exact supplies you need.
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="font-mono-num text-[#525866]">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'}
          </span>
          {isAdmin && onOpenAddProduct && (
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#1E40AF] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E6E8EE] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label htmlFor="filter-category" className="block text-xs font-medium text-[#525866] mb-1">
            Category
          </label>
          <select
            id="filter-category"
            value={selectedCategoryId}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF]"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-section" className="block text-xs font-medium text-[#525866] mb-1">
            Collection
          </label>
          <select
            id="filter-section"
            value={selectedSection}
            onChange={(e) => onSectionChange(e.target.value as SectionTag | 'all')}
            className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF]"
          >
            <option value="all">All Collections</option>
            <option value="bestseller">Best Selling</option>
            <option value="trending">Trending</option>
            <option value="new_arrival">New Arrivals</option>
            <option value="special_offer">Special Offers</option>
            <option value="recommended">Recommended</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-price" className="block text-xs font-medium text-[#525866] mb-1">
            Price Range
          </label>
          <select
            id="filter-price"
            value={priceRange}
            onChange={(e) => onPriceRangeChange(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF]"
          >
            <option value="all">Any Price</option>
            <option value="under250">Under ₹250</option>
            <option value="250to500">₹250 – ₹500</option>
            <option value="500to1000">₹501 – ₹1,000</option>
            <option value="over1000">Above ₹1,000</option>
          </select>
        </div>

        <div>
          <label htmlFor="filter-sort" className="block text-xs font-medium text-[#525866] mb-1">
            Sort By
          </label>
          <select
            id="filter-sort"
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF]"
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Customer Rating</option>
          </select>
        </div>
      </div>

      {/* Category quick tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onCategoryChange('all')}
          className={`h-9 px-3.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedCategoryId === 'all'
              ? 'bg-[#14171F] text-white border-[#14171F]'
              : 'bg-white text-[#525866] border-[#E6E8EE] hover:border-[#CBD2DF]'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onCategoryChange(cat.id)}
            className={`h-9 px-3.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategoryId === cat.id
                ? 'bg-[#14171F] text-white border-[#14171F]'
                : 'bg-white text-[#525866] border-[#E6E8EE] hover:border-[#CBD2DF]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-[#E6E8EE] rounded-xl p-12 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#F4F5F8] flex items-center justify-center text-[#64748B]">
            {searchQuery ? <Search className="w-5 h-5" /> : <Filter className="w-5 h-5" />}
          </div>
          <h3 className="font-display text-lg font-semibold text-[#14171F]">
            No matching stationery found
          </h3>
          <p className="text-sm text-[#525866] max-w-md mx-auto">
            Try clearing your price filter or searching for another item like notebook, gel pen, compass, or watercolour.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="h-10 px-5 text-sm font-medium text-white bg-[#1E40AF] rounded-lg hover:bg-[#1E3A8A] cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
};
