import { checkinSchema } from '../src/features/checkin/schema';

describe('checkinSchema', () => {
  const base = { mood: 3, energy: 3, sleep: 3, stress: 3 };

  it('menerima keempat skala di batas 1 dan 5', () => {
    expect(checkinSchema.safeParse({ mood: 1, energy: 5, sleep: 1, stress: 5 }).success).toBe(true);
  });

  it('menolak skala 0 (di luar 1..5)', () => {
    expect(checkinSchema.safeParse({ ...base, mood: 0 }).success).toBe(false);
  });

  it('menolak skala 6 (di luar 1..5)', () => {
    expect(checkinSchema.safeParse({ ...base, stress: 6 }).success).toBe(false);
  });

  it('menolak skala desimal (harus bilangan bulat)', () => {
    expect(checkinSchema.safeParse({ ...base, mood: 3.5 }).success).toBe(false);
  });

  it('catatan opsional boleh tidak ada', () => {
    expect(checkinSchema.safeParse(base).success).toBe(true);
  });

  it('menolak catatan lebih dari 280 karakter', () => {
    expect(checkinSchema.safeParse({ ...base, note: 'x'.repeat(281) }).success).toBe(false);
  });
});
