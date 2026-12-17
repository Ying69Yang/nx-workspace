import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: ':lang/react-mfe',
    renderMode: RenderMode.Server,
  },
  {
    path: ':lang/react-mfe-webassembly',
    renderMode: RenderMode.Client,
  },
  {
    path: ':lang/react-mfe-chat-ia',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Server,
  },
];
