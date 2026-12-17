import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { sharedResources, type SharedLocale } from '@nx-workspace/shared-i18n';
import wasmEs from './locales/es.json';
import wasmEn from './locales/en.json';

const resources = {
  es: {
    ...sharedResources.es,
    webassembly: wasmEs.webassembly,
  },
  en: {
    ...sharedResources.en,
    webassembly: wasmEn.webassembly,
  },
} as const;

export type SharedWebAssemblyLocale = keyof typeof resources;
export const SUPPORTED_LOCALES: SharedLocale[] = ['es', 'en'];
export const DEFAULT_LOCALE: SharedLocale = 'en';

export async function initializeMfeI18n(initialLocale: SharedLocale = DEFAULT_LOCALE): Promise<void> {
  if (i18n.isInitialized) {
    await i18n.changeLanguage(initialLocale);
    return;
  }

  await i18n
    .use(initReactI18next)
    .init({
      lng: initialLocale,
      fallbackLng: DEFAULT_LOCALE,
      supportedLngs: SUPPORTED_LOCALES,
      preload: SUPPORTED_LOCALES,
      resources,
      ns: ['common', 'navigation', 'errors', 'footer', 'webassembly'],
      defaultNS: 'webassembly',
      interpolation: {
        escapeValue: false,
      },
      react: {
        useSuspense: false,
      },
    });
}

export function getMfeI18nInstance() {
  return i18n;
}
