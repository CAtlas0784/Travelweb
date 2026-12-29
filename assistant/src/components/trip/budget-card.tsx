import type { BudgetLine, TripBudget } from '@/lib/trip/budget';
import { tripHref, type TripRequest } from '@/lib/trip/request';
import { sitePath } from '@/lib/site';

const COLOR: Record<BudgetLine['key'], string> = {
  stay: '#cf4424',
  food: '#ffa010',
  move: '#1f78ad',
  entry: '#2a8f4e',
  travel: '#8a4fb0',
};
const EDITABLE = ['food', 'move', 'travel'];
const baht = (n: number) => n.toLocaleString('th-TH');

export function BudgetCard({ budget, trip }: { budget: TripBudget; trip: TripRequest }) {
  const over = budget.left !== null && budget.left < 0;
  const keep = [...new URLSearchParams(tripHref(trip).split('?')[1])].filter(([k]) => !EDITABLE.includes(k));
  const scale = Math.max(budget.total, trip.budget ?? 0, 1);
  const inputs = [
    { name: 'food', label: 'อาหาร ต่อคนต่อวัน', value: trip.food },
    { name: 'move', label: 'รถและน้ำมัน ต่อคันต่อวัน', value: trip.move },
    { name: 'travel', label: 'เดินทางไป-กลับ ต่อคน', value: trip.travel },
  ];
  return (
    <section className="rounded-3xl bg-white p-5 shadow-[0_8px_22px_rgba(80,50,30,0.12)]" aria-label="งบประมาณ">
      <h2 className="font-display text-[18px] font-bold text-fg">งบทั้งทริป</h2>
      <p className="mt-1 font-display text-[32px] font-bold leading-tight text-fg">
        {baht(budget.total)} <span className="text-[17px]">บาท</span>
      </p>
      <p className="text-[13px] text-fg-muted">
        เฉลี่ยคนละ {baht(Math.round(budget.total / trip.people))} บาท สำหรับ {trip.people} คน
      </p>
      {budget.left !== null && (
        <p
          className={`mt-2 rounded-xl px-3 py-2 text-[14px] font-semibold ${over ? 'bg-danger-soft text-danger' : 'bg-jade-soft text-jade'}`}
        >
          {over
            ? `เกินงบ ${baht(-budget.left)} บาท ลองเปลี่ยนที่พักหรือลดวัน`
            : `อยู่ในงบ เหลืออีก ${baht(budget.left)} บาท`}
        </p>
      )}
      <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-surface-3" aria-hidden>
        {budget.lines.map((line) => (
          <span key={line.key} style={{ width: `${(line.amount / scale) * 100}%`, background: COLOR[line.key] }} />
        ))}
      </div>
      <dl className="mt-4 space-y-2.5">
        {budget.lines.map((line) => (
          <div key={line.key} className="flex items-baseline justify-between gap-3">
            <dt className="text-[14px] text-fg">
              <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLOR[line.key] }} aria-hidden />
              {line.label}
              <span className="block pl-[18px] text-[12px] text-fg-muted">{line.detail}</span>
            </dt>
            <dd className="shrink-0 text-[14.5px] font-semibold tabular-nums text-fg">{baht(line.amount)}</dd>
          </div>
        ))}
      </dl>
      {trip.travel === 0 && (
        <p className="mt-3 text-[12.5px] text-fg-muted">ยังไม่รวมค่าเดินทางไป-กลับจากบ้าน ใส่เพิ่มได้ด้านล่าง</p>
      )}

      <details className="mt-4 print:hidden">
        <summary className="cursor-pointer text-[14px] font-medium text-accent">ปรับตัวเลขให้ตรงกับทริปคุณ</summary>
        <form action={sitePath('/plan')} method="get" className="mt-3 space-y-2.5">
          {keep.map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          {inputs.map((input) => (
            <label key={input.name} className="flex items-center justify-between gap-3 text-[13.5px] text-fg">
              {input.label}
              <input
                name={input.name}
                type="number"
                min={0}
                step={50}
                defaultValue={input.value}
                className="h-10 w-28 rounded-xl border border-border bg-surface-2 px-3 text-right tabular-nums"
              />
            </label>
          ))}
          <button type="submit" className="pill-button press w-full py-2 text-[14px]">
            คิดงบใหม่
          </button>
        </form>
      </details>
    </section>
  );
}
