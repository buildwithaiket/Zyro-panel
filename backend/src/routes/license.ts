import { Router } from 'express';
import { activateLicense, getLicenseStatus } from '../services/license.js';

const router = Router();
router.get('/status', async (_req, res) => {
  try { res.json(await getLicenseStatus()); }
  catch { res.status(503).json({ state: 'unlicensed', valid: false, error: 'Unable to read license state' }); }
});
router.post('/activate', async (req, res) => {
  try {
    const key = typeof req.body?.key === 'string' ? req.body.key : '';
    const result = await activateLicense(key);
    if (!result.valid) { res.status(400).json(result); return; }
    res.json(result);
  } catch (error) {
    res.status(503).json({ valid: false, error: error instanceof Error ? error.message : 'Activation failed' });
  }
});
export default router;
