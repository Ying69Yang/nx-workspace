import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: ':lang/react-mfe',
    renderMode: RenderMode.Server,
  },
  {
    path: ':lang/react-mfe-webassembly',
    renderMode: RenderMode.Server,
  },
  {
    path: ':lang/react-mfe-chat-ia',
    renderMode: RenderMode.Server,
  },
  {
    path: '**',
    renderMode: RenderMode.Server,
  },
];
