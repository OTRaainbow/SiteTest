'use client';

import React, { useState, useMemo, useEffect, useSyncExternalStore } from 'react';
import Link from 'next/link';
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
import { SupportTicketModal } from '@/components/SupportTicketModal';
import { Footer } from '@/components/Footer';
import type { Product, StorefrontPayload } from '@/types/cms';
import { ArrowUpDown, Tag, ArrowLeft, Wrench, DatabaseZap, RefreshCw, PackageOpen } from 'lucide-react';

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

  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const refreshStorefront = (trackVisit = false) => {
    fetch(`/api/storefront${trackVisit ? '?track=1' : ''}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StorefrontPayload | null) => {
        if (data && data.config && Array.isArray(data.products)) {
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
      .catch(() => null);
  };

  useEffect(() => {
    refreshStorefront(true);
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

  const [wishlistIds, setWishlistIds] = useState<number[]>([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [suggestedCoupon, setSuggestedCoupon] = useState<string | undefined>(undefined);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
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
          product.sku.toLowerCase().includes(q) ||
          (product.tags || []).some((t) => t.toLowerCase().includes(q));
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

  if (!storeData.dbConnected) {
    return (
      <div id="top" className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
        <Header
          brand={config.brand}
          categories={config.categories}
          navigation={config.navigation}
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
          onOpenSupport={() => setIsSupportOpen(true)}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
        />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[var(--surface)] border border-red-500/30 rounded-2xl p-8 text-center space-y-5">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center mx-auto text-red-600 dark:text-red-400">
              <DatabaseZap className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold text-red-600 dark:text-red-400">
                خطای اتصال به پایگاه داده
              </p>
              <h1 className="text-xl font-extrabold">{config.brand.siteName}</h1>
              <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
                {storeData.dbError ||
                  'ارتباط فروشگاه با پایگاه داده برقرار نیست. هیچ داده نمایشی جایگزین نمایش داده نمی‌شود.'}
              </p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => refreshStorefront(false)}
                className="min-h-[42px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>تلاش مجدد اتصال</span>
              </button>
              <Link
                href="/admin"
                className="min-h-[42px] px-5 rounded-lg border border-[var(--hairline)] bg-[var(--pedestal)] font-semibold inline-flex items-center gap-2 hover:bg-[var(--canvas)]"
              >
                <span>ورود به پنل مدیریت و بررسی اتصال</span>
              </Link>
            </div>
          </div>
        </main>
        <Footer
          brand={config.brand}
          footer={config.footer}
          categories={config.categories}
          navigation={config.navigation}
          onCategorySelect={(catId) => setSelectedCategory(catId)}
          onOpenColorPicker={() => setIsColorPickerOpen(true)}
          onOpenCodeModal={() => setIsCodeModalOpen(true)}
          onOpenSupport={() => setIsSupportOpen(true)}
        />
      </div>
    );
  }

  if (config.storeSettings?.maintenanceMode) {
    return (
      <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--hairline)] rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-[var(--pedestal)] border border-[var(--hairline)] flex items-center justify-center mx-auto text-[var(--accent)]">
            <Wrench className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold">{config.brand.siteName}</h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
            فروشگاه در حال به‌روزرسانی و انبارگردانی سیستمی است. لطفاً دقایقی دیگر مجدداً مراجعه فرمایید.
          </p>
          <div className="pt-2 flex items-center justify-center gap-3 text-xs">
            {config.brand.contactPhone && (
              <span dir="ltr" className="font-mono-tech text-[var(--ink-muted)]">
                {config.brand.contactPhone}
              </span>
            )}
            <Link href="/admin" className="text-[var(--accent)] font-semibold hover:underline">
              ورود مدیران
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const marketing = config.marketing;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
      <TopNotificationBar
        announcement={config.announcement}
        contactPhone={config.brand.contactPhone}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      <Header
        brand={config.brand}
        categories={config.categories}
        navigation={config.navigation}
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
        onOpenSupport={() => setIsSupportOpen(true)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1">
        <section className="pt-6 pb-12 max-w-[1280px] mx-auto px-4 sm:px-6">
          <DemoSwitcher
            activeDemo={activeDemo}
            onSelectDemo={(id) => setActiveDemo(id)}
            onOpenCodeModal={() => setIsCodeModalOpen(true)}
          />

          {activeDemo === 1 && (
            <ClassicHomeHero
              brandName={config.brand.siteName}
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
              categories={config.categories}
              onCategorySelect={(catId) => setSelectedCategory(catId)}
            />
          )}

          {activeDemo === 3 && (
            <ModernBrandHero
              brandName={config.brand.siteName}
              modernHero={config.heroes.modernHero}
              onCategorySelect={(catId) => setSelectedCategory(catId)}
            />
          )}

          {activeDemo === 4 && (
            <DecorativeInteriorHero
              brandName={config.brand.siteName}
              decorativeHero={config.heroes.decorativeHero}
              onCategorySelect={(catId) => setSelectedCategory(catId)}
              onOpenColorPicker={() => setIsColorPickerOpen(true)}
            />
          )}

          {activeDemo === 5 &&
            (featuredProduct ? (
              <SingleProductFeatureHero
                product={featuredProduct}
                onAddToCart={(p) => handleAddToCart(p)}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
            ) : (
              <div className="bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-10 text-center space-y-3">
                <PackageOpen className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
                <h2 className="text-base font-bold">هنوز محصول ویژه‌ای در پایگاه داده ثبت نشده است</h2>
                <p className="text-xs text-[var(--ink-muted)]">
                  محصولات خود را از پنل مدیریت اضافه کنید تا در این بخش نمایش داده شوند.
                </p>
                <Link
                  href="/admin"
                  className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold"
                >
                  افزودن محصول در پنل مدیریت
                </Link>
              </div>
            ))}
        </section>

        {marketing?.activeCampaignEnabled && (
          <section className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-8">
            <div className="rounded-xl bg-[var(--surface)] border border-[var(--hairline)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[11px] font-bold text-[var(--accent)] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  <span>{marketing.activeCampaignBadge}</span>
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-[var(--ink)]">
                  {marketing.activeCampaignTitle}
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  {marketing.activeCampaignSubtitle}
                </p>
              </div>
              <button
                onClick={() => {
                  setSuggestedCoupon(marketing.activeCampaignCode);
                  setIsCartOpen(true);
                }}
                className="min-h-[42px] px-4 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer shrink-0"
              >
                <span>{marketing.activeCampaignCta}</span>
                <span className="font-mono-tech text-[11px] opacity-85">
                  ({marketing.activeCampaignCode})
                </span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </section>
        )}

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
            {products.length === 0 ? (
              <div className="text-center py-14 px-6 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl space-y-3">
                <PackageOpen className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
                <p className="text-sm font-bold text-[var(--ink)]">
                  هنوز محصولی در پایگاه داده ثبت نشده است.
                </p>
                <p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto leading-relaxed">
                  اتصال پایگاه داده برقرار است و ساختار پایه آماده است. برای نمایش محصولات، موارد جدید را از پنل مدیریت اضافه کنید.
                </p>
                <Link
                  href="/admin"
                  className="inline-flex items-center justify-center min-h-[42px] px-5 rounded-lg bg-[var(--cta-bg)] text-[var(--cta-text)] text-xs font-semibold"
                >
                  مدیریت و افزودن محصول
                </Link>
              </div>
            ) : filteredProducts.length === 0 ? (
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

        <RalStudioSection
          palettes={config.ralPalettes}
          onSelectCategory={(catId) => setSelectedCategory(catId)}
          onOpenColorPicker={() => setIsColorPickerOpen(true)}
          onOpenCodeModal={() => setIsCodeModalOpen(true)}
        />
      </main>

      <Footer
        brand={config.brand}
        footer={config.footer}
        categories={config.categories}
        navigation={config.navigation}
        onCategorySelect={(catId) => setSelectedCategory(catId)}
        onOpenColorPicker={() => setIsColorPickerOpen(true)}
        onOpenCodeModal={() => setIsCodeModalOpen(true)}
        onOpenSupport={() => setIsSupportOpen(true)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        storeSettings={config.storeSettings}
        suggestedCouponCode={suggestedCoupon}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onOrderComplete={() => refreshStorefront(false)}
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

      <SupportTicketModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
        termsText={config.storeSettings?.termsAndConditions}
        contactPhone={config.brand.contactPhone}
        contactEmail={config.storeSettings?.contactEmail}
      />

      <WordPressCodeModal
        isOpen={isCodeModalOpen}
        onClose={() => setIsCodeModalOpen(false)}
      />
    </div>
  );
};
