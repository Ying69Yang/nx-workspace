import i18next from 'i18next';
import { sharedResources, SharedLocale } from '@nx-workspace/shared-i18n';
import shellEs from '../../../locales/es.json';
import shellEn from '../../../locales/en.json';

// Merge shared + shell specific resources
const resources = {
  es: {
    ...sharedResources.es,
    shell: shellEs.shell
  },
  en: {
    ...sharedResources.en,
    shell: shellEn.shell
  }
} as const;

export type SharedShellLocale = keyof typeof resources;
export const SUPPORTED_LOCALES: SharedLocale[] = ['es', 'en'];
export const DEFAULT_LOCALE: SharedLocale = 'en';
export const LOCALE_COOKIE_NAME = 'locale';

export async function initializeI18n(initialLocale: SharedLocale): Promise<void> {
  // Evitar reinicializar si ya está listo (importante en HMR/SSR)
  if (i18next.isInitialized) {
    await i18next.changeLanguage(initialLocale);
    return;
  }

  await i18next.init({
    lng: initialLocale,
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: SUPPORTED_LOCALES,
    preload: SUPPORTED_LOCALES, // Carga compile-time resources al inicio
    resources, // Recursos embebidos (compile-time)
    ns: ['common', 'navigation', 'errors', 'footer', 'shell'], // Namespaces disponibles
    defaultNS: 'common',
    interpolation: {
      escapeValue: false // React/InnerHTML safe
    },
    react: {
      useSuspense: false // Crítico para SSR y Web Components
    },
  });
}

export function getI18nInstance() {
  return i18next;
}

export function translate(key: string, options?: any): string {
  return i18next.t(key as any, options as any) as string;
}