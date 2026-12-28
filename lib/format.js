export function money(value) {
  const amount = Number(value);
  return 'Bs ' + (Number.isFinite(amount) ? amount : 0).toLocaleString('es-BO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}
