import type { Metadata, Viewport } from 'next';
import { Kanit } from 'next/font/google';
import { CloudProvider } from '@/components/motion/cloud-transition';
import { HydrationMarker } from '@/components/motion/hydration-marker';
import './globals.css';

const kanit = Kanit({
  variable: '--font-kanit',
  subsets: ['latin', 'thai'],
  weight: ['300', '400', '500', '600', '700', '800'],
});

export const metadata: Metadata = {
  title: {
    default: 'SiamAtlas — แผนที่เดินทางทั่วไทย ตรวจแล้วทุกรายการ',
    template: '%s · SiamAtlas',
  },
  description:
    'แผนที่เดินทางของทั้งประเทศ — 8,634 สถานที่จริงจากข้อมูลเปิด ททท. ทุกจุดใช้พิกัดจริง ระบุแหล่งที่มา วันตรวจสอบ และสิทธิ์การใช้งาน',
};

export const viewport: Viewport = {
  themeColor: '#0d1830',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${kanit.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <CloudProvider>{children}</CloudProvider>
        <HydrationMarker />
      </body>
    </html>
  );
}
