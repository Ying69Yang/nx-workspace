import {
  Component,
  ElementRef,
  OnInit,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  ChangeDetectorRef,
  PLATFORM_ID,
  effect
} from '@angular/core';
import { isPlatformBrowser, isPlatformServer, CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { I18nService } from '../core/i18n';

@Component({
  selector: 'app-react-webassembly',
  imports: [CommonModule],
  templateUrl: './react-webassembly.html',
  styleUrl: './react-webassembly.scss',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { ngSkipHydration: 'true' }
})
export class ReactWebassembly implements OnInit {
  private el = inject(ElementRef);
  private cdr = inject(ChangeDetectorRef);
  private platformId = inject(PLATFORM_ID);
  private sanitizer = inject(DomSanitizer);
  public i18n = inject(I18nService);

  loading = true;
  error: string | null = null;
  serverHtml: SafeHtml | null = null;
  isServer = isPlatformServer(this.platformId);
  private mfeElement: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const current = this.i18n.currentLocale();
      if (this.mfeElement) {
        this.mfeElement.setAttribute('locale', current);
      }
    });
  }

  async ngOnInit() {
    const locale = this.i18n.currentLocale();

    if (this.isServer) {
      try {
        const remoteServer = await loadRemoteModule({
          remoteName: 'react-mfe-webassembly',
          exposedModule: './server'
        }).catch(() => null);

        if (remoteServer && typeof remoteServer.renderHtml === 'function') {
          const html = await remoteServer.renderHtml(locale);
          this.serverHtml = this.sanitizer.bypassSecurityTrustHtml(html);
        }
      } catch (err) {
        console.warn('[SSR] React WebAssembly MFE SSR render fallback to client hydration:', err);
      } finally {
        this.loading = false;
        this.cdr.detectChanges();
      }
      return;
    }

    if (isPlatformBrowser(this.platformId)) {
      try {
        await loadRemoteModule({
          remoteName: 'react-mfe-webassembly',
          exposedModule: './web-component'
        });

        const container = this.el.nativeElement.querySelector('#mfe-container');
        if (container) {
          container.innerHTML = '';
          const element = document.createElement('react-mfe-webassembly-element');
          element.setAttribute('locale', locale);
          container.appendChild(element);
          this.mfeElement = element;
        }

        this.loading = false;
        this.cdr.detectChanges();
      } catch (err) {
        this.error = 'Error loading React MFE';
        this.loading = false;
        this.cdr.detectChanges();
        console.error(err);
      }
    }
  }
}
