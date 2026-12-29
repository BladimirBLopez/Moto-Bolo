import { money } from '../lib/format';

export default function ReserveFund({ fund, periodCost }) {
  const used = fund.reserved > 0 ? Math.min(100, Math.max(0, fund.restocked / fund.reserved * 100)) : 0;
  const short = fund.balance < 0;
  return <section className="card reserve-fund">
    <div className="reserve-main">
      <h3>{short ? 'Repuesto por encima de lo vendido' : 'Dinero para reponer, no disponer'}</h3>
      <strong className={short ? 'over' : ''}>{money(Math.abs(fund.balance))}</strong>
      <div className="reserve-bar" role="img" aria-label={`Repuesto ${Math.round(used)}% de lo apartado`}><i style={{ width: used + '%' }}/></div>
    </div>
    <dl>
      <div><dt>Apartado por ventas</dt><dd>{money(fund.reserved)}</dd></div>
      <div><dt>Pagado en mercadería</dt><dd>{money(fund.restocked)}</dd></div>
      <div><dt>Apartado en este período</dt><dd>{money(periodCost)}</dd></div>
      <div><dt>Deuda con proveedores</dt><dd>{money(fund.owed)}</dd></div>
    </dl>
  </section>;
}
