const CURRENCY_CODE = /^[A-Za-z]{3}$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TIME_ONLY = /^\d{2}:\d{2}(:\d{2})?$/;

function toDate(value: string): Date | null {
  let input = value.trim();
  if (DATE_ONLY.test(input)) {
    input = `${input}T00:00:00`;
  } else if (TIME_ONLY.test(input)) {
    input = `1970-01-01T${input}`;
  }
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatMoney(value: number | null | undefined, currencyCode?: string | null): string {
  const amount = Number(value ?? 0);
  if (currencyCode && CURRENCY_CODE.test(currencyCode)) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: currencyCode.toUpperCase(),
      }).format(amount);
    } catch {
      return amount.toFixed(2);
    }
  }
  return amount.toFixed(2);
}

export function formatDate(value?: string | null): string {
  if (!value) {
    return '';
  }
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export function formatTime(value?: string | null): string {
  if (!value) {
    return '';
  }
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatDateTime(value?: string | null): string {
  if (!value) {
    return '';
  }
  const date = toDate(value);
  if (!date) {
    return '';
  }
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function humanizeEnum(value?: string | null): string {
  if (!value) {
    return '';
  }
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
