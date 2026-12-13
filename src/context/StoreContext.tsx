import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase.ts';
import {
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_PRODUCTS,
} from '../data/seedCatalog.ts';
import type {
  CartItem,
  Category,
  Coupon,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Review,
  UserProfile,
} from '../types.ts';

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  isAdmin: boolean;
  userProfile: UserProfile | null;
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  orders: Order[];
  allUsers: UserProfile[];
  reviews: Review[];
  isCatalogSeeded: boolean;
  catalogLoading: boolean;
  cart: CartItem[];
  wishlist: string[];
  toastMessage: { text: string; type: 'success' | 'error' | 'info' } | null;
  clearToast: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => Promise<void>;
  updateUserProfile: (data: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'defaultAddress' | 'city' | 'postalCode'>>) => Promise<void>;
  placeOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    city: string;
    postalCode: string;
    couponCode: string;
    discountAmount: number;
    shippingFee: number;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
    paymentId: string;
  }) => Promise<Order>;
  cancelOrder: (orderId: string) => Promise<void>;
  submitReview: (productId: string, rating: number, comment: string) => Promise<void>;
  seedCatalogNow: () => Promise<void>;
  saveCategory: (category: Omit<Category, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveProduct: (product: Omit<Product, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  saveCoupon: (coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;
  adminUpdateOrder: (orderId: string, updates: { orderStatus: OrderStatus; paymentStatus: PaymentStatus; paymentId?: string }) => Promise<void>;
  uploadProductImage: (file: File) => Promise<string>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'papercraft_cart_v1';

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [guestWishlist, setGuestWishlist] = useState<string[]>([]);

  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [dbCoupons, setDbCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage parse failure
    }
    return [];
  });

  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage({ text, type });
  };

  const clearToast = () => setToastMessage(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage write failure
    }
  }, [cart]);

  const isBootstrappedAdmin = Boolean(
    user && user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL
  );
  const isAdmin = isBootstrappedAdmin || hasAdminDoc;

  // 1. Auth State Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (currentUser && currentUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
          setHasAdminDoc(adminSnap.exists());
        } catch {
          setHasAdminDoc(false);
        }

        // Upsert user profile safely
        const userRef = doc(db, 'users', currentUser.uid);
        try {
          const existingSnap = await getDoc(userRef);
          if (!existingSnap.exists()) {
            await setDoc(userRef, {
              uid: currentUser.uid,
              displayName: currentUser.displayName || currentUser.email?.split('@')[0] || 'Customer',
              email: currentUser.email || '',
              phone: '',
              defaultAddress: '',
              city: '',
              postalCode: '',
              wishlist: guestWishlist,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Profile sync skipped:', err);
        }
      } else {
        setHasAdminDoc(false);
        setUserProfile(null);
      }
    });
    return () => unsub();
  }, []);

  // 2. Public Catalog Subscriptions (Categories, Products, Coupons, Reviews)
  useEffect(() => {
    const unsubCategories = onSnapshot(
      query(collection(db, 'categories'), orderBy('displayOrder', 'asc')),
      (snap) => {
        setDbCategories(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
    );

    const unsubProducts = onSnapshot(
      collection(db, 'products'),
      (snap) => {
        setDbProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
        setCatalogLoading(false);
      },
      (err) => {
        setCatalogLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'products');
      }
    );

    const unsubCoupons = onSnapshot(
      collection(db, 'coupons'),
      (snap) => {
        setDbCoupons(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'coupons')
    );

    const unsubReviews = onSnapshot(
      collection(db, 'reviews'),
      (snap) => {
        setReviews(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
    );

    return () => {
      unsubCategories();
      unsubProducts();
      unsubCoupons();
      unsubReviews();
    };
  }, []);

  // 3. User Profile Subscription
  useEffect(() => {
    if (!user) return;
    const unsub = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`)
    );
    return () => unsub();
  }, [user]);

  // 4. Orders & Customers Subscriptions (Authenticated)
  useEffect(() => {
    if (!user) {
      setOrders([]);
      setAllUsers([]);
      return;
    }

    const ordersQuery = isBootstrappedAdmin
      ? query(collection(db, 'orders'))
      : query(collection(db, 'orders'), where('userId', '==', user.uid));

    const unsubOrders = onSnapshot(
      ordersQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
        list.sort((a, b) => {
          const tA = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          const tB = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
          return tB - tA;
        });
        setOrders(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'orders')
    );

    let unsubUsers = () => {};
    if (isBootstrappedAdmin) {
      unsubUsers = onSnapshot(
        collection(db, 'users'),
        (snap) => {
          setAllUsers(snap.docs.map((d) => d.data() as UserProfile));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      );
    }

    return () => {
      unsubOrders();
      unsubUsers();
    };
  }, [user, isBootstrappedAdmin]);

  // 5. Auto-seed Firestore when Admin logs in and catalog is empty
  const seedCatalogNow = async () => {
    if (!isAdmin) {
      throw new Error('Only shop administrators can seed the store catalog.');
    }
    try {
      const batch = writeBatch(db);
      for (const cat of SEED_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), {
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          displayOrder: cat.displayOrder,
          visualKey: cat.visualKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of SEED_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), {
          name: prod.name,
          sku: prod.sku,
          categoryId: prod.categoryId,
          categoryName: prod.categoryName,
          description: prod.description,
          price: prod.price,
          mrp: prod.mrp,
          stock: prod.stock,
          imageUrl: prod.imageUrl,
          visualKey: prod.visualKey || 'notebooks',
          brand: prod.brand,
          sectionTag: prod.sectionTag,
          rating: prod.rating,
          reviewCount: prod.reviewCount,
          isActive: prod.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const coup of SEED_COUPONS) {
        batch.set(doc(db, 'coupons', coup.id), {
          code: coup.code,
          title: coup.title,
          description: coup.description,
          discountType: coup.discountType,
          discountValue: coup.discountValue,
          minOrderAmount: coup.minOrderAmount,
          maxDiscount: coup.maxDiscount,
          isActive: coup.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast('Stationery catalog initialized in database.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'products');
    }
  };

  useEffect(() => {
    if (isAdmin && !catalogLoading && dbProducts.length === 0 && dbCategories.length === 0) {
      seedCatalogNow().catch((err) => console.error('Auto-seed failed:', err));
      return;
    }

    if (
      isAdmin &&
      !catalogLoading &&
      dbProducts.length > 0 &&
      !localStorage.getItem('papercraft_v2_products_synced')
    ) {
      const existingIds = new Set(dbProducts.map((p) => p.id));
      const missing = SEED_PRODUCTS.filter((p) => !existingIds.has(p.id));
      const imageUpgrades = SEED_PRODUCTS.filter((p) => {
        const current = dbProducts.find((d) => d.id === p.id);
        return current && current.imageUrl.startsWith('svg:') && !p.imageUrl.startsWith('svg:');
      });

      if (missing.length > 0 || imageUpgrades.length > 0) {
        const batch = writeBatch(db);
        for (const prod of missing) {
          batch.set(doc(db, 'products', prod.id), {
            name: prod.name,
            sku: prod.sku,
            categoryId: prod.categoryId,
            categoryName: prod.categoryName,
            description: prod.description,
            price: prod.price,
            mrp: prod.mrp,
            stock: prod.stock,
            imageUrl: prod.imageUrl,
            visualKey: prod.visualKey || 'notebooks',
            brand: prod.brand,
            sectionTag: prod.sectionTag,
            rating: prod.rating,
            reviewCount: prod.reviewCount,
            isActive: prod.isActive,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const prod of imageUpgrades) {
          batch.update(doc(db, 'products', prod.id), {
            imageUrl: prod.imageUrl,
            updatedAt: serverTimestamp(),
          });
        }
        batch
          .commit()
          .then(() => {
            localStorage.setItem('papercraft_v2_products_synced', '1');
            showToast(`Catalog updated with ${missing.length} new products.`, 'success');
          })
          .catch((err) => console.error('Catalog v2 sync failed:', err));
      } else {
        localStorage.setItem('papercraft_v2_products_synced', '1');
      }
    }
  }, [isAdmin, catalogLoading, dbProducts, dbCategories.length]);

  const isCatalogSeeded = dbProducts.length > 0;
  const categories = dbCategories.length > 0 ? dbCategories : SEED_CATEGORIES;
  const products = useMemo(
    () => (dbProducts.length > 0 ? dbProducts : SEED_PRODUCTS),
    [dbProducts]
  );
  const coupons = dbCoupons.length > 0 ? dbCoupons : SEED_COUPONS;

  const wishlist = userProfile?.wishlist ?? guestWishlist;

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in successfully.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      showToast(msg, 'error');
    }
  };

  const logout = async () => {
    await signOut(auth);
    showToast('Signed out.', 'info');
  };

  const addToCart = (product: Product, quantity = 1) => {
    if (product.stock <= 0) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((item) =>
          item.productId === product.id
            ? { ...item, quantity: nextQty, price: product.price, mrp: product.mrp, maxStock: product.stock }
            : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          mrp: product.mrp,
          imageUrl: product.imageUrl,
          visualKey: product.visualKey,
          categoryName: product.categoryName,
          quantity: Math.min(product.stock, quantity),
          maxStock: product.stock,
        },
      ];
    });
    showToast(`Added "${product.name}" to cart.`, 'success');
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId
          ? { ...item, quantity: Math.min(item.maxStock, quantity) }
          : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => setCart([]);

  const toggleWishlist = async (productId: string) => {
    const nextList = wishlist.includes(productId)
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];

    if (!user) {
      setGuestWishlist(nextList);
      showToast(
        wishlist.includes(productId) ? 'Removed from wishlist.' : 'Saved to wishlist.',
        'info'
      );
      return;
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        wishlist: nextList,
        updatedAt: serverTimestamp(),
      });
      showToast(
        wishlist.includes(productId) ? 'Removed from wishlist.' : 'Saved to wishlist.',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const updateUserProfile: StoreContextValue['updateUserProfile'] = async (data) => {
    if (!user) throw new Error('Sign in to update profile.');
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        ...data,
        updatedAt: serverTimestamp(),
      });
      showToast('Shipping profile saved.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const placeOrder: StoreContextValue['placeOrder'] = async (payload) => {
    if (!user) throw new Error('Please sign in to place an order.');
    if (cart.length === 0) throw new Error('Your cart is empty.');

    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalAmount = Math.max(1, subtotal - payload.discountAmount + payload.shippingFee);
    const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const orderNumber = `ORD-${String(Date.now()).slice(-6)}`;

    const orderDoc = {
      orderNumber,
      userId: user.uid,
      customerName: payload.customerName.trim(),
      customerEmail: payload.customerEmail.trim(),
      customerPhone: payload.customerPhone.trim(),
      shippingAddress: payload.shippingAddress.trim(),
      city: payload.city.trim(),
      postalCode: payload.postalCode.trim(),
      items: cart.map((item) => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        imageUrl: item.imageUrl,
      })),
      subtotal,
      discountAmount: payload.discountAmount,
      couponCode: payload.couponCode || '',
      shippingFee: payload.shippingFee,
      totalAmount,
      paymentMethod: payload.paymentMethod,
      paymentStatus: payload.paymentStatus,
      paymentId: payload.paymentId || '',
      orderStatus: 'Placed' as OrderStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await runTransaction(db, async (transaction) => {
        if (isCatalogSeeded) {
          for (const item of cart) {
            const prodRef = doc(db, 'products', item.productId);
            const prodSnap = await transaction.get(prodRef);
            if (!prodSnap.exists()) {
              throw new Error(`Product "${item.name}" is no longer available.`);
            }
            const currentStock = Number(prodSnap.data().stock ?? 0);
            if (currentStock < item.quantity) {
              throw new Error(`Only ${currentStock} units left for "${item.name}".`);
            }
            transaction.update(prodRef, {
              stock: currentStock - item.quantity,
              updatedAt: serverTimestamp(),
            });
          }
        }
        transaction.set(doc(db, 'orders', orderId), orderDoc);
      });

      clearCart();
      showToast(`Order ${orderNumber} placed successfully.`, 'success');
      return {
        id: orderId,
        ...orderDoc,
      };
    } catch (err) {
      if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
      }
      throw err;
    }
  };

  const cancelOrder = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        orderStatus: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      showToast('Order cancelled.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const submitReview = async (productId: string, rating: number, comment: string) => {
    if (!user) throw new Error('Please sign in to submit a review.');
    const reviewId = `rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        productId,
        userId: user.uid,
        authorName: userProfile?.displayName || user.displayName || 'Verified Buyer',
        rating: Math.round(Math.min(5, Math.max(1, rating))),
        comment: comment.trim(),
        createdAt: serverTimestamp(),
      });
      showToast('Thank you for reviewing this item.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reviews/${reviewId}`);
    }
  };

  // --- Admin Mutations ---
  const saveCategory: StoreContextValue['saveCategory'] = async (category) => {
    const cleanId = category.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    const ref = doc(db, 'categories', cleanId);
    try {
      const existing = await getDoc(ref);
      if (existing.exists()) {
        await updateDoc(ref, {
          name: category.name.trim(),
          slug: category.slug.trim().toLowerCase(),
          description: category.description.trim(),
          displayOrder: Number(category.displayOrder),
          visualKey: category.visualKey,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          name: category.name.trim(),
          slug: category.slug.trim().toLowerCase(),
          description: category.description.trim(),
          displayOrder: Number(category.displayOrder),
          visualKey: category.visualKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      showToast(`Category "${category.name}" saved.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `categories/${cleanId}`);
    }
  };

  const deleteCategory = async (categoryId: string) => {
    try {
      await deleteDoc(doc(db, 'categories', categoryId));
      showToast('Category deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
    }
  };

  const saveProduct: StoreContextValue['saveProduct'] = async (product) => {
    const cleanId = product.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    const ref = doc(db, 'products', cleanId);
    try {
      const existing = await getDoc(ref);
      const payload = {
        name: product.name.trim(),
        sku: product.sku.trim().toUpperCase(),
        categoryId: product.categoryId,
        categoryName: product.categoryName,
        description: product.description.trim(),
        price: Number(product.price),
        mrp: Math.max(Number(product.price), Number(product.mrp)),
        stock: Math.max(0, Math.round(Number(product.stock))),
        imageUrl: product.imageUrl.trim(),
        visualKey: product.visualKey || 'notebooks',
        brand: product.brand.trim(),
        sectionTag: product.sectionTag,
        rating: Number(product.rating || 4.8),
        reviewCount: Math.max(0, Math.round(Number(product.reviewCount || 0))),
        isActive: Boolean(product.isActive),
        updatedAt: serverTimestamp(),
      };
      if (existing.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      showToast(`Product "${product.name}" saved.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `products/${cleanId}`);
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      await deleteDoc(doc(db, 'products', productId));
      showToast('Product deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${productId}`);
    }
  };

  const saveCoupon: StoreContextValue['saveCoupon'] = async (coupon) => {
    const cleanId = coupon.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    const ref = doc(db, 'coupons', cleanId);
    try {
      const existing = await getDoc(ref);
      const payload = {
        code: coupon.code.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''),
        title: coupon.title.trim(),
        description: coupon.description.trim(),
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        minOrderAmount: Math.max(0, Number(coupon.minOrderAmount)),
        maxDiscount: Math.max(0, Number(coupon.maxDiscount)),
        isActive: Boolean(coupon.isActive),
        updatedAt: serverTimestamp(),
      };
      if (existing.exists()) {
        await updateDoc(ref, payload);
      } else {
        await setDoc(ref, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      showToast(`Coupon ${payload.code} saved.`, 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `coupons/${cleanId}`);
    }
  };

  const deleteCoupon = async (couponId: string) => {
    try {
      await deleteDoc(doc(db, 'coupons', couponId));
      showToast('Coupon deleted.', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `coupons/${couponId}`);
    }
  };

  const adminUpdateOrder: StoreContextValue['adminUpdateOrder'] = async (orderId, updates) => {
    try {
      const payload: Record<string, unknown> = {
        orderStatus: updates.orderStatus,
        paymentStatus: updates.paymentStatus,
        updatedAt: serverTimestamp(),
      };
      if (updates.paymentId !== undefined) {
        payload.paymentId = updates.paymentId;
      }
      await updateDoc(doc(db, 'orders', orderId), payload);
      showToast('Order status updated.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const uploadProductImage = async (file: File): Promise<string> => {
    if (!user) throw new Error('Sign in as admin to upload images.');
    const token = await user.getIdToken();
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
    const res = await fetch('/api/uploads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        imageBase64: base64,
        mimeType: file.type,
      }),
    });
    const data = (await res.json()) as { imageUrl?: string; error?: string };
    if (!res.ok || !data.imageUrl) {
      throw new Error(data.error || 'Image upload failed.');
    }
    return data.imageUrl;
  };

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        isAdmin,
        userProfile,
        categories,
        products,
        coupons,
        orders,
        allUsers,
        reviews,
        isCatalogSeeded,
        catalogLoading,
        cart,
        wishlist,
        toastMessage,
        clearToast,
        showToast,
        signInWithGoogle,
        logout,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        updateUserProfile,
        placeOrder,
        cancelOrder,
        submitReview,
        seedCatalogNow,
        saveCategory,
        deleteCategory,
        saveProduct,
        deleteProduct,
        saveCoupon,
        deleteCoupon,
        adminUpdateOrder,
        uploadProductImage,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
