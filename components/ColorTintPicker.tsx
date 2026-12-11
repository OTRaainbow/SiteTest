'use client';

import React, { useState } from 'react';
import { X, Check, Copy, Sun, Sunset, Moon, Palette } from 'lucide-react';
import type { ColorPaletteSwatch } from '@/types/cms';

interface ColorTintPickerProps {
  isOpen: boolean;
  onClose: () => void;
  palettes?: ColorPaletteSwatch[];
  onSelectColorForCatalog?: (swatch: ColorPaletteSwatch) => void;
}

export const ColorTintPicker: React.FC<ColorTintPickerProps> = ({
  isOpen,
  onClose,
  palettes = [],
  onSelectColorForCatalog,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [lightingMode, setLightingMode] = useState<'day' | 'warm' | 'evening'>('day');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const hasPalettes = palettes.length > 0;
  const activeIdx = hasPalettes && selectedIdx < palettes.length ? selectedIdx : 0;
  const selectedColor = hasPalettes ? palettes[activeIdx] : null;

  const handleCopyCode = () => {
    if (!selectedColor) return;
    navigator.clipboard.writeText(
      `${selectedColor.name} | ${selectedColor.ral} | ${selectedColor.hex}`
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const lightingOverlay =
    lightingMode === 'day'
      ? 'from-white/20 via-transparent to-black/10'
      : lightingMode === 'warm'
      ? 'from-amber-200/30 via-amber-100/10 to-stone-900/20'
      : 'from-slate-900/45 via-slate-950/35 to-black/60';

  const isLightWall = selectedColor ? selectedColor.lrv >= 50 && lightingMode !== 'evening' : false;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ral-studio-title"
    >
      <div className="bg-[var(--surface)] text-[var(--ink)] rounded-t-2xl sm:rounded-xl shadow-2xl max-w-3xl w-full overflow-hidden border border-[var(--hairline)] flex flex-col max-h-[90dvh]">
        <div
          className="sm:hidden w-10 h-1 rounded-full bg-[var(--ink-muted)]/30 mx-auto mt-2.5 shrink-0"
          aria-hidden="true"
        />

        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[var(--hairline)] shrink-0">
          <div>
            <h3 id="ral-studio-title" className="text-sm sm:text-base font-bold">
              استودیو شبیه‌سازی نور و کاتالوگ فام RAL
            </h3>
            <p className="text-[11px] sm:text-xs text-[var(--ink-muted)] mt-0.5">
              تاثیر نور روز، نور گرم و شب را بر روی رنگ دیوار بررسی کنید
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="بستن استودیو رنگ"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--pedestal)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!selectedColor ? (
          <div className="p-10 text-center space-y-3">
            <Palette className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
            <div className="text-sm font-bold">هیچ شید رنگی RAL در پایگاه داده ثبت نشده است</div>
            <p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto">
              برای فعال‌سازی استودیو فام RAL، ابتدا شیدهای رنگ مورد نظر را از پنل مدیریت اضافه کنید.
            </p>
          </div>
        ) : (
          <>
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 sm:space-y-6">
              <div className="rounded-xl overflow-hidden border border-[var(--hairline)]">
                <div
                  className="w-full min-h-[210px] sm:h-64 transition-colors duration-300 relative flex flex-col justify-between p-4 sm:p-6 gap-4"
                  style={{ backgroundColor: selectedColor.hex }}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br pointer-events-none transition-all duration-300 ${lightingOverlay}`}
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-black/25 backdrop-blur-md text-white text-[11px]">
                      <button
                        onClick={() => setLightingMode('day')}
                        className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          lightingMode === 'day' ? 'bg-white text-black font-semibold' : 'hover:bg-white/15'
                        }`}
                      >
                        <Sun className="w-3 h-3" />
                        <span>نور روز</span>
                      </button>
                      <button
                        onClick={() => setLightingMode('warm')}
                        className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          lightingMode === 'warm' ? 'bg-white text-black font-semibold' : 'hover:bg-white/15'
                        }`}
                      >
                        <Sunset className="w-3 h-3" />
                        <span>غروب گرم</span>
                      </button>
                      <button
                        onClick={() => setLightingMode('evening')}
                        className={`min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                          lightingMode === 'evening' ? 'bg-white text-black font-semibold' : 'hover:bg-white/15'
                        }`}
                      >
                        <Moon className="w-3 h-3" />
                        <span>شب</span>
                      </button>
                    </div>

                    <span
                      className={`font-mono-tech text-xs font-semibold px-2.5 py-1 rounded-md ${
                        isLightWall
                          ? 'bg-black/10 text-black'
                          : 'bg-white/15 text-white'
                      }`}
                      dir="ltr"
                    >
                      LRV {selectedColor.lrv}%
                    </span>
                  </div>

                  <div className="relative z-10 bg-[var(--surface)]/92 backdrop-blur-md p-3.5 sm:p-4 rounded-lg border border-[var(--hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
                    <div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {selectedColor.category} · {selectedColor.finish}
                      </div>
                      <h4 className="text-sm font-bold text-[var(--ink)] mt-0.5">
                        {selectedColor.name}
                      </h4>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                        {selectedColor.notes}
                      </p>
                    </div>
                    <div className="text-right sm:text-left shrink-0 font-mono-tech flex sm:block items-center gap-2" dir="ltr">
                      <div className="text-xs font-bold text-[var(--ink)]">
                        {selectedColor.ral}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)]">
                        {selectedColor.hex}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-semibold text-[var(--ink)]">
                    انتخاب فام از کالیته معماری
                  </span>
                  <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                    {palettes.length} شید استاندارد
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {palettes.map((color, idx) => {
                    const active = activeIdx === idx;
                    return (
                      <button
                        key={`${color.ral}-${idx}`}
                        onClick={() => setSelectedIdx(idx)}
                        className={`flex flex-col items-start p-2 rounded-lg border text-right transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--ink)] bg-[var(--pedestal)]'
                            : 'border-[var(--hairline)] bg-[var(--surface)] hover:bg-[var(--pedestal)]/60'
                        }`}
                      >
                        <div
                          className="w-full h-10 rounded-md border border-black/10 dark:border-white/15 mb-1.5 flex items-center justify-center"
                          style={{ backgroundColor: color.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-4 h-4 ${
                                color.lrv > 55 ? 'text-black' : 'text-white'
                              }`}
                            />
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-[var(--ink)] line-clamp-1">
                          {color.name}
                        </span>
                        <span
                          className="font-mono-tech text-[10px] text-[var(--ink-muted)] mt-0.5"
                          dir="ltr"
                        >
                          {color.ral}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="px-5 sm:px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-[var(--pedestal)] border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <button
                onClick={handleCopyCode}
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--ink)] bg-[var(--surface)] border border-[var(--hairline)] px-4 rounded-lg hover:bg-[var(--canvas)] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>کد رنگ کپی شد</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>کپی کد {selectedColor.ral}</span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  if (onSelectColorForCatalog) {
                    onSelectColorForCatalog(selectedColor);
                  }
                  onClose();
                  document
                    .getElementById('products-section')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex-1 sm:flex-none min-h-[44px] bg-[var(--cta-bg)] text-[var(--cta-text)] hover:opacity-90 text-xs font-semibold px-5 rounded-lg transition-opacity cursor-pointer"
              >
                سفارش رنگ با این فام
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
