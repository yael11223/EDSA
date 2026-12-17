import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import helmet from 'helmet';
import { landingRoot, pageFiles } from '../utils/paths.js';

function inlineScriptHashes() {
  const hashes = new Set();
  for (const file of new Set(Object.values(pageFiles))) {
    const html = readFileSync(path.join(landingRoot, file), 'utf8');
    for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\bsrc\s*=/i.test(match[1]) || !match[2].trim()) continue;
      // El parser HTML normaliza los saltos de línea antes de comprobar la CSP.
      const content = match[2].replace(/\r\n?/g, '\n');
      hashes.add(`'sha256-${createHash('sha256').update(content).digest('base64')}'`);
    }
  }
  return [...hashes];
}

export function securityHeaders(config) {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          ...inlineScriptHashes(),
          'https://cdn.jsdelivr.net',
          'https://unpkg.com',
          'https://ajax.googleapis.com',
          'https://www.googletagmanager.com',
        ],
        scriptSrcAttr: ["'none'"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          'https://cdn.jsdelivr.net',
          'https://unpkg.com',
          'https://cdnjs.cloudflare.com',
          'https://fonts.googleapis.com',
        ],
        fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
        imgSrc: [
          "'self'",
          'data:',
          'blob:',
          'https://www.googletagmanager.com',
          'https://www.google-analytics.com',
        ],
        mediaSrc: ["'self'", 'blob:'],
        connectSrc: [
          "'self'",
          'https://www.googletagmanager.com',
          'https://www.google-analytics.com',
          'https://region1.google-analytics.com',
          'https://analytics.google.com',
          'https://www.gstatic.com',
        ],
        frameSrc: ['https://www.googletagmanager.com'],
        workerSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: config.NODE_ENV === 'production' ? [] : null,
      },
    },
    // Las bibliotecas CDN existentes no ofrecen todas las cabeceras de aislamiento.
    crossOriginEmbedderPolicy: false,
    strictTransportSecurity:
      config.NODE_ENV === 'production' ? { maxAge: 31536000, includeSubDomains: false } : false,
    referrerPolicy: { policy: 'no-referrer' },
  });
}
