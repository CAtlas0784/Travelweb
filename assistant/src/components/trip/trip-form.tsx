import { ThemeIcon } from '@/components/ui/topic-icon';
import { THEMES } from '@/lib/recommend';
import type { ProvinceRecord } from '@/lib/data-sources/types';
import type { TripRequest } from '@/lib/trip/request';
import { sitePath } from '@/lib/site';

const field = 'mt-1 h-11 w-full rounded-xl border border-border bg-surface-2 px-3 text-[15px] text-fg';
const label = 'block text-[13.5px] font-medium text-fg';

/** Plain GET form: works without JavaScript and always replans from scratch. */
export function TripForm({
  provinces,
  trip,
  dates,
  today,
}: {
  provinces: readonly ProvinceRecord[];
  trip: TripRequest | null;
  dates: { start: string; end: string };
  today: string;
}) {
  return (
    <form
      action={sitePath('/plan')}
      method="get"
      className="rounded-3xl bg-white p-5 shadow-[0_8px_22px_rgba(80,50,30,0.12)] sm:p-6 print:hidden"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className={label}>
          ไปจังหวัดไหน
          <select name="province" required defaultValue={trip?.province ?? ''} className={field}>
            <option value="" disabled>
              เลือกจังหวัด
            </option>
            {provinces.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.nameTh}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          วันไป
          <input type="date" name="start" required min={today} defaultValue={trip?.start ?? dates.start} className={field} />
        </label>
        <label className={label}>
          วันกลับ (ไม่เกิน 7 วัน)
          <input type="date" name="end" required min={today} defaultValue={trip?.end ?? dates.end} className={field} />
        </label>
        <label className={label}>
          กี่คน
          <input type="number" name="people" min={1} max={20} defaultValue={trip?.people ?? 2} className={field} />
        </label>
        <label className={label}>
          งบรวมทุกคน (บาท)
          <input
            type="number"
            name="budget"
            min={0}
            step={500}
            placeholder="เช่น 6000"
            defaultValue={trip?.budget ?? ''}
            className={field}
          />
        </label>
      </div>

      <fieldset className="mt-4">
        <legend className={label}>ชอบแบบไหน เลือกได้หลายอย่าง</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {THEMES.map((theme) => (
            <label
              key={theme.id}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3.5 py-1.5 text-[14px] text-fg has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-orange"
            >
              <input
                type="checkbox"
                name="style"
                value={theme.id}
                defaultChecked={trip?.styles.includes(theme.id)}
                className="sr-only"
              />
              <ThemeIcon id={theme.id} /> {theme.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <label className={label}>
          เที่ยวแน่นแค่ไหน
          <select name="pace" defaultValue={trip?.pace ?? 'normal'} className={`${field} sm:w-56`}>
            <option value="easy">ชิล ๆ วันละ 2 ที่</option>
            <option value="normal">กำลังดี วันละ 3 ที่</option>
            <option value="full">เก็บให้ครบ วันละ 4 ที่</option>
          </select>
        </label>
        <button type="submit" className="pill-button press h-12 px-8 text-[17px]">
          {trip ? 'จัดแผนใหม่' : 'จัดทริปให้เลย'}
        </button>
      </div>
    </form>
  );
}
