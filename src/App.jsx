import { useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import CartDrawer from './components/CartDrawer';
import { useAuth } from './context/AuthContext';
import Account from './pages/Account';
import AuthPage from './pages/AuthPage';
import Home from './pages/Home';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import AdminDashboard from './pages/AdminDashboard';

function AccountRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <main className="auth-loading" role="status">Checking your Dashora account…</main>;
  if (!user) return <Navigate to="/signin" state={{ from: location }} replace />;
  return <Account />;
}

export default function App() {
  const [cartOpen, setCartOpen] = useState(false);
  const location = useLocation();
  const isAdminPage = location.pathname === '/admin';

  return (
    <>
      {!isAdminPage && <Header onCartClick={() => setCartOpen(true)} />}
      <Routes>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/" element={<Home />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/order-confirmation" element={<OrderConfirmation key={location.key} />} />
        <Route path="/signin" element={<AuthPage mode="signin" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/account" element={<AccountRoute />} />
        <Route path="*" element={<Home />} />
      </Routes>
      {!isAdminPage && <Footer />}
      {!isAdminPage && <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />}
    </>
  );
}
