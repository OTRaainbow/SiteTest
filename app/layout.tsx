import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'قالب فروشگاه رنگ مولینو | Molino Paint Store',
  description:
    'قالب فروشگاهی مینیمال و استاندارد برای سایت فروشگاهی رنگ بر پایه وردپرس و ووکامرس با ۵ دموی اختصاصی، استایل‌های مدرن و کدهای استاندارد HTML/CSS',
  openGraph: {
    title: 'قالب فروشگاه رنگ مولینو | Molino Paint Store',
    description:
      'گالری تخصصی رنگ‌های معماری، پوشش‌های صنعتی و پکیج استاندارد وردپرس و ووکامرس',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'قالب فروشگاه رنگ مولینو',
    description: 'گالری معماری رنگ و قالب بهینه‌شده وردپرس و ووکامرس',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Vazirmatn:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen antialiased bg-[var(--canvas)] text-[var(--ink)] selection:bg-[var(--ink)] selection:text-[var(--canvas)]"
      >
        {children}
      </body>
    </html>
  );
}
