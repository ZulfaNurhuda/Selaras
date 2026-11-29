// buildMonthGrid menyusun kalender bulanan (array hari, null untuk sel kosong
// di awal/akhir bulan) dari daftar check-in, dipakai kalender heatmap Beranda.
// Fungsi murni supaya mudah diuji tanpa komponen.
export type DayCell = { date: string; mood: number } | null;

export function buildMonthGrid(
  year: number,
  month: number,
  checkins: { date: string; mood: number }[],
): DayCell[] {
  const byDate = new Map(checkins.map((c) => [c.date, c.mood]));
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = firstDay.getDay();

  const cells: DayCell[] = Array.from({ length: leadingBlanks }, () => null);
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const mood = byDate.get(dateStr);
    cells.push(mood !== undefined ? { date: dateStr, mood } : null);
  }
  return cells;
}

export function moodColor(mood: number, palette: readonly string[]): string {
  const idx = Math.min(Math.max(Math.round(mood) - 1, 0), palette.length - 1);
  return palette[idx] ?? palette[0] ?? '#999999';
}
