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

export function publicProtocolCards(protocols) {
  // Only collapse identical public cards. Keep every original link addressable.
  const cards = new Map();
  for (const row of protocols) {
    const label = publicProtocolLabel(row.titulo);
    const identity = [label==='Protocolo'?row.id:label,row.applications || [],row.products.map(p=>p.id).sort()];
    let key = JSON.stringify(identity);
    const existing = cards.get(key);
    if (existing?.image && row.image && existing.image!==row.image) key = JSON.stringify([...identity,row.image]);
    if (!cards.has(key)) cards.set(key,{...row,sourceIds:[]});
    cards.get(key).image ||= row.image;
    cards.get(key).sourceIds.push(String(row.id));
  }
  return uniquePublicProtocolLabels([...cards.values()]);
}
