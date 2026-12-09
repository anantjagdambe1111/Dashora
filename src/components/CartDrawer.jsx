import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

const deliveryFee = (subtotal) => subtotal === 0 || subtotal >= 299 ? 0 : 25;

export default function CartDrawer({ open, onClose }) {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const navigate = useNavigate();
  const fee = deliveryFee(subtotal);

  function checkout() {
    onClose();
    navigate('/checkout');
  }

  return (
    <AnimatePresence>
      {open && <>
        <motion.button className="drawer-backdrop" aria-label="Close cart" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
        <motion.aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Shopping cart" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 280 }}>
          <div className="drawer-heading"><div><span className="eyebrow">YOUR LITTLE HAUL</span><h2>Your cart <span>({items.reduce((sum, item) => sum + item.quantity, 0)})</span></h2></div><button className="icon-button" onClick={onClose} aria-label="Close cart"><X size={21} /></button></div>
          {items.length === 0 ? <div className="empty-cart"><span className="empty-cart-icon"><ShoppingBag size={34} /></span><h3>Your basket is taking a breather</h3><p>Fill it with fresh favourites and we’ll be on our way.</p><button className="button button-dark" onClick={onClose}>Explore the shop <ArrowRight size={17} /></button></div> : <>
            <div className="cart-free-delivery">{subtotal >= 299 ? 'Lovely! You unlocked free delivery.' : `Add ₹${299 - subtotal} more for free delivery.`}<span className="delivery-progress"><i style={{ width: `${Math.min(subtotal / 299 * 100, 100)}%` }} /></span></div>
            <div className="drawer-items">{items.map((item) => <div className="drawer-item" key={item.id}>
              <img src={item.image} alt="" onError={(event) => { event.currentTarget.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=160&q=70'; }} />
              <div className="drawer-item-copy"><strong>{item.name}</strong><small>{item.detail}</small><b>₹{item.price * item.quantity}</b></div>
              <div className="drawer-quantity"><button aria-label={`Remove one ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity - 1)}>{item.quantity === 1 ? <Trash2 size={13} /> : <Minus size={13} />}</button><span>{item.quantity}</span><button aria-label={`Add one ${item.name}`} onClick={() => updateQuantity(item.id, item.quantity + 1)}><Plus size={13} /></button></div>
              <button className="remove-item" aria-label={`Remove ${item.name}`} onClick={() => removeItem(item.id)}><X size={15} /></button>
            </div>)}</div>
            <div className="cart-summary"><div><span>Subtotal</span><strong>₹{subtotal}</strong></div><div><span>Delivery fee</span><strong>{fee ? `₹${fee}` : 'FREE'}</strong></div><div className="cart-total"><span>Total</span><strong>₹{subtotal + fee}</strong></div><button className="button button-lime checkout-cta" onClick={checkout}>Continue to checkout <ArrowRight size={17} /></button><small className="demo-caption">Demo checkout · No payment required</small></div>
          </>}
        </motion.aside>
      </>}
    </AnimatePresence>
  );
}
