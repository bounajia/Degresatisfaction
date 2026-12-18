import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { browserHeaders, errorCode } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { useLang } from '../i18n/LanguageContext';
import { LEVELS, SURVEY_ORDER } from '../levels';

/**
 * Questionnaire.
 * - Sans compte : réponse anonyme envoyée à /public/survey, un seul envoi par navigateur.
 * - Avec compte : réponse liée au compte (/survey), pré-remplie et modifiable.
 */
export default function SurveyPage() {
  const { user } = useAuth();
  const { t, name, formatDate } = useLang();
  const [categories, setCategories] = useState(null);
  const [answers, setAnswers] = useState({}); // { itemId: level }
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(null); // réponse envoyée
  const [editing, setEditing] = useState(false);
  const [showEmpty, setShowEmpty] = useState(false); // message « au moins un élément »
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [alreadyAt, setAlreadyAt] = useState(null); // date d'un envoi anonyme précédent depuis ce navigateur

  useEffect(() => {
    const requests = [
      api.get('/public/categories'),
      user ? api.get('/survey/me') : api.get('/public/survey/status', { headers: browserHeaders() }),
    ];
    Promise.all(requests)
      .then(([cats, second]) => {
        setCategories(cats.data);
        if (user && second.status === 200) applySurvey(second.data);
        if (!user && second.data.submitted) setAlreadyAt(second.data.submittedAt);
      })
      .catch((err) => setError(errorCode(err)));
  }, [user]);

  const applySurvey = (s) => {
    setSubmitted(s);
    setAnswers(Object.fromEntries(s.answers.map((a) => [a.itemId, a.level])));
    setComment(s.comment || '');
  };

  const allItems = useMemo(() => (categories || []).flatMap((c) => c.items), [categories]);
  const done = allItems.filter((i) => answers[i.id]).length;

  // Les réponses sont facultatives : recliquer sur le choix coché le retire
  const choose = (itemId, level) => {
    setShowEmpty(false);
    setAnswers((a) => {
      const next = { ...a };
      if (next[itemId] === level) delete next[itemId];
      else next[itemId] = level;
      return next;
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    // Pas obligatoire de tout remplir, mais au moins un élément doit être évalué
    if (done === 0) {
      setShowEmpty(true);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        answers: allItems.filter((i) => answers[i.id]).map((i) => ({ itemId: i.id, level: answers[i.id] })),
        comment,
      };
      const res = user
        ? await api.post('/survey', payload)
        : await api.post('/public/survey', payload, { headers: browserHeaders() });
      if (user) {
        applySurvey(res.data);
      } else {
        setSubmitted(res.data);
      }
      setEditing(false);
      setShowEmpty(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const code = errorCode(err);
      if (code === 'ALREADY_SUBMITTED') {
        setAlreadyAt(new Date().toISOString());
        window.scrollTo({ top: 0 });
      } else {
        setError(code);
      }
    } finally {
      setSaving(false);
    }
  };

  if (error && !categories) return <div className="alert alert-error">{t(`errors.${error}`)}</div>;
  if (!categories) return <p className="muted">{t('loading')}</p>;

  // Ce navigateur a déjà envoyé une réponse anonyme
  if (!user && alreadyAt && !submitted) {
    return (
      <div className="card thanks-card">
        <div className="thanks-icon" aria-hidden="true">✓</div>
        <h1>{t('alreadyTitle')}</h1>
        <p>{t('alreadyText', { date: formatDate(alreadyAt) })}</p>
        <p className="account-hint muted">
          {t('accountHint')} <Link to="/register">{t('accountHintLink')}</Link>
        </p>
      </div>
    );
  }

  if (submitted && !editing) {
    return (
      <div className="card thanks-card">
        <div className="thanks-icon" aria-hidden="true">✓</div>
        <h1>{t('thanks')}</h1>
        {user ? (
          <>
            <p>{t('thanksText', { date: formatDate(submitted.submittedAt) })}</p>
            <button className="btn btn-primary" onClick={() => setEditing(true)}>{t('editAnswers')}</button>
          </>
        ) : (
          <>
            <p>{t('anonThanksText')}</p>
            <p className="account-hint muted">
              {t('accountHint')} <Link to="/register">{t('accountHintLink')}</Link>
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="survey">
      <div className="page-head">
        <h1>{user ? t('welcome', { name: user.fullName }) : t('surveyTitleAnon')}</h1>
        <p className="muted">{user ? t('surveyIntro') : t('surveyIntroAnon')}</p>
        <p className="optional-hint">{t('optionalHint')}</p>
        {!user && (
          <p className="account-hint muted">
            {t('accountHint')} <Link to="/register">{t('accountHintLink')}</Link>
          </p>
        )}
      </div>

      <div className="progress-sticky">
        <div className="progress-text">{t('progress', { done, total: allItems.length })}</div>
        <div className="progress"><div style={{ width: `${(done / allItems.length) * 100}%` }} /></div>
      </div>

      {categories.map((cat, idx) => (
        <section key={cat.id} className="card survey-section">
          <h2><span className="section-num">{idx + 1}</span>{name(cat)}</h2>
          <table className="survey-table">
            <thead>
              <tr>
                <th className="col-item">{t('element')}</th>
                {SURVEY_ORDER.map((l) => <th key={l} className={`col-level lvl-${LEVELS[l].key}`}>{t(LEVELS[l].labelKey)}</th>)}
              </tr>
            </thead>
            <tbody>
              {cat.items.map((item) => {
                const unanswered = !answers[item.id];
                return (
                  <tr key={item.id} className={unanswered ? '' : 'answered'}>
                    <td className="col-item">{name(item)}</td>
                    {SURVEY_ORDER.map((l) => (
                      <td key={l} className="col-level">
                        <label className={`choice lvl-${LEVELS[l].key} ${answers[item.id] === l ? 'checked' : ''}`}>
                          <input type="radio" name={`item-${item.id}`} value={l}
                            checked={answers[item.id] === l}
                            onClick={() => choose(item.id, l)}
                            onChange={() => {}}
                            aria-label={`${name(item)} : ${t(LEVELS[l].labelKey)}`} />
                          <span className="choice-mark" aria-hidden="true" />
                          <span className="choice-text">{t(LEVELS[l].labelKey)}</span>
                        </label>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      <section className="card survey-section">
        <label className="field">
          <span>{t('comment')}</span>
          <textarea rows={4} maxLength={2000} value={comment} placeholder={t('commentPlaceholder')}
            onChange={(e) => setComment(e.target.value)} />
        </label>
      </section>

      {showEmpty && <div className="alert alert-warn">{t('atLeastOne')}</div>}
      {error && <div className="alert alert-error">{t(`errors.${error}`)}</div>}

      <div className="survey-actions">
        <button className="btn btn-primary btn-lg" disabled={saving}>
          {saving ? t('saving') : user && submitted ? t('update') : t('submit')}
        </button>
      </div>
    </form>
  );
}
