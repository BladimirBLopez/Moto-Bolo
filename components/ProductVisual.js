export default function ProductVisual({ product, small = false }) {
  if (product.image) return <div className={'product-visual ' + (small ? 'small' : '')}><img src={product.image} alt=""/></div>;
  return <div className={'product-visual ' + (product.color || 'gold') + (small ? ' small' : '')}>
    <svg viewBox="0 0 38 62" aria-hidden="true"><path d="M14 3h10v13c0 5 2 7 6 10 3 3 4 6 4 11v20q0 3-3 3H7q-3 0-3-3V37c0-5 1-8 4-11 4-3 6-5 6-10Z" fill="currentColor" opacity=".88"/><path d="M13 3h12v7H13z" fill="currentColor"/><path d="M8 34h22v16H8z" fill="#fff" opacity=".75"/><path d="M12 40h14M15 44h8" stroke="currentColor" strokeWidth="1.5"/></svg>
  </div>;
}
