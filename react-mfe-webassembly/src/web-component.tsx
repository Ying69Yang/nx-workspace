import React from 'react';
import ReactDOM from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import App from './app/app';
import {
  initializeMfeI18n,
  getMfeI18nInstance,
  SUPPORTED_LOCALES,
  type SharedWebAssemblyLocale,
} from './i18n';

const i18nInstance = getMfeI18nInstance();
let initPromise: Promise<void> | null = null;

class ReactMfeElement extends HTMLElement {
  private root: ReactDOM.Root | null = null;
  private currentLocale: SharedWebAssemblyLocale = 'en';

  static observedAttributes = ['locale'];

  constructor() {
    super();
    initPromise = initializeMfeI18n(this.getInitialLocale());
  }

  private getInitialLocale(): SharedWebAssemblyLocale {
    const attr = this.getAttribute('locale');
    if (attr && SUPPORTED_LOCALES.includes(attr as SharedWebAssemblyLocale)) {
      return attr as SharedWebAssemblyLocale;
    }
    const htmlLang = document.documentElement.lang?.split('-')[0];
    if (htmlLang && SUPPORTED_LOCALES.includes(htmlLang as SharedWebAssemblyLocale)) {
      return htmlLang as SharedWebAssemblyLocale;
    }
    return 'en';
  }

  async connectedCallback() {
    if (initPromise) await initPromise;

    const attrLocale = this.getAttribute('locale');
    if (
      attrLocale &&
      SUPPORTED_LOCALES.includes(attrLocale as SharedWebAssemblyLocale) &&
      attrLocale !== this.currentLocale
    ) {
      await this.updateLocale(attrLocale as SharedWebAssemblyLocale);
    }

    this.render();
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (
      name === 'locale' &&
      oldValue !== newValue &&
      SUPPORTED_LOCALES.includes(newValue as SharedWebAssemblyLocale)
    ) {
      this.updateLocale(newValue as SharedWebAssemblyLocale);
    }
  }

  private async updateLocale(locale: SharedWebAssemblyLocale) {
    this.currentLocale = locale;
    await i18nInstance.changeLanguage(locale);
    if (this.root) {
      this.render();
    }
  }

  private render() {
    const mountPoint =
      this.querySelector('#mfe-root') ||
      (() => {
        const div = document.createElement('div');
        div.id = 'mfe-root';
        this.appendChild(div);
        return div;
      })();

    if (!this.root) {
      this.root = ReactDOM.createRoot(mountPoint);
    }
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

if (!customElements.get('react-mfe-webassembly-element')) {
  customElements.define('react-mfe-webassembly-element', ReactMfeElement);
}

export { i18nInstance, initializeMfeI18n };
