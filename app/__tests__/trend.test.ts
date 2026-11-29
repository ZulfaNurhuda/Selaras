import { buildMonthGrid, moodColor } from '../src/features/wellbeing/trend';

describe('buildMonthGrid', () => {
  it('menyusun sel kosong di awal bulan sesuai hari dalam seminggu', () => {
    // 2026-11-01 jatuh pada hari Minggu (index 0), jadi tidak ada sel kosong di depan.
    const grid = buildMonthGrid(2026, 10, []);
    expect(grid[0]).toBeNull();
    expect(grid.length).toBeGreaterThanOrEqual(30);
  });

  it('mengisi sel dengan mood dari check-in yang cocok tanggalnya', () => {
    const grid = buildMonthGrid(2026, 10, [{ date: '2026-11-15', mood: 4 }]);
    const cell = grid.find((c) => c?.date === '2026-11-15');
    expect(cell).toEqual({ date: '2026-11-15', mood: 4 });
  });

  it('hari tanpa check-in tetap null, bukan dianggap mood 0', () => {
    const grid = buildMonthGrid(2026, 10, [{ date: '2026-11-15', mood: 4 }]);
    const other = grid.find((c, i) => grid[i] !== null && c?.date !== '2026-11-15');
    expect(other).toBeUndefined();
  });
});

describe('moodColor', () => {
  const palette = ['a', 'b', 'c', 'd', 'e'] as const;

  it('memetakan mood 1..5 ke indeks warna yang sesuai', () => {
    expect(moodColor(1, palette)).toBe('a');
    expect(moodColor(3, palette)).toBe('c');
    expect(moodColor(5, palette)).toBe('e');
  });

  it('membulatkan nilai desimal ke indeks terdekat', () => {
    expect(moodColor(3.6, palette)).toBe('d');
  });

  it('nilai di luar rentang tetap dijepit (clamp), tidak error', () => {
    expect(moodColor(0, palette)).toBe('a');
    expect(moodColor(10, palette)).toBe('e');
  });
});
