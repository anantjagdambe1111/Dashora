import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Clock3, PackageCheck } from 'lucide-react';

export default function OrderConfirmation() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const order = state?.order;

  if (!order) return <main className="checkout-page"><div className="checkout-empty"><span>🧾</span><h1>No order to show just yet.</h1><p>Place a demo order and we’ll bring you right back here.</p><button className="button button-dark" onClick={() => navigate('/')}>Back to the shop <ArrowRight size={17} /></button></div></main>;

  return <main className="confirmation-page"><div className="confirmation-card">
    <div className="confirmation-check"><Check size={31} /></div><span className="eyebrow">THAT’S A WRAP</span><h1>Order placed.<br /><em>Day made.</em></h1><p className="confirmation-lead">Thanks, {order.name.split(' ')[0]}. Your demo order is all set.</p>
    <div className="confirmation-delivery"><span><Clock3 size={20} /></span><div><strong>Estimated delivery: 10 minutes</strong><small>That’s the Dashora promise (in this demo, anyway).</small></div></div>
    <div className="confirmation-details"><div className="confirmation-order-number"><span>DEMO ORDER ID</span><strong>{order.id}</strong></div><div className="confirmation-items">{order.items.map((item) => <div key={item.id}><span>{item.quantity} × {item.name}</span><strong>₹{item.price * item.quantity}</strong></div>)}</div><div className="confirmation-total"><span>Total</span><strong>₹{order.total}</strong></div></div>
    <div className="confirmation-disclaimer"><PackageCheck size={18} /><span>This is a demo confirmation. No payment was taken and no delivery has been scheduled.</span></div>
    <button className="button button-dark confirmation-home" onClick={() => navigate('/')}>Back to Dashora <ArrowRight size={17} /></button>
  </div></main>;
}
