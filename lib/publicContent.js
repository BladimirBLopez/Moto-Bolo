export function publicProtocolLabel(title) {
  const match = String(title || '').match(/^\s*protocolo\s+[a-z0-9]+/i);
  return match ? match[0].trim().replace(/\s+/g, ' ') : 'Protocolo';
}

export function uniquePublicProtocolLabels(items, titleKey = 'titulo') {
  const totals = new Map();
  const labels = items.map(item => {
    const label = publicProtocolLabel(item[titleKey]);
    totals.set(label, (totals.get(label) || 0) + 1);
    return { ...item, [titleKey]: label };
  });
  const seen = new Map();
  return labels.map(item => {
    const label = item[titleKey];
    const number = (seen.get(label) || 0) + 1;
    seen.set(label, number);
    return totals.get(label) > 1 && number > 1
      ? { ...item, [titleKey]: `${label} · ${number}` }
      : item;
  });
}
