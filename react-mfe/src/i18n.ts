import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
// import HttpBackend from 'i18next-http-backend'; // No necesario para compile-time
import { sharedResources, type SharedLocale } from '@nx-workspace/shared-i18n';
import cameraEs from './locales/es.json';
import cameraEn from './locales/en.json';

// Merge: Shared (common, navigation, errors, footer) + Local (camera)
const resources = {
  es: {
    ...sharedResources.es,
    camera: cameraEs.camera
  },
  en: {
    ...sharedResources.en,
    camera: cameraEn.camera
  }
} as const;

export type SharedReactMFELocale = keyof typeof resources;
export const SUPPORTED_LOCALES: SharedLocale[] = ['es', 'en'];
export const DEFAULT_LOCALE: SharedLocale = 'en';

/**
 * Inicializa i18next para el MFE React.
 * Debe llamarse UNA VEZ en el entry point (main.tsx / entry-server.tsx).
 * Es seguro llamarlo múltiples veces (idempotente gracias a check isInitialized).
 */
export async function initializeMfeI18n(initialLocale: SharedLocale = DEFAULT_LOCALE): Promise<void> {
  if (i18n.isInitialized) {
    // Si ya inicializado (ej. HMR, o Shell ya lo hizo en SSR), solo cambiamos idioma
    await i18n.changeLanguage(initialLocale);
    return;
  }

  await i18n
    .use(initReactI18next)
    // .use(HttpBackend) // Descomentar si se usan namespaces remotos cargados por HTTP
    .init({
      lng: initialLocale,
      fallbackLng: DEFAULT_LOCALE,
      supportedLngs: SUPPORTED_LOCALES,
      preload: SUPPORTED_LOCALES, // Carga recursos compile-time inmediatamente
      resources, // Recursos embebidos (zero-request en cliente)
      ns: ['common', 'navigation', 'errors', 'footer', 'camera'], // Namespaces disponibles
      defaultNS: 'camera', // Namespace por defecto para este MFE
      interpolation: {
        escapeValue: false // React ya escapa
      },
      react: {
        useSuspense: false // CRÍTICO: Evita Suspense en SSR y Web Components (hydration mismatch)
      }
      // debug: import.meta.env.DEV
    });
}

export function getMfeI18nInstance() {
  return i18n;
}

// Helper para uso fuera de componentes React (raro en MFE)
export function translate(key: string, options?: any): string {
  return i18n.t(key as any, options as any) as string;
}