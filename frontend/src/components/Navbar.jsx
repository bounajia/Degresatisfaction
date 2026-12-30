import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useLang } from '../i18n/LanguageContext';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { t, lang, toggle } = useLang();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="brand">
          <img className="brand-logo" src="/logo-settat.png" alt="Ville de Settat - مدينة سطات" />
          <div>
            <div className="brand-title">{t('appTitle')}</div>
            <div className="brand-sub">{t('appSubtitle')}</div>
          </div>
        </div>

        <nav className="nav-links">
          {!isAdmin && <NavLink to="/survey">{t('survey')}</NavLink>}
          {isAdmin && (
            <>
              <NavLink to="/admin" end>{t('dashboard')}</NavLink>
              <NavLink to="/admin/responses">{t('responses')}</NavLink>
              <NavLink to="/admin/accounts">{t('accounts')}</NavLink>
            </>
          )}
        </nav>

        <div className="nav-actions">
          <button className="btn btn-ghost lang-btn" onClick={toggle} title="Langue / اللغة">
            {lang === 'ar' ? 'Français' : 'العربية'}
          </button>
          {!user && (
            <Link to="/login" className="btn btn-outline">{t('login')}</Link>
          )}
          {user && (
            <>
              <span className="nav-user">
                {user.fullName}
                {isAdmin && <span className="role-chip">ADMIN</span>}
              </span>
              <button
                className="btn btn-outline"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                {t('logout')}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
