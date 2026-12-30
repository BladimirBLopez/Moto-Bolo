const businessDateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' });

// Single source of truth for the business date used by promotions, banners,
// reports and transactions in America/La_Paz.
export function businessDay(date = new Date()) {
  return businessDateFormatter.format(date);
}

export function dayKey(date) {
  return businessDay(new Date(date));
}

export function sameBusinessDay(left, right) {
  return dayKey(left) === dayKey(right);
}
