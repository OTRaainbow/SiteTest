'use client';

import React, { useState } from 'react';
import { X, Phone, User } from 'lucide-react';
import type { AnnouncementSettings } from '@/types/cms';
import { CLEAN_BASE_SITE_CONFIG } from '@/data/defaultConfig';

interface TopNotificationBarProps {
  announcement?: AnnouncementSettings;
  contactPhone?: string;
  onOpenAuth: () => void;
}

export const TopNotificationBar: React.FC<TopNotificationBarProps> = ({
  announcement = CLEAN_BASE_SITE_CONFIG.announcement,
  contactPhone = CLEAN_BASE_SITE_CONFIG.brand.contactPhone,
  onOpenAuth,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (!announcement.enabled || dismissed) return null;

  return (
    <div className="bg-[var(--pedestal)] text-[var(--ink-muted)] text-[11px] min-h-8 py-1 px-4 border-b border-[var(--hairline)] flex items-center">
      <div className="max-w-[1280px] w-full mx-auto flex items-center justify-between gap-3">
        <p className="truncate">
          {announcement.text}{' '}
          {announcement.highlightText && (
            <span className="font-semibold text-[var(--ink)] tabular-nums">
              {announcement.highlightText}
            </span>
          )}{' '}
          {announcement.suffixText}
        </p>

        <div className="flex items-center gap-3 shrink-0">
          {announcement.showPhone && contactPhone && (
            <a
              href={`tel:${contactPhone.replace(/[^0-9+]/g, '')}`}
              className="hidden sm:inline-flex items-center gap-1.5 hover:text-[var(--ink)] transition-colors tabular-nums whitespace-nowrap"
              dir="ltr"
            >
              <span>{contactPhone}</span>
              <Phone className="w-3 h-3" />
            </a>
          )}

          {announcement.showPhone && announcement.showAccountLink && (
            <span className="hidden sm:inline text-[var(--hairline)]" aria-hidden="true">
              |
            </span>
          )}

          {announcement.showAccountLink && (
            <button
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center gap-1 hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <User className="w-3 h-3" />
              <span>حساب کاربری</span>
            </button>
          )}

          <button
            onClick={() => setDismissed(true)}
            aria-label="بستن نوار اعلان"
            className="w-7 h-7 flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
