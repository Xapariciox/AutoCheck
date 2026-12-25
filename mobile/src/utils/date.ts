const MONTHS = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];
const pad = (value: number) => String(value).padStart(2, '0');

/** Fecha del calendario del movil en formato del contrato: 2026-12-25. */
export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const todayIso = () => toIsoDate(new Date());

export function monthsAgoIso(months: number) {
  const date = new Date();
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() - months);
  // El 31 de marzo menos un mes es el ultimo dia de febrero, no el 3 de marzo
  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate();
  date.setDate(Math.min(day, lastDay));
  return toIsoDate(date);
}

/** "2026-11-12" o con hora -> "12 nov 2026". */
export function formatDate(iso: string) {
  const date = iso.length > 10 ? toIsoDate(new Date(iso)) : iso;
  const [year, month, day] = date.split('-').map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function formatDateTime(iso: string) {
  const date = new Date(iso);
  return `${formatDate(iso)}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Lo que se ve en el campo: "2026-11-12" -> "12/11/2026". */
export const isoToInput = (iso: string) => iso.split('-').reverse().join('/');

/** Pone las barras solas segun se escribe. */
export const maskDate = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)]
    .filter(Boolean)
    .join('/');
};

/** "12/11/2026" -> "2026-11-12". Nulo si no es una fecha que exista. */
export function inputToIso(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const [, day, month, year] = match;
  const iso = `${year}-${month}-${day}`;
  return toIsoDate(new Date(Number(year), Number(month) - 1, Number(day))) ===
    iso
    ? iso
    : null;
}
