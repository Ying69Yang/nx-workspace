import { CanMatchFn, Route } from '@angular/router';
import type { SharedLocale } from '@nx-workspace/shared-i18n';
import { SUPPORTED_LOCALES } from './core/i18n';

const localeCanMatch: CanMatchFn = (_route, segments) => {
  return segments.length > 0 && SUPPORTED_LOCALES.includes(segments[0].path as SharedLocale);
};

export const appRoutes: Route[] = [
  // Redirección raíz: detecta idioma y redirige a /{lang}/react-mfe
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./core/i18n/locale-redirect').then(m => m.LocaleRedirectComponent)
  },
  // Rutas con prefijo de idioma
  {
    path: ':lang',
    canMatch: [localeCanMatch],
    children: [
      {
        path: '',
        redirectTo: 'react-mfe',
        pathMatch: 'full'
      },
      {
        path: 'react-mfe-webassembly',
        loadComponent: () => import('./wrappers/react-webassembly').then(m => m.ReactWebassembly)
      },
      {
        path: 'react-mfe-chat-ia',
        loadComponent: () => import('./wrappers/react-chat-ia').then(m => m.ReactChatIA)
      },
      {
        path: 'react-mfe',
        loadComponent: () => import('./wrappers/react-wrapper').then(m => m.ReactWrapper)
      }
    ]
  },
  // Fallback 404 (opcional)
  {
    path: '**',
    redirectTo: '/en/react-mfe' // O página 404 dedicada
  }
];
