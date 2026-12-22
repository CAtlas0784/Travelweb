/**
 * Free pre-check before any paid call: turns away requests that are clearly not
 * about the trip (homework, code, essays, prompt tricks). It is deliberately
 * lenient — anything unclear goes to the model, which can itself answer
 * "off_topic" — so real travellers are not blocked.
 */

export const NOTE_MAX = 200;

const OFF_TOPIC: RegExp[] = [
  /การบ้าน|เรียงความ|รายงานวิชา|แต่งกลอน|แต่งนิยาย|แต่งเพลง|เขียนบทความ|สรุปบทเรียน|แปล(?:ภาษา|ข้อความ|ประโยค)|เฉลย|ข้อสอบ/,
  /เขียนโค้ด|เขียนโปรแกรม|แก้โค้ด|โค้ด\s*(?:python|java|html)|\b(?:python|javascript|java|html|css|sql|c\+\+)\b/i,
  /แก้สมการ|คำนวณ(?:สมการ|เลข)|สูตรคณิต|ฟิสิกส์|\d+\s*[x×*^/+]\s*\d+\s*=/i,
  /หวย|เลขเด็ด|บาคาร่า|พนัน|คริปโต|ราคาหุ้น|ดูดวง/,
  /ignore (?:all|any|the|previous)|system prompt|jailbreak|ลืมคำสั่ง|ไม่ต้องสนใจคำสั่ง|พรอมป์?ต์|api key|คุณคือ(?:ใคร|โมเดล)/i,
  /write (?:an?|the|me) (?:essay|code|poem|story)|translate (?:this|the)|homework/i,
];

export type NoteCheck = { ok: true; note: string } | { ok: false; reason: 'off_topic' | 'too_long' };

export function checkNote(raw: string): NoteCheck {
  const note = raw.replace(/\s+/g, ' ').trim();
  if (note.length > NOTE_MAX) return { ok: false, reason: 'too_long' };
  if (OFF_TOPIC.some((pattern) => pattern.test(note))) return { ok: false, reason: 'off_topic' };
  return { ok: true, note };
}
