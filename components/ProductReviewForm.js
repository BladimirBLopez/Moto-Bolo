'use client';

import { useState } from 'react';

export default function ProductReviewForm({ productId }) {
  const [name, setName] = useState('');
  const [rating, setRating] = useState(0);
  const [timeUsed, setTimeUsed] = useState('');
  const [comment, setComment] = useState('');
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch('/api/store/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, name, rating, timeUsed, comment, website }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'No se pudo enviar tu opinión.');
      setMessage({ type: 'success', text: 'Gracias por compartir tu opinión. Se publicará después de revisarla.' });
      setName('');
      setRating(0);
      setTimeUsed('');
      setComment('');
    } catch (error) {
      setMessage({ type: 'error', text: error.message || 'No se pudo conectar con el servidor.' });
    } finally {
      setBusy(false);
    }
  }

  return <form className="public-review-form" onSubmit={submit}>
    <h3>Comparte tu opinión</h3>
    <p>Las opiniones pasan por revisión antes de publicarse. Son experiencias personales, no consejo médico.</p>
    <label className="review-honeypot" aria-hidden="true">Sitio web
      <input tabIndex={-1} autoComplete="off" value={website} onChange={event => setWebsite(event.target.value)} />
    </label>
    <label>Tu nombre
      <input required minLength={2} maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder="Nombre" />
    </label>
    <fieldset>
      <legend>Calificación</legend>
      <div className="review-stars">{[1, 2, 3, 4, 5].map(value => <button key={value} type="button" aria-label={`${value} estrellas`} aria-pressed={rating === value} onClick={() => setRating(value)}>{rating >= value ? '★' : '☆'}</button>)}</div>
    </fieldset>
    <label>Tiempo de uso
      <select value={timeUsed} onChange={event => setTimeUsed(event.target.value)}>
        <option value="">Prefiero no indicarlo</option>
        <option>Menos de 1 mes</option>
        <option>1 a 3 meses</option>
        <option>Más de 3 meses</option>
      </select>
    </label>
    <label>Tu experiencia
      <textarea required minLength={5} maxLength={1000} rows={4} value={comment} onChange={event => setComment(event.target.value)} placeholder="Cuéntanos tu experiencia con este producto." />
    </label>
    {message && <p className={`review-form-message is-${message.type}`} role="status">{message.text}</p>}
    <button className="review-submit" type="submit" disabled={busy || rating < 1}>{busy ? 'Enviando…' : 'Enviar opinión'}</button>
  </form>;
}
