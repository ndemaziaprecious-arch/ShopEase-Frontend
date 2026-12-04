export function formatCurrency(amount) {
  return new Intl.NumberFormat("fr-CM", {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(amount);
}
export function normalizeCameroonPhone(value) {
  const raw = String(value || '').replace(/[\s()-]/g, '');
  if (!raw) return '';
  if (raw.startsWith('+')) return raw;
  if (raw.startsWith('237')) return `+${raw}`;
  if (/^6\d{8}$/.test(raw)) return `+237${raw}`;
  return raw;
}
