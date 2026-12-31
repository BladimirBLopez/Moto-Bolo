export function normalizeBoliviaPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';

  return digits.startsWith('591') && digits.length > 8
    ? digits
    : `591${digits}`;
}
