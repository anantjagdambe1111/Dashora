import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDown, Check, MapPin, Search, ShoppingBag, UserRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const deliveryAreas = ['Indiranagar', 'Koramangala', 'Jubilee Hills'];

export default function Header({ onCartClick }) {
  const { itemCount } = useCart();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [deliveryArea, setDeliveryArea] = useState(deliveryAreas[0]);
  const [locationsOpen, setLocationsOpen] = useState(false);
  const navigate = useNavigate();

  function submitSearch(event) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/?q=${encodeURIComponent(query)}` : '/');
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <header className="site-header">
      <div className="announcement"><span className="announcement-dot" /> Your neighbourhood, on your doorstep in <strong>10 minutes</strong><span className="announcement-spark">✳</span></div>
      <div className="header-main">
        <Link to="/" className="brand" aria-label="Dashora home">
          <img src="/dashora-mark.svg" alt="" />
          <span>DASHORA<small>FRESHNESS MEETS SPEED</small></span>
        </Link>
        <button className="location-button" type="button" aria-expanded={locationsOpen} onClick={() => setLocationsOpen((open) => !open)} aria-label={`Delivery location: ${deliveryArea}, Bengaluru`}>
          <span className="location-icon"><MapPin size={17} /></span>
          <span className="location-copy"><small>DELIVERING TO</small><strong>{deliveryArea}, Bengaluru</strong></span>
          <ArrowDown size={14} />
        </button>
        {locationsOpen && <div className="location-menu" role="menu" aria-label="Choose delivery area">{deliveryAreas.map((area) => <button key={area} type="button" role="menuitem" onClick={() => { setDeliveryArea(area); setLocationsOpen(false); }}><span>{area}, Bengaluru</span>{deliveryArea === area && <Check size={15} />}</button>)}</div>}
        <form className="search-form" onSubmit={submitSearch}>
          <Search size={18} />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search fruits, milk, snacks..." aria-label="Search products" />
          {search && <button className="search-clear" type="button" aria-label="Clear search" onClick={() => { setSearch(''); navigate('/'); }}><X size={15} /></button>}
          <button className="search-submit" type="submit">Search</button>
        </form>
        <Link className="profile-button" to={user ? '/account' : '/signin'} aria-label={user ? `Your account, ${user.name}` : 'Sign in to Dashora'}><UserRound size={20} /><span>{user ? user.name.split(' ')[0] : 'Sign in'}</span></Link>
        <button className="cart-button" type="button" onClick={onCartClick} aria-label={`Open cart, ${itemCount} items`}>
          <ShoppingBag size={20} /><span>Cart</span>{itemCount > 0 && <span className="cart-count">{itemCount}</span>}
        </button>
      </div>
    </header>
  );
}
