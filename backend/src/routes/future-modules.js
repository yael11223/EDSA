import { Router } from 'express';

export function futureModuleRoutes() {
  const router = Router();
  router.get(['/checador', '/administracion'], (req, res) => {
    res.status(501).json({
      success: false,
      message: 'Este módulo está reservado para una etapa posterior.',
      code: 'MODULE_NOT_IMPLEMENTED',
    });
  });
  return router;
}
