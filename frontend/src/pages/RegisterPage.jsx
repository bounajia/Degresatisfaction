import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import { errorCode } from '../api/client';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(form);
      navigate('/survey');
    } catch (err) {
      setError(errorCode(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <h1>{t('register')}</h1>
        {error && <div className="alert alert-error">{t(`errors.${error}`)}</div>}
        <label className="field">
          <span>{t('fullName')}</span>
          <input value={form.fullName} maxLength={120} required onChange={set('fullName')} />
        </label>
        <label className="field">
          <span>{t('email')}</span>
          <input type="email" dir="ltr" value={form.email} maxLength={120} autoComplete="email" required
            placeholder="exemple@email.com" onChange={set('email')} />
        </label>
        <label className="field">
          <span>{t('password')}</span>
          <input type="password" value={form.password} minLength={6} autoComplete="new-password" required
            onChange={set('password')} />
          <small>{t('passwordHint')}</small>
        </label>
        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? t('loading') : t('register')}
        </button>
        <p className="auth-switch">
          {t('haveAccount')} <Link to="/login">{t('login')}</Link>
        </p>
        <Link to="/survey" className="btn btn-outline btn-block auth-anon">{t('answerWithoutAccount')}</Link>
      </form>
    </div>
  );
}
