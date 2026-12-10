import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join } from 'node:path';

import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE,
  hasLanguagePrefix,
  isLanguage,
  localizePath,
} from './app/language';

// Renders the website's pages on the server (see docs/ssr.md). In
// production nginx serves the static files and sends only pages here.

const browserDistFolder = join(import.meta.dirname, '../browser');

export const app = express();
// Host names the renderer answers for: it builds absolute URLs from the
// request, so unknown hosts are refused. NG_ALLOWED_HOSTS can add more.
const angularApp = new AngularNodeAppEngine({
  allowedHosts: ['sdl.org.mk', 'www.sdl.org.mk', 'localhost', '127.0.0.1'],
});

app.disable('x-powered-by');

// Static files, for local runs; in production nginx serves them itself.
app.use(express.static(browserDistFolder, { maxAge: '1y', index: false, redirect: false }));

// /mk/... is the default language: its address has no prefix.
app.get(/^\/mk(\/.*)?$/, (req, res) => {
  const query = req.originalUrl.slice(req.path.length);
  res.redirect(301, `${req.params[0] || '/'}${query}`);
});

// A visitor who chose Serbian or English opens unprefixed (Macedonian)
// links in their language. Search engines send no cookies, so they always
// see the address's own language.
app.use((req, res, next) => {
  const preferred = cookie(req.headers.cookie, LANGUAGE_COOKIE);
  if (
    req.method === 'GET' &&
    isLanguage(preferred) &&
    preferred !== DEFAULT_LANGUAGE &&
    !hasLanguagePrefix(req.path) &&
    !req.path.startsWith('/dashboard')
  ) {
    res.redirect(302, localizePath(req.originalUrl, preferred));
    return;
  }
  next();
});

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => {
      if (!response) {
        next();
        return;
      }
      // Pages depend on the language cookie (above) and change with content.
      response.headers.set('Vary', 'Cookie');
      response.headers.set('Cache-Control', 'no-cache');
      return writeResponseToNodeResponse(response, res);
    })
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = Number(process.env['PORT'] || 4000);
  const host = process.env['HOST'] || '127.0.0.1';
  app.listen(port, host, (error) => {
    if (error) {
      throw error;
    }
    console.log(`SDL website renderer listening on http://${host}:${port}`);
  });
}

function cookie(header: string | undefined, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) {
      return decodeURIComponent(value.join('='));
    }
  }
  return undefined;
}

/** Used by the Angular CLI dev server and build. */
export const reqHandler = createNodeRequestHandler(app);
