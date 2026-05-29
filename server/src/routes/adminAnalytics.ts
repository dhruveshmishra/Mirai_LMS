import { Router } from 'express';
import { AdminAnalyticsController } from '../controllers/adminAnalytics';
import { requireAuth, requireRole } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(requireRole(['ADMIN', 'SUPER_ADMIN']));
router.use(withTenant);

router.get('/', AdminAnalyticsController.getAnalytics);

export default router;
