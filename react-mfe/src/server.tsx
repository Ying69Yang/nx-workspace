import React from 'react';
import { renderToString } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import App from './app/app';
import { initializeMfeI18n, getMfeI18nInstance, type SharedReactMFELocale } from './i18n';

/**
 * Función de renderizado SSR para ser invocada por el host (Shell) en Node.js
 * Devuelve el marcado HTML de la aplicación inicializada en el idioma solicitado.
 */
export async function renderHtml(locale: SharedReactMFELocale = 'en'): Promise<string> {
  await initializeMfeI18n(locale);
  const i18nInstance = getMfeI18nInstance();

  return renderToString(
    <I18nextProvider i18n={i18nInstance}>
      <App />
    </I18nextProvider>
  );
}