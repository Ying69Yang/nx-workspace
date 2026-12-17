import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  isDevMode,
  APP_INITIALIZER,
  inject
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import {
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import { provideServiceWorker } from '@angular/service-worker';
import { I18nService } from './core/i18n';

// Factory function para APP_INITIALIZER
export function initializeI18nFactory(): () => Promise<void> {
  return () => inject(I18nService).init();
}

export const appConfig: ApplicationConfig = {
  providers: [
    // En modo dev, @angular-architects/native-federation define ngDevMode='true',
    // lo que provoca `true.hydratedNodes++` en Angular Hydration. Solo activar en prod.
    ...(!isDevMode() ? [provideClientHydration(withEventReplay())] : []),
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes),
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && (typeof window === 'undefined' || !(window as any).Capacitor?.isNativePlatform()),
      registrationStrategy: 'registerWhenStable:30000'
    }),
    // Inicializar i18n ANTES de que la app arranque (routing, guards, etc)
    {
      provide: APP_INITIALIZER,
      useFactory: initializeI18nFactory,
      multi: true
    }
  ],
};
