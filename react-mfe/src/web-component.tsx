import React from 'react';
import ReactDOM from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import App from './app/app';
import { initializeMfeI18n, getMfeI18nInstance, SUPPORTED_LOCALES, type SharedReactMFELocale } from './i18n';

// Instancia singleton de i18n para este MFE
const i18nInstance = getMfeI18nInstance();

// Flag para evitar inicialización múltiple concurrente
let initPromise: Promise<void> | null = null;

class ReactMfeElement extends HTMLElement {
  private root: ReactDOM.Root | null = null;
  private currentLocale: SharedReactMFELocale = 'en';

  // Observar cambios en atributo 'locale'
  static observedAttributes = ['locale'];

  constructor() {
    super();
    // Iniciar inicialización i18n lo antes posible (incluso antes de connectedCallback)
    // Usamos el locale por defecto; se actualizará en connectedCallback/attributeChangedCallback
    initPromise = initializeMfeI18n(this.getInitialLocale());
  }

  private getInitialLocale(): SharedReactMFELocale {
    const attr = this.getAttribute('locale');
    if (attr && SUPPORTED_LOCALES.includes(attr as SharedReactMFELocale)) {
      return attr as SharedReactMFELocale;
    }
    // Fallback: detectar del documento/html lang o navigator
    const htmlLang = document.documentElement.lang?.split('-')[0];
    if (htmlLang && SUPPORTED_LOCALES.includes(htmlLang as SharedReactMFELocale)) {
      return htmlLang as SharedReactMFELocale;
    }
    return 'en';
  }

  async connectedCallback() {
    // Esperar a que i18n esté listo (rápido si compile-time)
    if (initPromise) await initPromise;

    // Sincronizar locale actual si cambió desde la construcción
    const attrLocale = this.getAttribute('locale');
    if (attrLocale && SUPPORTED_LOCALES.includes(attrLocale as SharedReactMFELocale) && attrLocale !== this.currentLocale) {
      await this.updateLocale(attrLocale as SharedReactMFELocale);
    }

    this.render();
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (name === 'locale' && oldValue !== newValue && SUPPORTED_LOCALES.includes(newValue as SharedReactMFELocale)) {
      // Actualizar locale reactivamente
      this.updateLocale(newValue as SharedReactMFELocale);
    }
  }

  private async updateLocale(locale: SharedReactMFELocale) {
    this.currentLocale = locale;
    await i18nInstance.changeLanguage(locale);
    // Re-render para actualizar textos (React-i18next con useSuspense:false actualiza automáticamente via context)
    // Pero forzamos render para asegurar que el provider propaga el cambio si hay componentes de clase
    if (this.root) {
      this.render();
    }
  }

  private render() {
    const mountPoint = this.querySelector('#mfe-root') || (() => {
      const div = document.createElement('div');
      div.id = 'mfe-root';
      this.appendChild(div);
      return div;
    })();

    this.root = ReactDOM.createRoot(mountPoint);
    this.root.render(
      <I18nextProvider i18n={i18nInstance}>
        <App />
      </I18nextProvider>
    );
  }

  disconnectedCallback() {
    if (this.root) {
      this.root.unmount();
      this.root = null;
    }
  }
}

if (!customElements.get('react-mfe-element')) {
  customElements.define('react-mfe-element', ReactMfeElement);
}

// Exportar para testing/SSR entry points
export { i18nInstance, initializeMfeI18n };
