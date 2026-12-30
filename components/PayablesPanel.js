'use client';

import { useState } from 'react';
import { PAYMENTS } from '../lib/payments.js';
import { purchaseBalance } from '../lib/commerce';
import { money } from '../lib/format';
import AdminSelect from './AdminSelect';
import { Icon } from '../lib/icons';

const date = value => new Date(value).toLocaleDateString('es-BO');

export default function PayablesPanel({ data, act, busy }) {
  const [purchaseId, setPurchaseId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentVersion, setPaymentVersion] = useState(0);
  const commerce = data.commerce;
  const supplierName = id => data.business.suppliers.find(s => s.id === id)?.name || 'Proveedor sin nombre';
  const creditPurchases = data.business.purchases.filter(p => p.payment === 'Por pagar')
    .map(p => ({ ...p, balance: purchaseBalance(p, commerce.payments) }));
  const openPurchases = creditPurchases.filter(p => p.balance > 0);
  const selected = openPurchases.find(p => p.id === Number(purchaseId));
  const selectedBalance = selected?.balance || 0;
  const outstanding = creditPurchases.reduce((sum, purchase) => sum + purchase.balance, 0);
  const creditTotal = creditPurchases.reduce((sum, purchase) => sum + purchase.total, 0);
  const paidTotal = Math.max(0, creditTotal - outstanding);
  const supplierCount = new Set(openPurchases.map(p => p.supplierId)).size;

  function selectPurchase(value) {
    setPurchaseId(value);
    const purchase = openPurchases.find(item => item.id === Number(value));
    setAmount(purchase ? String(purchase.balance) : '');
  }

  async function submitPayment(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (await act({
      type: 'supplierPayment',
      purchaseId: Number(purchaseId),
      amount: Number(amount),
      payment: form.get('payment')
    }, 'Pago registrado.')) {
      setPurchaseId('');
      setAmount('');
      setPaymentVersion(version => version + 1);
    }
  }

  return <div className="payables-workspace">
    <div className="payables-kpis" aria-label="Resumen de cuentas por pagar">
      <div className="payables-kpi danger"><span>Saldo pendiente</span><strong>{money(outstanding)}</strong><small>Por pagar a proveedores</small></div>
      <div className="payables-kpi warning"><span>Compras a crédito</span><strong>{money(creditTotal)}</strong><small>{creditPurchases.length} compras registradas</small></div>
      <div className="payables-kpi success"><span>Pagado</span><strong>{money(paidTotal)}</strong><small>Abonos acumulados</small></div>
      <div className="payables-kpi info"><span>Proveedores activos</span><strong>{supplierCount}</strong><small>Con saldo pendiente</small></div>
    </div>

    <div className="payables-main-grid">
      <section className="card payables-table-card">
        <div className="payables-card-head"><div><span className="kicker">CONTROL DE DEUDA</span><h3>Saldos por compra</h3><p>Consulta qué compras siguen pendientes y paga desde aquí.</p></div><span className="payables-count">{openPurchases.length} abiertas</span></div>
        <div className="table-scroll payables-table"><table>
          <thead><tr><th>Compra</th><th>Proveedor</th><th>Fecha</th><th className="right">Total</th><th className="right">Saldo</th><th>Acción</th></tr></thead>
          <tbody>{creditPurchases.length ? creditPurchases.map(p => <tr key={p.id}>
            <td><b>#{p.id}</b><small>{p.reference || 'Sin referencia'}</small></td>
            <td>{supplierName(p.supplierId)}</td>
            <td>{date(p.date)}</td>
            <td className="right">{money(p.total)}</td>
            <td className="right"><span className={`payable-status ${p.balance > 0 ? 'pending' : 'paid'}`}>{money(p.balance)}</span></td>
            <td>{p.balance > 0 ? <button type="button" className="subtle payables-pay-button" onClick={() => { selectPurchase(String(p.id)); document.getElementById('payables-payment-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>Pagar</button> : <span className="payables-paid"><Icon name="check" size={14}/> Pagada</span>}</td>
          </tr>) : <tr><td colSpan="6" className="payables-empty">No hay compras a crédito registradas.</td></tr>}</tbody>
        </table></div>
      </section>

      <section className="card payables-payment-card" id="payables-payment-form" key={paymentVersion}>
        <div className="payables-card-head"><div><span className="kicker">ABONO A PROVEEDOR</span><h3>Registrar pago</h3><p>Aplica un abono a una compra pendiente.</p></div><Icon name="cash" size={22}/></div>
        <form onSubmit={submitPayment}>
          <label>Compra pendiente<AdminSelect name="purchase" value={purchaseId} required onChange={event => selectPurchase(event.target.value)}>
            <option value="">Seleccionar compra</option>{openPurchases.map(p => <option key={p.id} value={p.id}>#{p.id} · {supplierName(p.supplierId)} · {money(p.balance)}</option>)}
          </AdminSelect></label>
          <div className="payables-balance-preview"><span>Saldo de la compra</span><strong>{selected ? money(selectedBalance) : '—'}</strong></div>
          <label>Importe (Bs)<input name="amount" type="number" min=".01" step=".01" max={selectedBalance || undefined} value={amount} onChange={event => setAmount(event.target.value)} required/></label>
          <label>Medio de pago<AdminSelect name="payment">{PAYMENTS.map(payment => <option key={payment}>{payment}</option>)}</AdminSelect></label>
          <button className="primary full" disabled={busy || !selected || selectedBalance <= 0}>Registrar pago</button>
        </form>
      </section>
    </div>

    <section className="card payables-history-card">
      <div className="payables-card-head"><div><span className="kicker">MOVIMIENTOS</span><h3>Pagos realizados</h3><p>Historial de abonos registrados a proveedores.</p></div><span className="payables-count">{commerce.payments.length} pagos</span></div>
      <div className="table-scroll payables-table"><table>
        <thead><tr><th>Pago</th><th>Compra</th><th>Proveedor</th><th>Fecha</th><th>Medio</th><th className="right">Importe</th></tr></thead>
        <tbody>{commerce.payments.length ? [...commerce.payments].sort((a, b) => new Date(b.date) - new Date(a.date)).map(payment => {
          const purchase = data.business.purchases.find(item => item.id === payment.purchaseId);
          return <tr key={payment.id}><td><b>#{payment.id}</b></td><td>Compra #{payment.purchaseId}</td><td>{purchase ? supplierName(purchase.supplierId) : '—'}</td><td>{date(payment.date)}</td><td><span className="payable-method">{payment.payment}</span></td><td className="right"><b>{money(payment.amount)}</b></td></tr>;
        }) : <tr><td colSpan="6" className="payables-empty">Todavía no hay pagos registrados.</td></tr>}</tbody>
      </table></div>
    </section>
  </div>;
}
