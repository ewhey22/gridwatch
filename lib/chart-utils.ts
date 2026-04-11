/** Full datetime label used in chart tooltips: "Sun, 20 Apr, 14:00" */
export function fmtFull(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

/** Shared 48 h window: today 00:00 → today + 48 h */
export function windowBounds(): { from: number; to: number } {
  const from = new Date();
  from.setHours(0, 0, 0, 0);
  return { from: from.getTime(), to: from.getTime() + 48 * 60 * 60 * 1000 };
}

/** Timestamps at 4-hour intervals between from and to (inclusive) */
export function ticksEvery4h(from: number, to: number): number[] {
  const ticks: number[] = [];
  for (let t = from; t <= to; t += 4 * 60 * 60 * 1000) ticks.push(t);
  return ticks;
}

/** X-axis tick label: day label at midnight, HH:MM otherwise */
export function tickFmt(ts: number): string {
  const d = new Date(ts);
  if (d.getHours() === 0 && d.getMinutes() === 0) {
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  }
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
