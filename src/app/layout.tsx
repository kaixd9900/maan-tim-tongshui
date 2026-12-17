import type { Metadata } from 'next';
import { DM_Sans, Noto_Sans_TC, Plus_Jakarta_Sans } from 'next/font/google';
import CartDrawer from '@/components/CartDrawer';
import Footer from '@/components/Footer';
import Header from '@/components/Header';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/context/ToastContext';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const notoSansTc = Noto_Sans_TC({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans-tc',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: '晚甜・港式糖水 | 網上落單・外賣自取',
  description:
    '晚甜港式糖水網上外賣自取平台：古法石磨黑芝麻糊、陳皮紅豆沙、招牌楊枝甘露、桃膠燉鮮奶、手工芋圓豆腐花。即時預訂免排隊取餐。',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-HK"
      className={`${plusJakartaSans.variable} ${notoSansTc.variable} ${dmSans.variable}`}
    >
      <body>
        <ToastProvider>
          <AuthProvider>
            <CartProvider>
              <Header />
              <main>{children}</main>
              <Footer />
              <CartDrawer />
            </CartProvider>
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
