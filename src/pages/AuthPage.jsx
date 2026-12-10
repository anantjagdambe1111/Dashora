import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { user, loading, authError, signIn, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (!loading && user) return <Navigate to="/account" replace />;

  async function submit(event) {
    event.preventDefault();
    setFormError('');
    const form = new FormData(event.currentTarget);
    const details = Object.fromEntries(form.entries());

    if (isRegister && details.password !== details.confirmPassword) {
      setFormError('Those passwords don’t match. Give it another try.');
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({
          name: details.name,
          email: details.email,
          phone: details.phone,
          address: details.address,
          password: details.password,
        });
        navigate('/account', { replace: true });
      } else {
        await signIn({ email: details.email, password: details.password });
        navigate(location.state?.from?.pathname || '/account', { replace: true });
      }
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <Link to="/" className="brand brand-auth"><img src="/dashora-mark.svg" alt="" /><span>DASHORA<small>FRESHNESS MEETS SPEED</small></span></Link>
        <div className="auth-visual-copy"><span className="auth-spark">✳</span><span className="eyebrow">YOUR DAY, A LITTLE LIGHTER</span><h1>Good things,<br /><em>closer to you.</em></h1><p>Your favourites are just around the corner. Pop in whenever you like.</p></div>
        <div className="auth-visual-photo"><img src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80" alt="Fresh produce at a local market" /></div>
        <span className="auth-visual-note"><ShieldCheck size={14} /> Your account stays yours</span>
      </section>
      <section className="auth-content">
        <Link to="/" className="auth-back"><ArrowLeft size={15} /> Back to the shop</Link>
        <div className="auth-card">
          <span className="eyebrow">{isRegister ? 'A FRESH START' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? <>Join the <em>neighbourhood.</em></> : <>Good to see <em>you again.</em></>}</h2>
          <p className="auth-intro">{isRegister ? 'Create your Dashora account and keep your everyday favourites close.' : 'Sign in to pick up right where you left off.'}</p>
          {(formError || authError) && <p className="auth-error" role="alert">{formError || authError}</p>}
          <form onSubmit={submit}>
            {isRegister && <>
              <label className="auth-label">Full name<input name="name" autoComplete="name" placeholder="e.g. Ananya Sharma" minLength="2" maxLength="70" required /></label>
            </>}
            <label className="auth-label">Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength="254" required /></label>
            {isRegister && <>
              <label className="auth-label">Mobile number<input name="phone" type="tel" autoComplete="tel-national" inputMode="numeric" placeholder="10-digit Indian number" pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" maxLength="10" required /></label>
              <label className="auth-label">Delivery address <span>OPTIONAL</span><textarea name="address" autoComplete="street-address" rows="2" maxLength="240" placeholder="Flat, street, area..." /></label>
            </>}
            <label className="auth-label">{isRegister ? 'Create a password' : 'Password'}
              <span className="password-field"><input name="password" type={showPassword ? 'text' : 'password'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 10 : 1} maxLength="128" placeholder={isRegister ? 'At least 10 characters' : 'Your password'} required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>
            </label>
            {isRegister && <label className="auth-label">Confirm password<input name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength="10" maxLength="128" placeholder="Type it once more" required /></label>}
            {isRegister && <p className="password-hint">Use 10–128 characters. Your password is stored as a salted hash, never in your browser.</p>}
            <button className="button button-lime auth-submit" type="submit" disabled={submitting}>{submitting ? 'One moment…' : isRegister ? 'Create my account' : 'Sign in'} {!submitting && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New around here?'} <Link to={isRegister ? '/signin' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
          <p className="auth-demo-note">Dashora demo account · No emails or real deliveries are sent.</p>
        </div>
      </section>
    </main>
  );
}
