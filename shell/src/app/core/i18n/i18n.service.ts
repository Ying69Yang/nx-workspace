import { Injectable, signal, computed, PLATFORM_ID, Inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, NavigationStart } from '@angular/router';
import { filter } from 'rxjs/operators';
import { initializeI18n, getI18nInstance, SUPPORTED_LOCALES, DEFAULT_LOCALE, LOCALE_COOKIE_NAME, translate } from './i18n.config';
import type { SharedLocale } from '@nx-workspace/shared-i18n';

@Injectable({ providedIn: 'root' })
export class I18nService {
  // Estado reactivo (Signals)
  readonly currentLocale = signal<SharedLocale>(DEFAULT_LOCALE);
  readonly isInitialized = signal(false);
  readonly supportedLocales = SUPPORTED_LOCALES;

  // Computed para uso en templates
  readonly currentLocaleName = computed(() => {
    const loc = this.currentLocale();
    return loc === 'es' ? 'Español' : 'English';
  });

  private i18n = getI18nInstance();
  private browser: boolean;

  constructor(
    @Inject(PLATFORM_ID) platformId: Object,
    private router: Router
  ) {
    this.browser = isPlatformBrowser(platformId);
  }

  /** Inicializa i18next y configura routing/listeners */
  async init(): Promise<void> {
    const locale = this.resolveInitialLocale();
    await initializeI18n(locale);
    this.currentLocale.set(locale);
    this.isInitialized.set(true);

    if (this.browser) {
      this.setupBrowserListeners();
    }
  }

  /** Resuelve idioma: URL > Cookie > Navigator > Default */
  private resolveInitialLocale(): SharedLocale {
    // 1. URL Prefix (ej: /es/..., /en/...)
    if (this.browser) {
      const urlLocale = this.getLocaleFromUrl(window.location.pathname);
      if (urlLocale) return urlLocale;

      // 2. Cookie/LocalStorage
      const saved = localStorage.getItem(LOCALE_COOKIE_NAME) as SharedLocale | null;
      if (saved && SUPPORTED_LOCALES.includes(saved)) return saved;

      // 3. Navigator
      const navLang = navigator.language.split('-')[0] as SharedLocale;
      if (SUPPORTED_LOCALES.includes(navLang)) return navLang;
    }
    return DEFAULT_LOCALE;
  }

  private getLocaleFromUrl(pathname: string): SharedLocale | null {
    const segments = pathname.split('/').filter(Boolean);
    const first = segments[0];
    if (SUPPORTED_LOCALES.includes(first as SharedLocale)) {
      return first as SharedLocale;
    }
    return null;
  }

  private setupBrowserListeners(): void {
    // 1. Sincronizar URL al cambiar idioma (Router Events)
    this.router.events.pipe(
      filter(event => event instanceof NavigationStart)
    ).subscribe((event: NavigationStart) => {
      const urlLocale = this.getLocaleFromUrl(event.url);
      if (urlLocale && urlLocale !== this.currentLocale()) {
        this.changeLocale(urlLocale, false); // false = no navegar, solo actualizar estado
      }
    });

    // 2. Escuchar cambios de idioma externos (ej. desde MFEs si usan postMessage)
    window.addEventListener('locale-change', ((e: CustomEvent) => {
      if (e.detail && SUPPORTED_LOCALES.includes(e.detail as SharedLocale)) {
        this.changeLocale(e.detail as SharedLocale, true);
      }
    }) as EventListener);
  }

  /** Cambia el idioma actual */
  async changeLocale(locale: SharedLocale, navigate: boolean = true): Promise<void> {
    if (!SUPPORTED_LOCALES.includes(locale) || locale === this.currentLocale()) return;

    await this.i18n.changeLanguage(locale);
    this.currentLocale.set(locale);

    if (this.browser) {
      localStorage.setItem(LOCALE_COOKIE_NAME, locale);

      if (navigate) {
        // Navegar manteniendo el resto de la ruta
        const currentUrl = this.router.url;
        const newUrl = this.replaceLocaleInUrl(currentUrl, locale);
        await this.router.navigateByUrl(newUrl);
      }
    }
  }

  private replaceLocaleInUrl(url: string, newLocale: SharedLocale): string {
    const segments = url.split('/').filter(Boolean);
    if (SUPPORTED_LOCALES.includes(segments[0] as SharedLocale)) {
      segments[0] = newLocale;
    } else {
      segments.unshift(newLocale);
    }
    return '/' + segments.join('/');
  }

  /** Helper para templates: t('key', { vars }) */
  t(key: string, options?: Record<string, unknown>): string {
    return translate(key, options);
  }

  /** Expone la instancia i18next para casos avanzados / MFEs */
  getInstance() {
    return this.i18n;
  }
}