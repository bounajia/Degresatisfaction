import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import translations from './translations';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'ar');

  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = translations[lang].appTitle;
  }, [lang]);

  /** t('key', {var: value}) : traduit et remplace les {variables} */
  const t = useCallback(
    (key, vars = {}) => {
      const value = key.split('.').reduce((o, k) => (o ? o[k] : undefined), translations[lang]) ?? key;
      return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), value);
    },
    [lang]
  );

  /** Choisit le libellé arabe ou français d'un objet {nameAr, nameFr} */
  const name = useCallback((obj) => (lang === 'ar' ? obj.nameAr : obj.nameFr), [lang]);

  const formatDate = useCallback(
    (iso) =>
      new Date(iso).toLocaleString(lang === 'ar' ? 'ar-MA' : 'fr-MA', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    [lang]
  );

  const value = useMemo(
    () => ({ lang, setLang, t, name, formatDate, toggle: () => setLang((l) => (l === 'ar' ? 'fr' : 'ar')) }),
    [lang, t, name, formatDate]
  );
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLang = () => useContext(LanguageContext);
