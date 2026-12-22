/**
 * TAT stores the adult entry fee as a bare number of baht ("0", "50"). Returns
 * null when the fee is unknown — unknown is never treated as free.
 */
export function entryFee(admissionRaw: string | null): number | null {
  const text = admissionRaw?.trim() ?? '';
  return /^\d{1,5}$/.test(text) ? Number(text) : null;
}

export function entryFeeText(admissionRaw: string | null): string | null {
  const fee = entryFee(admissionRaw);
  if (fee === null) return admissionRaw?.trim() || null;
  return fee === 0 ? 'เข้าฟรี' : `ค่าเข้า ${fee.toLocaleString('th-TH')} บาท`;
}
