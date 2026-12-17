import * as ReactDOM from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import App from './app/app';
import { initializeMfeI18n, getMfeI18nInstance } from './i18n';

const init = async () => {
  const navLang = navigator.language.split('-')[0];
  const initialLocale = navLang === 'es' ? 'es' : 'en';
  await initializeMfeI18n(initialLocale);

  const root = ReactDOM.createRoot(
    document.getElementById('root') as HTMLElement
  );

  root.render(
    <I18nextProvider i18n={getMfeI18nInstance()}>
      <App />
    </I18nextProvider>
  );
};

init();
