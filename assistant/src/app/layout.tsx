import type { Metadata, Viewport } from 'next';
import { Kanit, Mali } from 'next/font/google';
import { CloudProvider } from '@/components/motion/cloud-transition';
import { HydrationMarker } from '@/components/motion/hydration-marker';
import { SITE_URL } from '@/lib/site';
import './globals.css';

const kanit = Kanit({
  variable: '--font-kanit',
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '700'],
});

// Rounded, hand-lettered Thai face for headings and pill buttons (deck style).
const mali = Mali({
  variable: '--font-mali',
  subsets: ['latin', 'thai'],
  weight: ['700'],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: 'SiamAtlas', locale: 'th_TH', type: 'website' },
  title: {
    default: 'SiamAtlas วางแผนเที่ยวไทยตามงบ ครบในหน้าเดียว',
    template: '%s · SiamAtlas',
  },
  description:
    'บอกจังหวัด วัน และงบ ได้แผนเที่ยวรายวันพร้อมที่พัก งานเทศกาลที่ตรงวัน และงบรวม จากข้อมูลจริงทั่ว 77 จังหวัด',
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
