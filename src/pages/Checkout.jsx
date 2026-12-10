import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const deliveryFee = subtotal === 0 || subtotal >= 299 ? 0 : 25;

  async function placeOrder(event) {
    event.preventDefault();
    if (!items.length) return;
    const form = new FormData(event.currentTarget);
    const phone = String(form.get('phone')).replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(form.get('name')).trim(),
          phone,
          address: String(form.get('address')).trim(),
          items: items.map(({ id, quantity }) => ({ id, quantity })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not place your order.');
      clearCart();
      navigate('/order-confirmation', { state: { order: result.order } });
    } catch (requestError) {
      setError(requestError.message || 'Could not reach the order service. Please try again.');
      setSubmitting(false);
    }
  }

  if (!items.length) return <main className="checkout-page"><div className="checkout-empty"><span>🧺</span><h1>Your basket’s looking a little light.</h1><p>Add a few fresh favourites before you check out.</p><Link className="button button-dark" to="/">Back to the shop <ArrowRight size={17} /></Link></div></main>;

  return (
    <main className="checkout-page">
      <div className="checkout-top"><Link to="/" className="back-link"><ArrowLeft size={16} /> Back to the shop</Link><span className="checkout-secure">DEMO CHECKOUT · NO PAYMENT REQUIRED</span></div>
      <div className="checkout-title"><span className="eyebrow">JUST A FEW DETAILS</span><h1>Make it <em>yours.</em></h1><p>Where should we bring all the good stuff?</p></div>
      <form className="checkout-layout" onSubmit={placeOrder}>
        <div className="checkout-form-card">
          <div className="form-section-title"><span>01</span><div><h2>Delivery details</h2><p>We’ll need somewhere to find you.</p></div></div>
          <label className="form-label">Your name<input name="name" placeholder="e.g. Ananya Sharma" autoComplete="name" required minLength="2" maxLength="70" /></label>
          <label className="form-label">Mobile number<div className="phone-input"><span>🇮🇳 +91</span><input name="phone" type="tel" placeholder="98765 43210" autoComplete="tel-national" inputMode="numeric" required maxLength="14" /></div></label>
          <label className="form-label">Delivery address<textarea name="address" placeholder="House / flat, street, landmark, area..." autoComplete="street-address" rows="3" required minLength="8" maxLength="240" /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="demo-notice"><CheckCircle2 size={18} /><span><strong>Just so you know</strong><br />This is a demo order. No payment will be taken and nothing will be delivered.</span></div>
        </div>
        <aside className="order-summary-card"><span className="eyebrow">YOUR LITTLE HAUL</span><h2>Order summary <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2><div className="checkout-items">{items.map((item) => <div className="checkout-item" key={item.id}><img src={item.image} alt="" /><span>{item.name}<small>Qty {item.quantity}</small></span><strong>₹{item.price * item.quantity}</strong></div>)}</div><div className="summary-lines"><div><span>Subtotal</span><strong>₹{subtotal}</strong></div><div><span>Delivery</span><strong>{deliveryFee ? `₹${deliveryFee}` : 'FREE'}</strong></div><div className="summary-total"><span>Total to pay</span><strong>₹{subtotal + deliveryFee}</strong></div></div><button className="button button-lime place-order-button" type="submit" disabled={submitting}>{submitting ? 'Placing your demo order…' : 'Place demo order'} {!submitting && <ArrowRight size={17} />}</button><small className="demo-caption">No real payment or delivery is initiated.</small></aside>
      </form>
    </main>
  );
}
