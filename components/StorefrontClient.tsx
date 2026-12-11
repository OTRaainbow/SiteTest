'use client';

import React, { useState, useMemo, useEffect, useSyncExternalStore } from 'react';
import { TopNotificationBar } from '@/components/TopNotificationBar';
import { Header } from '@/components/Header';
import { DemoSwitcher } from '@/components/DemoSwitcher';
import { ClassicHomeHero } from '@/components/ClassicHomeHero';
import { CategoriesBento } from '@/components/CategoriesBento';
import { ModernBrandHero } from '@/components/ModernBrandHero';
import { DecorativeInteriorHero } from '@/components/DecorativeInteriorHero';
import { SingleProductFeatureHero } from '@/components/SingleProductFeatureHero';
import { ProductCard } from '@/components/ProductCard';
import { RalStudioSection } from '@/components/RalStudioSection';
import { CartDrawer, CartItem } from '@/components/CartDrawer';
import { QuickViewModal } from '@/components/QuickViewModal';
import { ColorTintPicker } from '@/components/ColorTintPicker';
import { AuthModal } from '@/components/AuthModal';
import { WordPressCodeModal } from '@/components/WordPressCodeModal';
import { Footer } from '@/components/Footer';
import type { Product, StorefrontPayload } from '@/types/cms';
import { ArrowUpDown } from 'lucide-react';

const subscribeTheme = (callback: () => void) => {
  window.addEventListener('storage', callback);
  window.addEventListener('molino-theme-change', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('molino-theme-change', callback);
  };
};

const getThemeSnapshot = () =>
  window.localStorage.getItem('molino-theme') === 'dark';

const getServerThemeSnapshot = () => false;

interface StorefrontClientProps {
  initialData: StorefrontPayload;
}

export const StorefrontClient: React.FC<StorefrontClientProps> = ({
  initialData,
}) => {
  const [storeData, setStoreData] = useState<StorefrontPayload>(initialData);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const seeded: CartItem[] = [];
    if (initialData.products[0]) {
      seeded.push({
        product: initialData.products[0],
        quantity: 1,
        selectedColor: initialData.products[0].colors[0]?.name,
      });
    }
    if (initialData.products[4]) {
      seeded.push({
        product: initialData.products[4],
        quantity: 1,
        selectedColor: initialData.products[4].colors[0]?.name,
      });
    }
    return seeded;
  });

  // Keep client synchronized with latest /api/storefront changes when returning from /admin
  useEffect(() => {
    let active = true;
    fetch('/api/storefront', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StorefrontPayload | null) => {
        if (active && data && data.config && Array.isArray(data.products)) {
          setStoreData(data);
          setCartItems((prev) =>
            prev
              .map((item) => {
                const latest = data.products.find(
                  (p) => p.id === item.product.id
                );
                return latest ? { ...item, product: latest } : null;
              })
              .filter((item): item is CartItem => item !== null)
          );
        }
      })
      .catch(() => {
        // Keep initialData on network error
      });
    return () => {
      active = false;
    };
  }, []);

  const { config, products } = storeData;

  useEffect(() => {
    if (config.brand.browserTitle) {
      document.title = config.brand.browserTitle;
    }
  }, [config.brand.browserTitle]);

  const isDark = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const handleToggleTheme = () => {
    const next = !isDark;
    window.localStorage.setItem('molino-theme', next ? 'dark' : 'light');
    window.dispatchEvent(new Event('molino-theme-change'));
  };

  const [activeDemo, setActiveDemo] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<
    'default' | 'price-asc' | 'price-desc' | 'rating'
  >('default');

  const [wishlistIds, setWishlistIds] = useState<number[]>([1, 3]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((product) => {
        const matchesSearch =
          !q ||
          product.title.toLowerCase().includes(q) ||
          product.description.toLowerCase().includes(q) ||
          product.category.toLowerCase().includes(q) ||
          product.sku.toLowerCase().includes(q);
        const matchesCategory =
          selectedCategory === 'all' || product.categorySlug === selectedCategory;
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        return 0;
      });
  }, [products, searchQuery, selectedCategory, sortBy]);

  const featuredProduct = useMemo(() => {
    return (
      products.find((p) => p.id === config.heroes.featuredProductId) ||
      products[0]
    );
  }, [products, config.heroes.featuredProductId]);

  const handleAddToCart = (
    product: Product,
    selectedColorName?: string,
    qty = 1
  ) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                quantity: item.quantity + qty,
                selectedColor: selectedColorName || item.selectedColor,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          product,
          quantity: qty,
          selectedColor: selectedColorName || product.colors[0]?.name,
        },
      ];
    });
  };

  const handleUpdateQuantity = (productId: number, newQty: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity: newQty } : item
      )
    );
  };

  const handleRemoveItem = (productId: number) => {
    setCartItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleToggleWishlist = (product: Product) => {
    setWishlistIds((prev) =>
      prev.includes(product.id)
        ? prev.filter((id) => id !== product.id)
        : [...prev, product.id]
    );
  };

  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
      {/* 1. Slim Dismissible Announcement Strip */}
      <TopNotificationBar
        announcement={config.announcement}
        contactPhone={config.brand.contactPhone}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* 2. Unified 3-Zone Top Bar */}
      <Header
        brand={config.brand}
        categories={config.categories}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedCategory={selectedCategory}
        onCategorySelect={(catId) => setSelectedCategory(catId)}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenCodeModal={() => setIsCodeModalOpen(true)}
        onOpenColorPicker={() => setIsColorPickerOpen(true)}
        onOpenAuth={() => setIsAuthOpen(true)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1">
        {/* Section 1: Editorial Architectural Hero Showcase */}
        <section className="pt-6 pb-12 max-w-[1280px] mx-auto px-4 sm:px-6">
          <DemoSwitcher
            activeDemo={activeDemo}
            onSelectDemo={(id) => setActiveDemo(id)}
            onOpenCodeModal={() => setIsCodeModalOpen(true)}
          />

          {activeDemo === 1 && (
            <ClassicHomeHero
              slides={config.heroes.classicSlides}
              categories={config.categories}
              contactPhone={config.brand.contactPhone}
              selectedCategory={selectedCategory}
              onCategorySelect={(catId) => setSelectedCategory(catId)}
              onOpenColorPicker={() => setIsColorPickerOpen(true)}
            />
          )}

          {activeDemo === 2 && (
            <CategoriesBento
              items={config.heroes.bentoItems}
              onCategorySelect={(catId) => setSelectedCategory(catId)}
            />
          )}

          {activeDemo === 3 && (
            <ModernBrandHero
              modernHero={config.heroes.modernHero}
              onCategorySelect={(catId) => setSelectedCategory(catId)}
            />
          )}

          {activeDemo === 4 && (
            <DecorativeInteriorHero
              decorativeHero={config.heroes.decorativeHero}
              onCategorySelect={(catId) => setSelectedCategory(catId)}
              onOpenColorPicker={() => setIsColorPickerOpen(true)}
            />
          )}

          {activeDemo === 5 && featuredProduct && (
            <SingleProductFeatureHero
              product={featuredProduct}
              onAddToCart={(p) => handleAddToCart(p)}
              onQuickView={(p) => setQuickViewProduct(p)}
            />
          )}
        </section>

        {/* Section 2: Featured Paint Catalog (WooCommerce Compatible Grid) */}
        <section
          id="products-section"
          className="py-10 sm:py-14 border-t border-[var(--hairline)] max-w-[1280px] mx-auto px-4 sm:px-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6 sm:mb-8">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[var(--accent)]">
                گالری محصولات تخصصی {config.brand.siteName}
              </p>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[var(--ink)]">
                کلکسیون رنگ‌ها و ابزارهای اجرایی
              </h2>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-3 text-xs">
              <span className="text-[var(--ink-muted)] tabular-nums">
                نمایش {filteredProducts.length.toLocaleString('fa-IR')} محصول
              </span>

              <div className="flex items-center gap-1.5 border border-[var(--hairline)] rounded-lg px-3 min-h-[42px] bg-[var(--surface)]">
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'default' | 'price-asc' | 'price-desc' | 'rating'
                    )
                  }
                  aria-label="مرتب‌سازی محصولات"
                  className="bg-transparent text-xs text-[var(--ink)] outline-hidden cursor-pointer py-2"
                >
                  <option value="default">مرتب‌سازی پیش‌فرض</option>
                  <option value="price-asc">ارزان‌ترین قیمت</option>
                  <option value="price-desc">گران‌ترین قیمت</option>
                  <option value="rating">بالاترین امتیاز</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8 sm:mb-10">
            <div
              role="tablist"
              aria-label="فیلتر دسته‌بندی محصولات"
              className="flex items-center gap-1 p-1 bg-[var(--pedestal)] rounded-lg border border-[var(--hairline)] overflow-x-auto no-scrollbar flex-nowrap max-w-full"
            >
              {config.categories.slice(0, 8).map((cat) => {
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-2xs'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>

            {(selectedCategory !== 'all' || searchQuery.trim() !== '') && (
              <button
                onClick={() => {
                  setSelectedCategory('all');
                  setSearchQuery('');
                }}
                className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap self-start sm:self-auto min-h-[36px]"
              >
                نمایش همه محصولات
              </button>
            )}
          </div>

          <div className="woocommerce">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-14 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl space-y-3">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  محصولی مطابق با فیلتر انتخابی یافت نشد.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="text-xs text-[var(--accent)] font-semibold hover:underline cursor-pointer min-h-[44px] px-4"
                >
                  پاکسازی فیلترها و نمایش کل کاتالوگ
                </button>
              </div>
            ) : (
              <ul className="products grid grid-cols-2 md:grid-cols-3 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-10 lg:gap-x-8 lg:gap-y-12 list-none p-0 m-0">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={handleAddToCart}
                    onQuickView={(p) => setQuickViewProduct(p)}
                    onToggleWishlist={handleToggleWishlist}
                    isWishlisted={wishlistIds.includes(product.id)}
                  />
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Section 3: Architectural Studio Tools (Paint Calculator + RAL Studio) */}
        <RalStudioSection
          palettes={config.ralPalettes}
          onSelectCategory={(catId) => setSelectedCategory(catId)}
          onOpenColorPicker={() => setIsColorPickerOpen(true)}
          onOpenCodeModal={() => setIsCodeModalOpen(true)}
        />
      </main>

      {/* Section 4: Editorial Footer */}
      <Footer
        brand={config.brand}
        footer={config.footer}
        categories={config.categories}
        onCategorySelect={(catId) => setSelectedCategory(catId)}
        onOpenColorPicker={() => setIsColorPickerOpen(true)}
        onOpenCodeModal={() => setIsCodeModalOpen(true)}
      />

      {/* Interactive Modals & Slide-Over Drawers */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      <QuickViewModal
        key={quickViewProduct?.id ?? 'closed'}
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <ColorTintPicker
        isOpen={isColorPickerOpen}
        onClose={() => setIsColorPickerOpen(false)}
        palettes={config.ralPalettes}
        onSelectColorForCatalog={() => setSelectedCategory('architectural-paint')}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <WordPressCodeModal
        isOpen={isCodeModalOpen}
        onClose={() => setIsCodeModalOpen(false)}
      />
    </div>
  );
};
