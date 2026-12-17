import es from '../locales/es.json';
import en from '../locales/en.json';

export const sharedResources = {
  es,
  en
} as const;

export type SharedLocale = keyof typeof sharedResources;
export type SharedResourceKey = keyof typeof es; // 'common' | 'navigation' | 'errors' | 'footer'

// Helper para obtener tipos de claves anidadas (opcional, para type-safety estricto)
export type NestedKeyOf<T extends Record<string, unknown>> = {
  [K in Extract<keyof T, string>]: T[K] extends Record<string, unknown>
    ? `${K}.${NestedKeyOf<T[K]>}`
    : K;
}[Extract<keyof T, string>];

export type SharedTranslationKey = NestedKeyOf<typeof es>;
// Ejemplo: 'common.appName' | 'navigation.home' | 'errors.generic' ...