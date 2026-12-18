import { Router } from 'express';
import authenticateToken from '../middleware/authenticateToken.js';
import { getDashboardStats } from '../controllers/dashboardController.js';

const router = Router();

router.use(authenticateToken);
router.get('/stats', getDashboardStats);

export default router;
