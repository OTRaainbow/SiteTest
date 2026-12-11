'use client';

import React from 'react';
import { Code2 } from 'lucide-react';

interface DemoSwitcherProps {
  activeDemo: number;
  onSelectDemo: (id: number) => void;
  onOpenCodeModal: () => void;
}

export const DemoSwitcher: React.FC<DemoSwitcherProps> = ({
  activeDemo,
  onSelectDemo,
  onOpenCodeModal,
}) => {
  const demos = [
    { id: 1, title: 'گالری کلاسیک' },
    { id: 2, title: 'بنتو دسته‌ها' },
    { id: 3, title: 'شوکیس برند' },
    { id: 4, title: 'معماری داخلی' },
    { id: 5, title: 'محصول شاخص' },
  ];

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-5 border-b border-[var(--hairline)]">
      <div className="flex items-center gap-2 min-w-0">
        <span className="hidden sm:inline text-xs font-medium text-[var(--ink-muted)] pl-1 whitespace-nowrap shrink-0">
          چیدمان نمایش:
        </span>
        <div
          role="tablist"
          aria-label="حالت‌های چیدمان صفحه اصلی"
          className="flex items-center gap-1 p-1 bg-[var(--pedestal)] rounded-lg border border-[var(--hairline)] overflow-x-auto no-scrollbar flex-nowrap max-w-full"
        >
          {demos.map((demo) => {
            const isActive = activeDemo === demo.id;
            return (
              <button
                key={demo.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectDemo(demo.id)}
                className={`min-h-[38px] sm:min-h-[34px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-2xs font-semibold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {demo.title}
              </button>
            );
          })}
        </div>
      </div>

      <button
        onClick={onOpenCodeModal}
        className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
      >
        <Code2 className="w-3.5 h-3.5 text-[var(--accent)]" />
        <span>خروجی قالب وردپرس و فایل ZIP</span>
      </button>
    </div>
  );
};
