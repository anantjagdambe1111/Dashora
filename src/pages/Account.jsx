import { useEffect, useState } from 'react';
import { ArrowRight, LogOut, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Account() {
  const { user, authError, signOut, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone, address: user.address || '' });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setForm({ name: user.name, phone: user.phone, address: user.address || '' });
  }, [user]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setMessage('');
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      await updateProfile(form);
      setMessage('Your details are saved.');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function leaveAccount() {
    setSigningOut(true);
    try {
      await signOut();
    } catch (signOutError) {
      setError(signOutError.message);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main className="account-page">
      <div className="account-topline"><span className="eyebrow">A LITTLE MORE ABOUT YOU</span><button className="account-signout" type="button" onClick={leaveAccount} disabled={signingOut}><LogOut size={15} /> {signingOut ? 'Signing out…' : 'Sign out'}</button></div>
      <div className="account-heading"><span className="account-avatar"><UserRound size={23} /></span><div><h1>Your <em>profile.</em></h1><p>Your Dashora details, all in one place.</p></div></div>
      <div className="account-layout">
        <aside className="account-welcome"><span className="eyebrow">HELLO, {user.name.split(' ')[0].toUpperCase()}</span><h2>Make yourself<br /><em>at home.</em></h2><p>Your saved details make your next visit feel a little more like yours.</p><span className="account-spark">✳</span></aside>
        <section className="account-card">
          <div className="account-card-heading"><div><h2>Personal details</h2><p>Update how we know you.</p></div><span className="account-card-index">01</span></div>
          {authError && <p className="auth-error" role="alert">{authError}</p>}
          <form onSubmit={saveProfile}>
            <label className="auth-label">Full name<input name="name" autoComplete="name" value={form.name} onChange={updateField} minLength="2" maxLength="70" required /></label>
            <label className="auth-label">Email address<input value={user.email} readOnly aria-describedby="email-note" /></label>
            <small className="field-note" id="email-note">Email address can’t be changed in this demo.</small>
            <label className="auth-label">Mobile number<input name="phone" type="tel" autoComplete="tel-national" inputMode="numeric" value={form.phone} onChange={updateField} pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" maxLength="10" required /></label>
            <label className="auth-label">Delivery address <span>OPTIONAL</span><textarea name="address" autoComplete="street-address" rows="3" maxLength="240" value={form.address} onChange={updateField} placeholder="Flat, street, area..." /></label>
            {(error || authError) && <p className="auth-error" role="alert">{error || authError}</p>}
            {message && <p className="auth-success" role="status">{message}</p>}
            <button className="button button-lime account-save" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save my details'} {!saving && <ArrowRight size={17} />}</button>
          </form>
          <div className="account-member-note">A Dashora member since {new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</div>
        </section>
      </div>
    </main>
  );
}
