import { Component, signal, HostListener } from '@angular/core';
import { RouterModule } from '@angular/router';
import type { SharedLocale } from '@nx-workspace/shared-i18n';
import { I18nService } from './core/i18n';

@Component({
  imports: [RouterModule],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected title = 'shell';
  
  // Inyectamos público para uso en template ({{ i18n.t(...) }})
  constructor(public i18n: I18nService) {}

  // Estado UI para dropdown
  langMenuOpen = signal(false);

  toggleLangMenu(): void {
    this.langMenuOpen.update(v => !v);
  }

  changeLang(locale: SharedLocale): void {
    this.i18n.changeLocale(locale, true);
    this.langMenuOpen.set(false);
  }

  // Cerrar dropdown al hacer click fuera
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.relative')) {
      this.langMenuOpen.set(false);
    }
  }
}
