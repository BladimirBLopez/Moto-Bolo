import { PAYMENTS } from './payments.js';
// Lo único que un cajero puede pedir. Todo lo demás se rechaza.
const payments = PAYMENTS;
const amount = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;

export function cashierAction(body) {
  const requestId = typeof body?.requestId === 'string' && body.requestId.length <= 80 ? body.requestId : null;
  if (!requestId) return null;
  if (body.type === 'open' && amount(body.initial)) return { type: 'cash', initial: body.initial, requestId };
  if (body.type === 'close' && amount(body.counted)) return { type: 'cash', counted: body.counted, requestId };
  if (body.type === 'sale' && payments.includes(body.payment) && Array.isArray(body.items) && body.items.length
    && body.items.every(i => Number.isInteger(i.productId) && Number.isInteger(i.qty) && i.qty > 0))
    return { type: 'sale', payment: body.payment, items: body.items.map(({ productId, qty }) => ({ productId, qty })), requestId };
  return null;
}
