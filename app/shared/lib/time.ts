export function timeAgo(ts: number) {
  const diff = Math.round((Date.now() - ts) / 1000);
  const abs = Math.abs(diff);
  if (abs < 60) return 'только что';
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, 'minute'],
    [60 * 60, 'hour'],
    [60 * 60 * 24, 'day'],
  ];
  const rtf = new Intl.RelativeTimeFormat('ru', { numeric: 'auto' });
  if (abs < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
  return rtf.format(-Math.round(diff / 86400), 'day');
}
