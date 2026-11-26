import { Router } from 'express';
import { getOrganizationMeta } from '../controllers/meta.controller.js';

const router = Router();

router.get('/organization', getOrganizationMeta);

export default router;
