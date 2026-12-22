import Link from 'next/link';

export function EventsTabs({ active }: { active: 'events' | 'markets' }) {
  const tabs = [
    { id: 'events', href: '/events', label: 'เทศกาล คอนเสิร์ต งานวิ่ง' },
    { id: 'markets', href: '/events/markets', label: 'ถนนคนเดินและตลาดนัด' },
  ] as const;
  return (
    <nav className="inline-flex max-w-full gap-1 rounded-full bg-white/70 p-1" aria-label="ประเภทงาน">
      {tabs.map((tab) => (
        <Link
          key={tab.id}
          href={tab.href}
          aria-current={active === tab.id ? 'page' : undefined}
          className={`rounded-full px-4 py-2 text-center font-display text-[14px] font-bold sm:px-5 ${active === tab.id ? 'bg-accent text-white' : 'text-fg hover:bg-white'}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
