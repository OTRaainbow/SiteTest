'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Truck, RotateCcw, Headphones, Phone, MapPin, Check } from 'lucide-react';
import type { BrandSettings, CategoryItem, FooterSettings, NavigationSettings } from '@/types/cms';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

interface FooterProps {
  brand?: BrandSettings;
  footer?: FooterSettings;
  categories?: CategoryItem[];
  navigation?: NavigationSettings;
  onCategorySelect: (catId: string) => void;
  onOpenColorPicker: () => void;
  onOpenCodeModal: () => void;
  onOpenSupport?: () => void;
}

const PILLAR_ICONS = [Truck, Headphones, ShieldCheck, RotateCcw];

export const Footer: React.FC<FooterProps> = ({
  brand = CLEAN_BASE_SITE_CONFIG.brand,
  footer = CLEAN_BASE_SITE_CONFIG.footer,
  categories = CLEAN_BASE_SITE_CONFIG.categories,
  navigation = CLEAN_BASE_SITE_CONFIG.navigation,
  onCategorySelect,
  onOpenColorPicker,
  onOpenCodeModal,
  onOpenSupport,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const pillars = footer.servicePillars || [];

  const footerLinks = (
    navigation?.footerLinks || CLEAN_BASE_SITE_CONFIG.navigation?.footerLinks || []
  ).filter((l) => l.visible !== false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
    setTimeout(() => setSubscribed(false), 3000);
  };

  return (
    <footer className="bg-[var(--surface)] border-t border-[var(--hairline)] pt-14 pb-8 text-[var(--ink-muted)]">
      {pillars.length > 0 && (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pb-12 border-b border-[var(--hairline)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {pillars.map((pillar, idx) => {
              const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
              return (
                <div key={idx} className="space-y-2">
                  <Icon className="w-5 h-5 text-[var(--ink)]" />
                  <h4 className="text-xs font-bold text-[var(--ink)]">
                    {pillar.title}
                  </h4>
                  <p className="text-xs leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs">
        <div className="md:col-span-4 space-y-3">
          <div className="flex items-center gap-2.5">
            {brand.logoUrl &&
              (brand.logoMode === 'image' || brand.logoMode === 'both') && (
                <img
                  src={brand.logoUrl}
                  alt={brand.logoAlt || brand.siteName}
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto max-w-[120px] object-contain rounded"
                />
              )}
            {(brand.logoMode !== 'image' || !brand.logoUrl) && (
              <div className="text-2xl font-extrabold tracking-tight text-[var(--ink)] font-mono-tech">
                {brand.wordmark || 'molino'}
              </div>
            )}
          </div>
          {footer.aboutText && <p className="leading-relaxed max-w-sm">{footer.aboutText}</p>}
          {(footer.address || footer.phone) && (
            <div className="space-y-1.5 pt-1">
              {footer.address && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{footer.address}</span>
                </div>
              )}
              {footer.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span dir="ltr" className="tabular-nums">
                    {footer.phone}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="md:col-span-3 space-y-3">
          <h4 className="font-bold text-[var(--ink)] text-xs">
            گروه‌های تخصصی رنگ
          </h4>
          <ul className="space-y-2.5">
            {categories
              .filter((c) => c.id !== 'all')
              .slice(0, 5)
              .map((cat) => (
                <li key={cat.id}>
                  <a
                    href="#products-section"
                    onClick={(e) => {
                      e.preventDefault();
                      onCategorySelect(cat.id);
                      document
                        .getElementById('products-section')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="hover:text-[var(--ink)] transition-colors"
                  >
                    {cat.name}
                  </a>
                </li>
              ))}
          </ul>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h4 className="font-bold text-[var(--ink)] text-xs">برگه‌ها و خدمات</h4>
          <ul className="space-y-2.5">
            {footerLinks.slice(0, 5).map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="hover:text-[var(--ink)] transition-colors">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                onClick={onOpenColorPicker}
                className="hover:text-[var(--ink)] transition-colors text-right cursor-pointer"
              >
                استودیو رنگ RAL
              </button>
            </li>
            {onOpenSupport && (
              <li>
                <button
                  onClick={onOpenSupport}
                  className="hover:text-[var(--ink)] transition-colors text-right cursor-pointer"
                >
                  ثبت تیکت پشتیبانی
                </button>
              </li>
            )}
            <li>
              <Link
                href="/admin"
                className="hover:text-[var(--ink)] text-[var(--accent)] font-semibold transition-colors inline-block"
              >
                پنل مدیریت (Admin)
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h4 className="font-bold text-[var(--ink)] text-xs">
            {footer.newsletterTitle}
          </h4>
          <p className="leading-relaxed">{footer.newsletterDesc}</p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ایمیل خود را وارد کنید..."
              className="flex-1 min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3 py-2 text-xs text-[var(--ink)] outline-hidden focus:border-[var(--ink)]"
            />
            <button
              type="submit"
              className="min-h-[44px] bg-[var(--cta-bg)] text-[var(--cta-text)] px-4 py-2 text-xs font-semibold rounded-lg hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              {subscribed ? (
                <span className="inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>ثبت شد</span>
                </span>
              ) : (
                'عضویت'
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 border-t border-[var(--hairline)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
        <div>{footer.copyrightText}</div>
        <div className="flex flex-wrap items-center gap-5">
          <Link href="/pages/about-us" className="hover:text-[var(--ink)] transition-colors">
            درباره ما
          </Link>
          <Link href="/pages/contact-us" className="hover:text-[var(--ink)] transition-colors">
            تماس با ما
          </Link>
          <Link href="/blog" className="hover:text-[var(--ink)] transition-colors">
            وبلاگ فنی
          </Link>
          <Link href="/admin" className="hover:text-[var(--ink)] transition-colors">
            مدیریت سایت
          </Link>
          <button
            onClick={onOpenCodeModal}
            className="hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            پکیج وردپرس
          </button>
        </div>
      </div>
    </footer>
  );
};
