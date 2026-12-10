import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useCart } from '../context/CartContext';

export default function ProductCard({ product, index = 0 }) {
  const { items, addItem, updateQuantity } = useCart();
  const quantity = items.find((item) => item.id === product.id)?.quantity || 0;
  const stock = Number.isInteger(product.stock) ? product.stock : 0;

  return (
    <motion.article className="product-card" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-35px' }} transition={{ duration: 0.32, delay: (index % 4) * 0.04 }}>
      <div className="product-image-wrap">
        <img src={product.image} alt={product.name} loading="lazy" onError={(event) => { event.currentTarget.src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=640&q=80'; }} />
        {product.tag && <span className="product-tag">{product.tag}</span>}
      </div>
      <div className="product-info">
        <div className="product-price"><strong>₹{product.price}</strong>{product.originalPrice && <del>₹{product.originalPrice}</del>}</div>
        <h3>{product.name}</h3>
        <p>{product.detail}</p>
        {quantity === 0
          ? <button className="add-button" type="button" onClick={() => addItem(product)} disabled={stock === 0} aria-label={stock === 0 ? `${product.name} is out of stock` : `Add ${product.name}`}><Plus size={16} />{stock === 0 ? 'Sold out' : 'Add'}</button>
          : <div className="quantity-control"><button type="button" aria-label={`Remove one ${product.name}`} onClick={() => updateQuantity(product.id, quantity - 1)}>−</button><span>{quantity}</span><button type="button" aria-label={`Add one ${product.name}`} onClick={() => addItem(product)} disabled={quantity >= stock}>+</button></div>}
      </div>
    </motion.article>
  );
}
