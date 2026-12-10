import { RenderMode, ServerRoute } from '@angular/ssr';

// Every public page is rendered on the server for each request, so search
// engines and link previews get the full content. The member area is
// private and needs the browser's sign-in, so it renders in the browser.
export const serverRoutes: ServerRoute[] = [
  { path: 'dashboard/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
