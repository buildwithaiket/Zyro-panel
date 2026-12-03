import { Router } from 'express';
import { authMiddleware, rootOnly } from '../middleware/auth.js';
import { adminWorkerRequest } from '../services/license.js';

const router = Router();
router.use(authMiddleware, rootOnly);
router.use((_req, res, next) => {
  if (!(process.env.ADMIN_SECRET || '').trim()) { res.status(404).json({ error: 'Not found' }); return; }
  next();
});
router.get('/', async (_req, res) => {
  try { res.json(await adminWorkerRequest('/admin/list-keys')); }
  catch (error) { res.status(503).json({ error: error instanceof Error ? error.message : 'Unable to list keys' }); }
});
router.post('/', async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const days = Number(req.body?.days);
    res.json(await adminWorkerRequest('/admin/create-key', { email, days }));
  } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to create key' }); }
});
router.post('/revoke', async (req, res) => {
  try {
    const key = typeof req.body?.key === 'string' ? req.body.key : '';
    res.json(await adminWorkerRequest('/admin/revoke-key', { key }));
  } catch (error) { res.status(400).json({ error: error instanceof Error ? error.message : 'Unable to revoke key' }); }
});
export default router;
