import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Edit3,
  FolderKanban,
  IndianRupee,
  Package,
  Plus,
  Search,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { STUDIO_IMAGE_PRESETS } from '../data/seedCatalog.ts';
import { useStore } from '../context/StoreContext.tsx';
import type {
  Category,
  Coupon,
  OrderStatus,
  PaymentStatus,
  Product,
  SectionTag,
} from '../types.ts';
import { StationeryVisual } from './StationeryVisual.tsx';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders' | 'customers' | 'coupons';

const ORDER_STATUSES: OrderStatus[] = [
  'Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'paid', 'failed'];

const VECTOR_PRESETS = [
  { label: 'School Backpack (Vector)', url: 'svg:backpack' },
  { label: 'Bottle & Lunch Box (Vector)', url: 'svg:bottle' },
  { label: 'Pencil Box & ID Holder (Vector)', url: 'svg:pencilbox' },
  { label: 'Printer Ink Bottles (Vector)', url: 'svg:printerink' },
  { label: 'Gift Box Hamper (Vector)', url: 'svg:giftbox' },
  { label: 'Desk Organizer (Vector)', url: 'svg:deskorg' },
];

export const AdminDashboard: React.FC<{
  onBackToStore: () => void;
  openAddProductSignal?: number;
}> = ({ onBackToStore, openAddProductSignal = 0 }) => {
  const {
    user,
    isAdmin,
    categories,
    products,
    orders,
    allUsers,
    coupons,
    isCatalogSeeded,
    signInWithGoogle,
    seedCatalogNow,
    saveProduct,
    deleteProduct,
    saveCategory,
    deleteCategory,
    saveCoupon,
    deleteCoupon,
    adminUpdateOrder,
    uploadProductImage,
    showToast,
  } = useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [productSearch, setProductSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [seeding, setSeeding] = useState(false);

  // Product Modal State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  React.useEffect(() => {
    if (openAddProductSignal > 0 && isAdmin) {
      setActiveTab('products');
      const firstCat = categories[0];
      setEditingProduct({
        id: `prod-${Date.now()}`,
        name: '',
        sku: `PC-${Math.floor(100 + Math.random() * 899)}`,
        categoryId: firstCat?.id || 'cat-school-college',
        categoryName: firstCat?.name || 'School & College Supplies',
        description: '',
        price: 199,
        mrp: 249,
        stock: 25,
        imageUrl: STUDIO_IMAGE_PRESETS[0].url,
        visualKey: 'notebooks',
        brand: 'PaperCraft',
        sectionTag: 'new_arrival',
        rating: 4.8,
        reviewCount: 0,
        isActive: true,
      });
    }
  }, [openAddProductSignal, isAdmin]);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category Modal State
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);

  // Coupon Modal State
  const [editingCoupon, setEditingCoupon] = useState<Partial<Coupon> | null>(null);
  const [savingCoupon, setSavingCoupon] = useState(false);

  // Inline quick price/stock edit state
  const [quickEdits, setQuickEdits] = useState<Record<string, { price: string; stock: string }>>({});

  // Route Protection
  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white border border-[#E6E8EE] rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-xl font-bold text-[#14171F]">
            Admin Access Restricted
          </h1>
          <p className="text-sm text-[#525866]">
            {user
              ? `Signed in as ${user.email}. This workspace is restricted to authorized store administrators.`
              : 'Sign in with an authorized shop administrator Google account to manage inventory, orders, and sales.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {!user && (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="h-10 px-5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
              >
                Admin Google Sign In
              </button>
            )}
            <button
              type="button"
              onClick={onBackToStore}
              className="h-10 px-5 text-sm font-semibold text-[#14171F] bg-[#F4F5F8] hover:bg-[#E8EBF2] rounded-lg cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Computed Sales Metrics
  const salesStats = useMemo(() => {
    const validOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = validOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const paidRevenue = validOrders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const codPending = validOrders
      .filter((o) => o.paymentMethod === 'cod' && o.paymentStatus !== 'paid')
      .reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const avgOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
    const lowStockProducts = products.filter((p) => p.stock <= 10);

    // Revenue by Category
    const categoryRevMap: Record<string, number> = {};
    for (const ord of validOrders) {
      for (const item of ord.items) {
        const prod = products.find((p) => p.id === item.productId);
        const catName = prod?.categoryName || 'General Stationery';
        categoryRevMap[catName] = (categoryRevMap[catName] || 0) + item.price * item.quantity;
      }
    }
    const categoryBreakdown = Object.entries(categoryRevMap)
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue);

    return {
      totalRevenue,
      paidRevenue,
      codPending,
      avgOrderValue,
      totalOrders: orders.length,
      activeOrders: validOrders.length,
      lowStockProducts,
      categoryBreakdown,
    };
  }, [orders, products]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (!q) return true;
      return `${p.name} ${p.sku} ${p.brand} ${p.categoryName}`.toLowerCase().includes(q);
    });
  }, [products, productSearch]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === 'all') return orders;
    return orders.filter((o) => o.orderStatus === orderFilter);
  }, [orders, orderFilter]);

  const customerSummary = useMemo(() => {
    return allUsers.map((u) => {
      const custOrders = orders.filter((o) => o.userId === u.uid && o.orderStatus !== 'Cancelled');
      const totalSpent = custOrders.reduce((s, o) => s + o.totalAmount, 0);
      return {
        ...u,
        orderCount: custOrders.length,
        totalSpent,
      };
    });
  }, [allUsers, orders]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedCatalogNow();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Seed failed.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleOpenNewProduct = () => {
    const firstCat = categories[0];
    setEditingProduct({
      id: `prod-${Date.now()}`,
      name: '',
      sku: `PC-${Math.floor(100 + Math.random() * 899)}`,
      categoryId: firstCat?.id || 'cat-school-college',
      categoryName: firstCat?.name || 'School & College Supplies',
      description: '',
      price: 199,
      mrp: 249,
      stock: 25,
      imageUrl: STUDIO_IMAGE_PRESETS[0].url,
      visualKey: 'notebooks',
      brand: 'PaperCraft',
      sectionTag: 'new_arrival',
      rating: 4.8,
      reviewCount: 0,
      isActive: true,
    });
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingProduct) return;
    setUploadingImage(true);
    try {
      const url = await uploadProductImage(file);
      setEditingProduct((prev) => (prev ? { ...prev, imageUrl: url } : null));
      showToast('Image uploaded successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveProductForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    if (!editingProduct.name || editingProduct.name.trim().length < 2) {
      showToast('Product name must be at least 2 characters.', 'error');
      return;
    }
    const cat = categories.find((c) => c.id === editingProduct.categoryId);
    setSavingProduct(true);
    try {
      await saveProduct({
        id: editingProduct.id || `prod-${Date.now()}`,
        name: editingProduct.name.trim(),
        sku: (editingProduct.sku || 'PC-100').trim(),
        categoryId: editingProduct.categoryId || categories[0]?.id || 'cat-school-college',
        categoryName: cat?.name || editingProduct.categoryName || 'School & College Supplies',
        description: editingProduct.description?.trim() || 'Quality stationery product.',
        price: Number(editingProduct.price || 100),
        mrp: Number(editingProduct.mrp || editingProduct.price || 100),
        stock: Number(editingProduct.stock ?? 0),
        imageUrl: editingProduct.imageUrl || STUDIO_IMAGE_PRESETS[0].url,
        visualKey: editingProduct.visualKey || cat?.visualKey || 'notebooks',
        brand: editingProduct.brand?.trim() || 'PaperCraft',
        sectionTag: (editingProduct.sectionTag as SectionTag) || 'standard',
        rating: Number(editingProduct.rating ?? 4.8),
        reviewCount: Number(editingProduct.reviewCount ?? 0),
        isActive: editingProduct.isActive !== false,
      });
      setEditingProduct(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleQuickStockPriceSave = async (product: Product) => {
    const draft = quickEdits[product.id];
    if (!draft) return;
    const nextPrice = Number(draft.price);
    const nextStock = Number(draft.stock);
    if (!Number.isFinite(nextPrice) || nextPrice <= 0 || !Number.isFinite(nextStock) || nextStock < 0) {
      showToast('Enter valid positive price and non-negative stock.', 'error');
      return;
    }
    await saveProduct({
      ...product,
      price: nextPrice,
      mrp: Math.max(product.mrp, nextPrice),
      stock: Math.round(nextStock),
    });
    setQuickEdits((prev) => {
      const copy = { ...prev };
      delete copy[product.id];
      return copy;
    });
  };

  const handleSaveCategoryForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory || !editingCategory.name) return;
    setSavingCategory(true);
    try {
      const slug =
        editingCategory.slug?.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-') ||
        editingCategory.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await saveCategory({
        id: editingCategory.id || `cat-${slug}`,
        name: editingCategory.name.trim(),
        slug,
        description: editingCategory.description?.trim() || 'Stationery supplies category.',
        displayOrder: Number(editingCategory.displayOrder ?? categories.length + 1),
        visualKey: editingCategory.visualKey || 'notebooks',
      });
      setEditingCategory(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save category.', 'error');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleSaveCouponForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCoupon || !editingCoupon.code) return;
    setSavingCoupon(true);
    try {
      const code = editingCoupon.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      await saveCoupon({
        id: editingCoupon.id || `coup-${code.toLowerCase()}`,
        code,
        title: editingCoupon.title?.trim() || `${code} Offer`,
        description: editingCoupon.description?.trim() || 'Promotional stationery discount.',
        discountType: editingCoupon.discountType || 'percent',
        discountValue: Number(editingCoupon.discountValue || 10),
        minOrderAmount: Number(editingCoupon.minOrderAmount || 0),
        maxDiscount: Number(editingCoupon.maxDiscount || 200),
        isActive: editingCoupon.isActive !== false,
      });
      setEditingCoupon(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save coupon.', 'error');
    } finally {
      setSavingCoupon(false);
    }
  };

  const TABS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Sales & Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'products', label: 'Products & Stock', icon: <Package className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderKanban className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'coupons', label: 'Discounts & Offers', icon: <Tag className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Admin Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E6E8EE] pb-5">
        <div>
          <p className="text-xs font-medium text-[#1E40AF]">
            Admin Console · {user.email}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#14171F]">
            Store Operations &amp; Inventory
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isCatalogSeeded && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeed}
              className="h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold text-[#1E40AF] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg cursor-pointer"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Initializing...' : 'Initialize Starter Catalog'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleOpenNewProduct}
            className="h-10 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`h-10 px-4 inline-flex items-center gap-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#14171F] text-white border-[#14171F]'
                : 'bg-white text-[#525866] border-[#E6E8EE] hover:text-[#14171F]'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Overview & Sales Reports */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-[#E6E8EE] rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Total Revenue</span>
                <IndianRupee className="w-4 h-4 text-[#1E40AF]" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-[#14171F]">
                ₹{salesStats.totalRevenue.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#059669] font-mono-num">
                ₹{salesStats.paidRevenue.toLocaleString('en-IN')} settled online
              </p>
            </div>

            <div className="bg-white border border-[#E6E8EE] rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Total Orders</span>
                <ShoppingBag className="w-4 h-4 text-[#1E40AF]" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-[#14171F]">
                {salesStats.totalOrders}
              </p>
              <p className="text-xs text-[#64748B] font-mono-num">
                {salesStats.activeOrders} active · COD pending ₹{salesStats.codPending.toLocaleString('en-IN')}
              </p>
            </div>

            <div className="bg-white border border-[#E6E8EE] rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Avg. Order Value</span>
                <BarChart3 className="w-4 h-4 text-[#1E40AF]" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-[#14171F]">
                ₹{salesStats.avgOrderValue.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-[#64748B] font-mono-num">
                {products.length} catalog SKUs active
              </p>
            </div>

            <div className="bg-white border border-[#E6E8EE] rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>Low Stock Alerts</span>
                <AlertTriangle className="w-4 h-4 text-[#D97706]" />
              </div>
              <p className="font-mono-num text-2xl font-bold text-[#14171F]">
                {salesStats.lowStockProducts.length}
              </p>
              <p className="text-xs text-[#64748B]">Items with ≤ 10 units remaining</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Category Sales Breakdown */}
            <div className="lg:col-span-7 bg-white border border-[#E6E8EE] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#14171F]">
                Revenue by Category
              </h2>
              {salesStats.categoryBreakdown.length === 0 ? (
                <p className="text-sm text-[#64748B]">
                  Category sales bars will populate automatically as customer orders arrive.
                </p>
              ) : (
                <div className="space-y-3">
                  {salesStats.categoryBreakdown.map((item) => {
                    const maxRev = salesStats.categoryBreakdown[0]?.revenue || 1;
                    const widthPct = Math.max(4, Math.round((item.revenue / maxRev) * 100));
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#14171F]">{item.name}</span>
                          <span className="font-mono-num font-semibold text-[#14171F]">
                            ₹{item.revenue.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-[#F1F3F7] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1E40AF] rounded-full"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Low Stock Restock List */}
            <div className="lg:col-span-5 bg-white border border-[#E6E8EE] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#14171F]">
                Inventory Health
              </h2>
              {salesStats.lowStockProducts.length === 0 ? (
                <div className="flex items-center gap-2 text-sm text-[#059669]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>All products are well-stocked above threshold.</span>
                </div>
              ) : (
                <div className="divide-y divide-[#F1F3F7]">
                  {salesStats.lowStockProducts.slice(0, 6).map((p) => (
                    <div key={p.id} className="py-2.5 flex items-center justify-between text-sm">
                      <div className="min-w-0 pr-3">
                        <p className="font-medium text-[#14171F] truncate">{p.name}</p>
                        <p className="text-xs font-mono-num text-[#64748B]">{p.sku}</p>
                      </div>
                      <span
                        className={`font-mono-num text-xs font-semibold ${
                          p.stock === 0 ? 'text-[#DC2626]' : 'text-[#D97706]'
                        }`}
                      >
                        {p.stock} left
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Products & Inventory */}
      {activeTab === 'products' && (
        <div className="bg-white border border-[#E6E8EE] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#ECEEF3] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-sm w-full">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search SKU, product name, or category..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg outline-none focus:border-[#1E40AF]"
              />
            </div>
            <button
              type="button"
              onClick={handleOpenNewProduct}
              className="h-9 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>New Product</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F8FA] border-b border-[#ECEEF3] text-xs font-semibold text-[#525866]">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Price (₹)</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Collection</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F7]">
                {filteredProducts.map((product) => {
                  const qDraft = quickEdits[product.id];
                  return (
                    <tr key={product.id} className="hover:bg-[#F8F8FA]/60">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E6E8EE] shrink-0">
                            <StationeryVisual
                              imageUrl={product.imageUrl}
                              visualKey={product.visualKey}
                              alt={product.name}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#14171F] truncate max-w-[240px]">
                              {product.name}
                            </p>
                            <p className="text-xs font-mono-num text-[#64748B]">
                              {product.sku} · {product.brand}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525866] whitespace-nowrap">
                        {product.categoryName}
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min={1}
                          value={qDraft ? qDraft.price : String(product.price)}
                          onChange={(e) =>
                            setQuickEdits((prev) => ({
                              ...prev,
                              [product.id]: {
                                price: e.target.value,
                                stock: prev[product.id]?.stock ?? String(product.stock),
                              },
                            }))
                          }
                          aria-label={`Price for ${product.name}`}
                          className="w-24 h-8 px-2 font-mono-num text-xs bg-white border border-[#D8DCE5] rounded"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min={0}
                          value={qDraft ? qDraft.stock : String(product.stock)}
                          onChange={(e) =>
                            setQuickEdits((prev) => ({
                              ...prev,
                              [product.id]: {
                                price: prev[product.id]?.price ?? String(product.price),
                                stock: e.target.value,
                              },
                            }))
                          }
                          aria-label={`Stock for ${product.name}`}
                          className={`w-20 h-8 px-2 font-mono-num text-xs bg-white border rounded ${
                            product.stock <= 10 ? 'border-[#F59E0B] text-[#B45309]' : 'border-[#D8DCE5]'
                          }`}
                        />
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525866] capitalize whitespace-nowrap">
                        {product.sectionTag.replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {qDraft && (
                          <button
                            type="button"
                            onClick={() => handleQuickStockPriceSave(product)}
                            className="h-8 px-2.5 text-xs font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded cursor-pointer"
                          >
                            Save
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setEditingProduct(product)}
                          aria-label={`Edit ${product.name}`}
                          className="h-8 w-8 inline-flex items-center justify-center text-[#525866] hover:text-[#1E40AF] hover:bg-[#EEF2FF] rounded cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProduct(product.id)}
                          aria-label={`Delete ${product.name}`}
                          className="h-8 w-8 inline-flex items-center justify-center text-[#525866] hover:text-[#DC2626] hover:bg-[#FEF2F2] rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Categories */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingCategory({
                  id: '',
                  name: '',
                  slug: '',
                  description: '',
                  displayOrder: categories.length + 1,
                  visualKey: 'notebooks',
                })
              }
              className="h-10 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white border border-[#E6E8EE] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#64748B]">
                    <span className="font-mono-num">Order #{cat.displayOrder}</span>
                    <span className="font-mono-num">
                      {products.filter((p) => p.categoryId === cat.id).length} items
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#14171F]">{cat.name}</h3>
                  <p className="text-xs text-[#525866] leading-relaxed">{cat.description}</p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#F1F3F7]">
                  <button
                    type="button"
                    onClick={() => setEditingCategory(cat)}
                    className="h-8 px-3 text-xs font-medium text-[#14171F] bg-[#F4F5F8] hover:bg-[#E8EBF2] rounded-lg cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="h-8 px-3 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: Orders & Fulfillment */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOrderFilter('all')}
              className={`h-9 px-3.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                orderFilter === 'all'
                  ? 'bg-[#14171F] text-white border-[#14171F]'
                  : 'bg-white text-[#525866] border-[#E6E8EE]'
              }`}
            >
              All ({orders.length})
            </button>
            {ORDER_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderFilter(st)}
                className={`h-9 px-3.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                  orderFilter === st
                    ? 'bg-[#14171F] text-white border-[#14171F]'
                    : 'bg-white text-[#525866] border-[#E6E8EE]'
                }`}
              >
                {st} ({orders.filter((o) => o.orderStatus === st).length})
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E6E8EE] rounded-xl p-10 text-center text-sm text-[#64748B]">
              No customer orders match the selected filter yet.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#E6E8EE] rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono-num text-sm font-bold text-[#14171F]">
                          {order.orderNumber}
                        </span>
                        <span className="text-[#64748B]">·</span>
                        <span className="text-[#14171F] font-medium">{order.customerName}</span>
                        <span className="text-[#64748B]">({order.customerEmail})</span>
                      </div>
                      <p className="text-xs text-[#64748B]">
                        Phone: {order.customerPhone} · {order.shippingAddress}, {order.city} —{' '}
                        {order.postalCode}
                      </p>
                      <p className="text-xs text-[#525866]">
                        Method: {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Razorpay'} ·
                        Ref: <span className="font-mono-num">{order.paymentId || 'N/A'}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right mr-2">
                        <p className="text-xs text-[#64748B]">Total</p>
                        <p className="font-mono-num text-base font-bold text-[#14171F]">
                          ₹{order.totalAmount.toLocaleString('en-IN')}
                        </p>
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-[#64748B] mb-0.5">
                          Order Status
                        </label>
                        <select
                          value={order.orderStatus}
                          onChange={(e) =>
                            adminUpdateOrder(order.id, {
                              orderStatus: e.target.value as OrderStatus,
                              paymentStatus: order.paymentStatus,
                            })
                          }
                          className="h-9 px-2.5 text-xs font-medium bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-medium text-[#64748B] mb-0.5">
                          Payment
                        </label>
                        <select
                          value={order.paymentStatus}
                          onChange={(e) =>
                            adminUpdateOrder(order.id, {
                              orderStatus: order.orderStatus,
                              paymentStatus: e.target.value as PaymentStatus,
                            })
                          }
                          className="h-9 px-2.5 text-xs font-medium bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              {ps}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#F1F3F7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${order.id}-item-${idx}`}
                        className="p-2.5 bg-[#F8F8FA] rounded-lg flex justify-between gap-2"
                      >
                        <span className="text-[#14171F] truncate">
                          {item.quantity}× {item.name}
                        </span>
                        <span className="font-mono-num font-semibold text-[#14171F] shrink-0">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: Customers */}
      {activeTab === 'customers' && (
        <div className="bg-white border border-[#E6E8EE] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F8F8FA] border-b border-[#ECEEF3] text-xs font-semibold text-[#525866]">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4 text-right">Orders</th>
                  <th className="py-3 px-4 text-right">Total Spend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F7]">
                {customerSummary.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-[#64748B]">
                      Registered customers will appear here after signing in.
                    </td>
                  </tr>
                ) : (
                  customerSummary.map((cust) => (
                    <tr key={cust.uid} className="hover:bg-[#F8F8FA]/60">
                      <td className="py-3 px-4 font-semibold text-[#14171F]">
                        {cust.displayName}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525866]">{cust.email}</td>
                      <td className="py-3 px-4 font-mono-num text-xs text-[#525866]">
                        {cust.phone || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#525866]">{cust.city || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono-num">{cust.orderCount}</td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#14171F]">
                        ₹{cust.totalSpent.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: Coupons & Offers */}
      {activeTab === 'coupons' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingCoupon({
                  id: '',
                  code: '',
                  title: '',
                  description: '',
                  discountType: 'percent',
                  discountValue: 10,
                  minOrderAmount: 399,
                  maxDiscount: 200,
                  isActive: true,
                })
              }
              className="h-10 px-4 inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Coupon</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {coupons.map((coupon) => (
              <div
                key={coupon.id}
                className="bg-white border border-[#E6E8EE] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num text-base font-bold text-[#1E40AF]">
                      {coupon.code}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        coupon.isActive ? 'text-[#059669]' : 'text-[#64748B]'
                      }`}
                    >
                      {coupon.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#14171F]">{coupon.title}</h3>
                  <p className="text-xs text-[#525866]">{coupon.description}</p>
                  <p className="text-xs font-mono-num text-[#64748B]">
                    {coupon.discountType === 'percent'
                      ? `${coupon.discountValue}% off (up to ₹${coupon.maxDiscount})`
                      : `Flat ₹${coupon.discountValue} off`}{' '}
                    · Min ₹{coupon.minOrderAmount}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#F1F3F7]">
                  <button
                    type="button"
                    onClick={() => setEditingCoupon(coupon)}
                    className="h-8 px-3 text-xs font-medium text-[#14171F] bg-[#F4F5F8] hover:bg-[#E8EBF2] rounded-lg cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCoupon(coupon.id)}
                    className="h-8 px-3 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product Add/Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#E6E8EE] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-6 py-4 border-b border-[#ECEEF3] flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#14171F]">
                {products.some((p) => p.id === editingProduct.id) ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#525866] hover:text-[#14171F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProductForm} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingProduct.name || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => (p ? { ...p, name: e.target.value } : null))
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.sku || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => (p ? { ...p, sku: e.target.value } : null))
                    }
                    className="w-full h-10 px-3 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Brand *</label>
                  <input
                    type="text"
                    required
                    value={editingProduct.brand || ''}
                    onChange={(e) =>
                      setEditingProduct((p) => (p ? { ...p, brand: e.target.value } : null))
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Category *
                  </label>
                  <select
                    value={editingProduct.categoryId || ''}
                    onChange={(e) => {
                      const cat = categories.find((c) => c.id === e.target.value);
                      setEditingProduct((p) =>
                        p
                          ? {
                              ...p,
                              categoryId: e.target.value,
                              categoryName: cat?.name || p.categoryName,
                            }
                          : null
                      );
                    }}
                    className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Homepage Section
                  </label>
                  <select
                    value={editingProduct.sectionTag || 'standard'}
                    onChange={(e) =>
                      setEditingProduct((p) =>
                        p ? { ...p, sectionTag: e.target.value as SectionTag } : null
                      )
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  >
                    <option value="bestseller">Best Selling</option>
                    <option value="trending">Trending</option>
                    <option value="new_arrival">New Arrival</option>
                    <option value="special_offer">Special Offer</option>
                    <option value="recommended">Recommended</option>
                    <option value="standard">Standard Catalog</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingProduct.price ?? 0}
                    onChange={(e) =>
                      setEditingProduct((p) => (p ? { ...p, price: Number(e.target.value) } : null))
                    }
                    className="w-full h-10 px-3 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    MRP (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingProduct.mrp ?? 0}
                    onChange={(e) =>
                      setEditingProduct((p) => (p ? { ...p, mrp: Number(e.target.value) } : null))
                    }
                    className="w-full h-10 px-3 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingProduct.stock ?? 0}
                    onChange={(e) =>
                      setEditingProduct((p) => (p ? { ...p, stock: Number(e.target.value) } : null))
                    }
                    className="w-full h-10 px-3 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>

                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm text-[#14171F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.isActive !== false}
                      onChange={(e) =>
                        setEditingProduct((p) =>
                          p ? { ...p, isActive: e.target.checked } : null
                        )
                      }
                      className="rounded border-[#CBD5E1]"
                    />
                    <span>Visible on Storefront</span>
                  </label>
                </div>
              </div>

              {/* Image Upload & Picker */}
              <div className="space-y-2 pt-2 border-t border-[#ECEEF3]">
                <label className="block text-xs font-medium text-[#374151]">
                  Product Image (Upload or Select Preset)
                </label>
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <div className="w-32 aspect-[4/3] rounded-lg overflow-hidden bg-[#F3F4F6] border border-[#E6E8EE] shrink-0">
                    <StationeryVisual
                      imageUrl={editingProduct.imageUrl || STUDIO_IMAGE_PRESETS[0].url}
                      visualKey={editingProduct.visualKey}
                      alt={editingProduct.name || 'Product preview'}
                    />
                  </div>
                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="h-9 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E40AF] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingImage ? 'Uploading...' : 'Upload Image File'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleImageFileChange}
                          className="hidden"
                        />
                      </label>

                      <select
                        value={editingProduct.imageUrl || ''}
                        onChange={(e) =>
                          setEditingProduct((p) => (p ? { ...p, imageUrl: e.target.value } : null))
                        }
                        className="h-9 px-3 text-xs bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg flex-1 min-w-[180px]"
                      >
                        <option value="">Choose a Studio or Vector Preset...</option>
                        {STUDIO_IMAGE_PRESETS.map((preset) => (
                          <option key={preset.url} value={preset.url}>
                            {preset.label}
                          </option>
                        ))}
                        {VECTOR_PRESETS.map((preset) => (
                          <option key={preset.url} value={preset.url}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={editingProduct.imageUrl || ''}
                      onChange={(e) =>
                        setEditingProduct((p) => (p ? { ...p, imageUrl: e.target.value } : null))
                      }
                      placeholder="Or paste https:// image URL"
                      className="w-full h-9 px-3 text-xs font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct((p) => (p ? { ...p, description: e.target.value } : null))
                  }
                  className="w-full p-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="h-10 px-4 text-sm font-medium text-[#525866] bg-[#F4F5F8] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="h-10 px-5 text-sm font-semibold text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg cursor-pointer"
                >
                  {savingProduct ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E8EE] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#14171F]">
                {editingCategory.id ? 'Edit Category' : 'New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="text-[#525866] hover:text-[#14171F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCategoryForm} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={editingCategory.name || ''}
                  onChange={(e) =>
                    setEditingCategory((c) => (c ? { ...c, name: e.target.value } : null))
                  }
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingCategory.displayOrder ?? 1}
                    onChange={(e) =>
                      setEditingCategory((c) =>
                        c ? { ...c, displayOrder: Number(e.target.value) } : null
                      )
                    }
                    className="w-full h-10 px-3 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Icon</label>
                  <select
                    value={editingCategory.visualKey || 'notebooks'}
                    onChange={(e) =>
                      setEditingCategory((c) => (c ? { ...c, visualKey: e.target.value } : null))
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  >
                    <option value="notebooks">Notebooks</option>
                    <option value="writing">Writing</option>
                    <option value="geometry">Geometry</option>
                    <option value="art">Art &amp; Craft</option>
                    <option value="office">Office</option>
                    <option value="backpack">Accessories</option>
                    <option value="printerink">Printer</option>
                    <option value="giftbox">Gifts &amp; Kits</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={editingCategory.description || ''}
                  onChange={(e) =>
                    setEditingCategory((c) => (c ? { ...c, description: e.target.value } : null))
                  }
                  className="w-full p-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="h-9 px-4 text-xs font-medium text-[#525866] bg-[#F4F5F8] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCategory}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#1E40AF] rounded-lg cursor-pointer"
                >
                  {savingCategory ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coupon Modal */}
      {editingCoupon && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E8EE] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#14171F]">
                {editingCoupon.id ? 'Edit Coupon' : 'Create Coupon'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="text-[#525866] hover:text-[#14171F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveCouponForm} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingCoupon.code || ''}
                    onChange={(e) =>
                      setEditingCoupon((c) =>
                        c ? { ...c, code: e.target.value.toUpperCase() } : null
                      )
                    }
                    placeholder="BACK2SCHOOL"
                    className="w-full h-10 px-3 text-sm font-mono-num uppercase bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Type</label>
                  <select
                    value={editingCoupon.discountType || 'percent'}
                    onChange={(e) =>
                      setEditingCoupon((c) =>
                        c ? { ...c, discountType: e.target.value as 'percent' | 'flat' } : null
                      )
                    }
                    className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={editingCoupon.title || ''}
                  onChange={(e) =>
                    setEditingCoupon((c) => (c ? { ...c, title: e.target.value } : null))
                  }
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Value</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingCoupon.discountValue ?? 10}
                    onChange={(e) =>
                      setEditingCoupon((c) =>
                        c ? { ...c, discountValue: Number(e.target.value) } : null
                      )
                    }
                    className="w-full h-10 px-2.5 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Min Order</label>
                  <input
                    type="number"
                    min={0}
                    value={editingCoupon.minOrderAmount ?? 0}
                    onChange={(e) =>
                      setEditingCoupon((c) =>
                        c ? { ...c, minOrderAmount: Number(e.target.value) } : null
                      )
                    }
                    className="w-full h-10 px-2.5 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#374151] mb-1">Max Cap</label>
                  <input
                    type="number"
                    min={0}
                    value={editingCoupon.maxDiscount ?? 200}
                    onChange={(e) =>
                      setEditingCoupon((c) =>
                        c ? { ...c, maxDiscount: Number(e.target.value) } : null
                      )
                    }
                    className="w-full h-10 px-2.5 text-sm font-mono-num bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={editingCoupon.description || ''}
                  onChange={(e) =>
                    setEditingCoupon((c) => (c ? { ...c, description: e.target.value } : null))
                  }
                  className="w-full h-10 px-3 text-sm bg-[#F8F8FA] border border-[#D8DCE5] rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-[#14171F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCoupon.isActive !== false}
                  onChange={(e) =>
                    setEditingCoupon((c) => (c ? { ...c, isActive: e.target.checked } : null))
                  }
                />
                <span>Coupon is active for checkout</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCoupon(null)}
                  className="h-9 px-4 text-xs font-medium text-[#525866] bg-[#F4F5F8] rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCoupon}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#1E40AF] rounded-lg cursor-pointer"
                >
                  {savingCoupon ? 'Saving...' : 'Save Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
