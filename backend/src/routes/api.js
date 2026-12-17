import { Router } from 'express';
import { health } from '../controllers/health-controller.js';

export function apiRoutes() {
  const router = Router();
  router.get('/', (req, res) => {
    res.json({ success: true, message: 'API EDSA Industrial', version: 'v1' });
  });
  router.get('/health', health);
  return router;
}
