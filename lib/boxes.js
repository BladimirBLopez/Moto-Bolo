// El stock se guarda en unidades; esto solo lo muestra en cajas.
export function inBoxes(qty, box) {
  if (!box || qty < box) return `${qty} uds.`;
  const boxes = Math.floor(qty / box), rest = qty % box;
  return `${boxes} ${boxes === 1 ? 'caja' : 'cajas'}${rest ? ` + ${rest} uds.` : ''}`;
}
