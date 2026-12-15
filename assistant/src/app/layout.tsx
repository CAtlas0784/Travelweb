import type { Metadata, Viewport } from 'next';
import { Kanit, Mali } from 'next/font/google';
import { CloudProvider } from '@/components/motion/cloud-transition';
import { HydrationMarker } from '@/components/motion/hydration-marker';
import './globals.css';

const kanit = Kanit({
  variable: '--font-kanit',
  subsets: ['latin', 'thai'],
  weight: ['300', '400', '500', '600', '700', '800'],
});

// Rounded, hand-lettered Thai face for headings and pill buttons (deck style).
const mali = Mali({
  variable: '--font-mali',
  subsets: ['latin', 'thai'],
  weight: ['500', '600', '700'],
});

export const metadata: Metadata = {
  title: {
    default: 'SiamAtlas — แผนที่เดินทางทั่วไทย ตรวจแล้วทุกรายการ',
    template: '%s · SiamAtlas',
  },
  description:
    'แผนที่เดินทางของทั้งประเทศ — สถานที่จริงหลายพันแห่งจากข้อมูลเปิด ททท. ทุกจุดใช้พิกัดจริง ระบุแหล่งที่มา วันตรวจสอบ และสิทธิ์การใช้งาน',
};

export const viewport: Viewport = {
  themeColor: '#8fd6fb',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${kanit.variable} ${mali.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <CloudProvider>{children}</CloudProvider>
        <HydrationMarker />
      </body>
    </html>
  );
}
