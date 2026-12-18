import { useCallback, useEffect, useState } from 'react';
import api, { errorCode } from '../api/client';
import { useLang } from '../i18n/LanguageContext';

/**
 * Comptes et accès (administrateurs uniquement) :
 * qui s'est connecté, quand pour la dernière fois, combien de fois, et s'il a répondu.
 */
export default function AccountsPage() {
  const { t, formatDate } = useLang();
  const [accounts, setAccounts] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    api.get('/admin/accounts').then((r) => setAccounts(r.data)).catch((e) => setError(errorCode(e)));
  }, []);

  useEffect(load, [load]);

  if (error) return <div className="alert alert-error">{t(`errors.${error}`)}</div>;
  if (!accounts) return <p className="muted">{t('loading')}</p>;

  return (
    <div>
      <div className="page-head">
        <h1>{t('accounts')} <span className="muted count">({accounts.length})</span></h1>
      </div>
      <section className="card">
        <div className="table-scroll">
          <table className="data-table accounts-table">
            <thead>
              <tr>
                <th>{t('account')}</th>
                <th>{t('lastLogin')}</th>
                <th className="num">{t('loginCount')}</th>
                <th>{t('participation')}</th>
                <th className="hide-mobile">{t('createdOn')}</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="strong">
                      {a.fullName}
                      {a.role === 'ADMIN' && <span className="role-badge">ADMIN</span>}
                    </div>
                    <div className="muted small" dir="ltr">{a.username}</div>
                  </td>
                  <td className="nowrap">
                    {a.lastLoginAt ? formatDate(a.lastLoginAt) : <span className="muted">{t('never')}</span>}
                  </td>
                  <td className="num">{a.loginCount}</td>
                  <td className="nowrap">
                    {a.role === 'ADMIN' ? (
                      <span className="muted">—</span>
                    ) : a.respondedAt ? (
                      <span className="status-yes">✓ {formatDate(a.respondedAt)}</span>
                    ) : (
                      <span className="muted">{t('notAnswered')}</span>
                    )}
                  </td>
                  <td className="nowrap muted hide-mobile">{formatDate(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
