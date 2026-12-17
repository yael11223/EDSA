import express, { Router } from 'express';
import path from 'node:path';
import { landingRoot, pageFiles } from '../utils/paths.js';

export function landingRoutes() {
  const router = Router();
  const staticOptions = { dotfiles: 'deny', index: false, redirect: false };
  // Resolver dentro de la raíz pública evita depender de los nombres de sus carpetas padre.
  const fileOptions = { root: landingRoot, dotfiles: 'deny' };
  // No existe un favicon original: responder sin contenido evita un 404 automático.
  router.get('/favicon.ico', (req, res) => res.status(204).end());
  for (const [url, file] of Object.entries(pageFiles)) {
    router.get(url, (req, res, next) => {
      res.sendFile(file, fileOptions, (error) => {
        if (error) next(error);
      });
    });
  }
  // Alias de compatibilidad sin copias físicas de recursos.
  for (const name of ['style', 'Contacto', 'NuestroEquipo', 'Proyectos', 'Servicios']) {
    router.get(`/${name}.css`, (req, res, next) => {
      res.sendFile(`css/${name}.css`, fileOptions, (error) => {
        if (error) next(error);
      });
    });
  }
  for (const name of ['common', 'flip', 'team']) {
    router.get(`/${name}.js`, (req, res, next) => {
      res.sendFile(`js/${name}.js`, fileOptions, (error) => {
        if (error) next(error);
      });
    });
  }
  router.use('/img', express.static(path.join(landingRoot, 'assets/images'), staticOptions));
  router.use('/img', express.static(path.join(landingRoot, 'assets/videos'), staticOptions));
  router.get('/img/ENSA.png', (req, res, next) => {
    res.sendFile('assets/images/ENSA.webp', fileOptions, (error) => {
      if (error) next(error);
    });
  });
  router.use('/models', express.static(path.join(landingRoot, 'assets/models'), staticOptions));
  // Únicamente la landing es pública; nunca exponer la raíz del repositorio.
  router.use(express.static(landingRoot, staticOptions));
  return router;
}
