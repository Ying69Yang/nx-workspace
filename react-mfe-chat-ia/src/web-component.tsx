import React from 'react';
import ReactDOM from 'react-dom/client';
import { I18nextProvider } from 'react-i18next';
import App from './app/app';
import {
  initializeMfeI18n,
  getMfeI18nInstance,
  SUPPORTED_LOCALES,
  type SharedChatIaLocale,
} from './i18n';

const i18nInstance = getMfeI18nInstance();
let initPromise: Promise<void> | null = null;

class ReactMfeElement extends HTMLElement {
  private root: ReactDOM.Root | null = null;
  private currentLocale: SharedChatIaLocale = 'en';

  static observedAttributes = ['locale'];

  constructor() {
    super();
    initPromise = initializeMfeI18n(this.getInitialLocale());
  }

  private getInitialLocale(): SharedChatIaLocale {
    const attr = this.getAttribute('locale');
    if (attr && SUPPORTED_LOCALES.includes(attr as SharedChatIaLocale)) {
      return attr as SharedChatIaLocale;
    }
    const htmlLang = document.documentElement.lang?.split('-')[0];
    if (htmlLang && SUPPORTED_LOCALES.includes(htmlLang as SharedChatIaLocale)) {
      return htmlLang as SharedChatIaLocale;
    }
    return 'en';
  }

  async connectedCallback() {
    if (initPromise) await initPromise;

    const attrLocale = this.getAttribute('locale');
    if (
      attrLocale &&
      SUPPORTED_LOCALES.includes(attrLocale as SharedChatIaLocale) &&
      attrLocale !== this.currentLocale
    ) {
      await this.updateLocale(attrLocale as SharedChatIaLocale);
    }

    this.render();
  }

  attributeChangedCallback(name: string, oldValue: string, newValue: string) {
    if (
      name === 'locale' &&
      oldValue !== newValue &&
      SUPPORTED_LOCALES.includes(newValue as SharedChatIaLocale)
    ) {
      this.updateLocale(newValue as SharedChatIaLocale);
    }
  }

  private async updateLocale(locale: SharedChatIaLocale) {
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

if (!customElements.get('react-mfe-chat-ia-element')) {
  customElements.define('react-mfe-chat-ia-element', ReactMfeElement);
}

export { i18nInstance, initializeMfeI18n };
