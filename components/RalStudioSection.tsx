'use client';

import React, { useState } from 'react';
import { Calculator, Palette, ArrowLeft, Check, Copy, Code2 } from 'lucide-react';
import type { ColorPaletteSwatch } from '@/types/cms';

interface RalStudioSectionProps {
  palettes?: ColorPaletteSwatch[];
  onSelectCategory: (catId: string) => void;
  onOpenColorPicker: () => void;
  onOpenCodeModal: () => void;
}

export const RalStudioSection: React.FC<RalStudioSectionProps> = ({
  palettes = [],
  onSelectCategory,
  onOpenColorPicker,
  onOpenCodeModal,
}) => {
  const [calcLength, setCalcLength] = useState<number>(6);
  const [calcHeight, setCalcHeight] = useState<number>(2.8);
  const [calcCoats, setCalcCoats] = useState<number>(2);
  const [surfaceFactor, setSurfaceFactor] = useState<number>(12);

  const [activeSwatchIdx, setActiveSwatchIdx] = useState<number>(0);
  const [copiedRal, setCopiedRal] = useState(false);

  const wallArea = Math.max(0, calcLength) * Math.max(0, calcHeight);
  const totalArea = wallArea * calcCoats;
  const litersNeeded = totalArea / surfaceFactor;
  const recommendedGallons = Math.max(1, Math.ceil(litersNeeded / 4));

  const hasPalettes = palettes.length > 0;
  const safeIndex = hasPalettes && activeSwatchIdx < palettes.length ? activeSwatchIdx : 0;
  const activeSwatch = hasPalettes ? palettes[safeIndex] : null;

  const handleCopyRal = () => {
    if (!activeSwatch) return;
    navigator.clipboard.writeText(
      `${activeSwatch.name} (${activeSwatch.ral}) - ${activeSwatch.hex}`
    );
    setCopiedRal(true);
    setTimeout(() => setCopiedRal(false), 1600);
  };

  return (
    <section
      id="studio-tools-section"
      className="py-12 sm:py-16 border-t border-[var(--hairline)]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[var(--accent)]">
              ابزارهای مهندسی پروژه
            </p>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-[var(--ink)]">
              استودیو رنگ RAL و محاسبه‌گر دقیق مصرف
            </h2>
          </div>

          <button
            onClick={onOpenCodeModal}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-[var(--hairline)] bg-[var(--surface)] hover:bg-[var(--pedestal)] text-xs font-semibold text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Code2 className="w-4 h-4 text-[var(--accent)]" />
            <span>دریافت شورت‌کدهای وردپرس</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-stretch">
          <div className="md:col-span-7 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 lg:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                <Calculator className="w-4 h-4 text-[var(--ink)]" />
                <span>برآورد متراژ و حجم رنگ مورد نیاز</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                <div>
                  <label
                    htmlFor="calc-length"
                    className="text-xs font-medium text-[var(--ink-muted)] block mb-1.5"
                  >
                    مجموع طول دیوارها (متر)
                  </label>
                  <input
                    id="calc-length"
                    type="number"
                    step="0.5"
                    min="1"
                    value={calcLength}
                    onChange={(e) =>
                      setCalcLength(Math.max(0.5, parseFloat(e.target.value) || 0))
                    }
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-sm text-[var(--ink)] tabular-nums outline-hidden focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="calc-height"
                    className="text-xs font-medium text-[var(--ink-muted)] block mb-1.5"
                  >
                    ارتفاع سقف تا کف (متر)
                  </label>
                  <input
                    id="calc-height"
                    type="number"
                    step="0.1"
                    min="1"
                    value={calcHeight}
                    onChange={(e) =>
                      setCalcHeight(Math.max(0.5, parseFloat(e.target.value) || 0))
                    }
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-sm text-[var(--ink)] tabular-nums outline-hidden focus:border-[var(--ink)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="calc-coats"
                    className="text-xs font-medium text-[var(--ink-muted)] block mb-1.5"
                  >
                    تعداد دست اجرا
                  </label>
                  <select
                    id="calc-coats"
                    value={calcCoats}
                    onChange={(e) => setCalcCoats(parseInt(e.target.value, 10) || 1)}
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-sm text-[var(--ink)] outline-hidden cursor-pointer"
                  >
                    <option value={1}>۱ دست (تجدید رنگ هم‌فام)</option>
                    <option value={2}>۲ دست (اجرای استاندارد)</option>
                    <option value={3}>۳ دست (پوشش سطوح تیره)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="calc-surface"
                    className="text-xs font-medium text-[var(--ink-muted)] block mb-1.5"
                  >
                    جنس و جذب سطح
                  </label>
                  <select
                    id="calc-surface"
                    value={surfaceFactor}
                    onChange={(e) =>
                      setSurfaceFactor(parseInt(e.target.value, 10) || 12)
                    }
                    className="w-full min-h-[44px] bg-[var(--pedestal)] border border-[var(--hairline)] rounded-lg px-3.5 py-2.5 text-sm text-[var(--ink)] outline-hidden cursor-pointer"
                  >
                    <option value={14}>سطح صاف کناف یا رنگ‌شده (۱۴ m²/L)</option>
                    <option value={12}>گچ و بتونه استاندارد (۱۲ m²/L)</option>
                    <option value={9}>سیمان زبر و جذب بالا (۹ m²/L)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 bg-[var(--pedestal)] border border-[var(--hairline)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-[var(--ink-muted)] tabular-nums">
                  سطح خالص: {wallArea.toFixed(1)} متر مربع · کل پوشش با {calcCoats} دست:{' '}
                  {totalArea.toFixed(1)} متر مربع
                </div>
                <div className="text-base sm:text-lg font-extrabold text-[var(--ink)] tabular-nums">
                  حجم پیشنهادی:{' '}
                  <span className="text-[var(--accent)]">
                    {litersNeeded.toFixed(1)} لیتر
                  </span>{' '}
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    (حدود {recommendedGallons.toLocaleString('fa-IR')} گالن ۴ لیتری)
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  onSelectCategory('architectural-paint');
                  document
                    .getElementById('products-section')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center gap-2 bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 text-xs font-semibold min-h-[44px] px-4 rounded-lg transition-opacity cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>انتخاب رنگ متناسب</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="md:col-span-5 bg-[var(--surface)] border border-[var(--hairline)] rounded-xl p-5 sm:p-6 lg:p-8 flex flex-col justify-between gap-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-muted)]">
                <Palette className="w-4 h-4 text-[var(--ink)]" />
                <span>کالیته سریع RAL</span>
              </div>
              {activeSwatch && (
                <button
                  onClick={onOpenColorPicker}
                  className="min-h-[36px] px-2 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                >
                  شبیه‌ساز تمام‌صفحه
                </button>
              )}
            </div>

            {activeSwatch ? (
              <>
                <div
                  className="flex-1 min-h-[160px] rounded-xl border border-[var(--hairline)] p-4 sm:p-5 flex flex-col justify-between transition-colors duration-300"
                  style={{ backgroundColor: activeSwatch.hex }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-tech text-xs font-semibold px-2.5 py-1 rounded ${
                        activeSwatch.lrv > 55
                          ? 'bg-black/10 text-black'
                          : 'bg-white/15 text-white'
                      }`}
                      dir="ltr"
                    >
                      {activeSwatch.ral}
                    </span>

                    <button
                      onClick={handleCopyRal}
                      className={`inline-flex items-center gap-1 min-h-[34px] text-[11px] font-medium px-3 py-1 rounded transition-colors cursor-pointer ${
                        activeSwatch.lrv > 55
                          ? 'bg-black/10 text-black hover:bg-black/20'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {copiedRal ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>کپی شد</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>کپی کد</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="bg-[var(--surface)]/92 backdrop-blur-xs rounded-lg p-3 border border-[var(--hairline)]">
                    <div className="text-xs font-bold text-[var(--ink)]">
                      {activeSwatch.name}
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                      {activeSwatch.finish} · LRV {activeSwatch.lrv}%
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                  {palettes.map((swatch, idx) => (
                    <button
                      key={`${swatch.ral}-${idx}`}
                      onClick={() => setActiveSwatchIdx(idx)}
                      aria-label={`پیش‌نمایش ${swatch.name}`}
                      title={`${swatch.name} (${swatch.ral})`}
                      className="p-1 cursor-pointer shrink-0"
                    >
                      <span
                        className={`w-8 h-8 rounded-full border transition-transform block ${
                          safeIndex === idx
                            ? 'ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface)] scale-105 border-transparent'
                            : 'border-black/15 dark:border-white/20 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      />
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 min-h-[180px] rounded-xl border border-dashed border-[var(--hairline)] bg-[var(--pedestal)]/50 p-6 flex flex-col items-center justify-center text-center gap-2">
                <Palette className="w-6 h-6 text-[var(--ink-muted)]" />
                <div className="text-xs font-bold text-[var(--ink)]">
                  هنوز فام رنگی RAL در پایگاه داده ثبت نشده است
                </div>
                <p className="text-[11px] text-[var(--ink-muted)] max-w-xs leading-relaxed">
                  فام‌های استاندارد RAL مورد نظر خود را از بخش مدیریت محتوا در پنل مدیریت اضافه کنید.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
