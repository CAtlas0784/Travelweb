import type { Metadata, Viewport } from 'next';
import { Bai_Jamjuree, Sarabun } from 'next/font/google';
import './globals.css';

const baiJamjuree = Bai_Jamjuree({
  variable: '--font-bai-jamjuree',
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '600', '700'],
});

const sarabun = Sarabun({
  variable: '--font-sarabun',
  subsets: ['latin', 'thai'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: {
    default: 'SiamAtlas — แผนที่ทอง แหล่งท่องเที่ยวไทยที่ตรวจสอบแล้ว',
    template: '%s · SiamAtlas',
  },
  description:
    'แหล่งท่องเที่ยวทั่วประเทศไทยจากข้อมูลเปิดที่ตรวจสอบแล้ว — ทุกรายการมีแหล่งที่มา วันที่ตรวจสอบ และสิทธิ์การใช้งานกำกับ',
};

export const viewport: Viewport = {
  themeColor: '#171310',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${baiJamjuree.variable} ${sarabun.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
