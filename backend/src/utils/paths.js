import { fileURLToPath } from 'node:url';

export const projectRoot = fileURLToPath(new URL('../../../', import.meta.url));
export const landingRoot = fileURLToPath(
  new URL('../../../frontend/landing-page/', import.meta.url),
);

// Conservar estas URL públicas aunque los documentos ahora vivan en pages/.
export const pageFiles = Object.freeze({
  '/': 'index.html',
  '/index.html': 'index.html',
  '/NuestroEquipo.html': 'pages/NuestroEquipo.html',
  '/Servicios.html': 'pages/Servicios.html',
  '/Proyectos.html': 'pages/Proyectos.html',
  '/Contacto.html': 'pages/Contacto.html',
});
