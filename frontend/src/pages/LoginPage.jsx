import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import { errorCode } from '../api/client';

export default function LoginPage() {
  const { user, login } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      navigate(u.role === 'ADMIN' ? '/admin' : '/survey');
    } catch (err) {
      setError(errorCode(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <img className="auth-logo" src="/logo-settat.png" alt="Ville de Settat - مدينة سطات" />
        <h1>{t('login')}</h1>
        <p className="muted auth-note">{t('adminOrAccount')}</p>
        {error && <div className="alert alert-error">{t(`errors.${error}`)}</div>}
        <label className="field">
          <span>{t('email')}</span>
          {/* type text : les anciens comptes et "admin" se connectent encore avec leur identifiant */}
          <input type="text" inputMode="email" dir="ltr" value={form.email} autoComplete="username" required
            placeholder="exemple@email.com"
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="field">
          <span>{t('password')}</span>
          <input type="password" value={form.password} autoComplete="current-password" required
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? t('loading') : t('login')}
        </button>
        <p className="auth-switch">
          {t('noAccount')} <Link to="/register">{t('register')}</Link>
        </p>
        <Link to="/survey" className="btn btn-outline btn-block auth-anon">{t('answerWithoutAccount')}</Link>
      </form>
    </div>
  );
}
