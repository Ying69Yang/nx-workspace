import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import type { SharedLocale } from '@nx-workspace/shared-i18n';
import { I18nService } from './i18n.service';

@Component({
  selector: 'app-locale-redirect',
  template: `<div class="flex items-center justify-center min-h-screen">Cargando...</div>`, // O spinner
  standalone: true
})
export class LocaleRedirectComponent implements OnInit {
  private i18n = inject(I18nService);
  private router = inject(Router);

  ngOnInit(): void {
    // I18nService.init() ya se ejecutó en APP_INITIALIZER, currentLocale está listo
    const locale: SharedLocale = this.i18n.currentLocale();
    // Redirigir a la ruta por defecto con el locale resuelto
    this.router.navigateByUrl(`/${locale}/react-mfe`, { replaceUrl: true });
  }
}