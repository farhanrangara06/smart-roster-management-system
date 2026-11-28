import { Router } from 'express';
import {
  listRosters,
  getRosterById,
  generateRoster,
  overrideAssignment,
  applyResolution,
  publishRoster,
  getInitialState,
} from '../controllers/roster.controller.js';

const router = Router();

router.get('/initial-state', getInitialState);
router.get('/', listRosters);
router.post('/generate', generateRoster);
router.get('/:id', getRosterById);
router.post('/:id/assignments/override', overrideAssignment);
router.post('/:id/conflicts/:conflictId/resolve', applyResolution);
router.post('/:id/publish', publishRoster);

export default router;
