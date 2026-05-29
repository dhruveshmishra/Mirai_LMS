import { Router } from 'express';
import { AdminClassroomController } from '../controllers/adminClassroom';
import { requireAuth, requireRole } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(requireRole(['ADMIN', 'SUPER_ADMIN']));
router.use(withTenant);

router.post('/', AdminClassroomController.createClassroom);
router.get('/', AdminClassroomController.listClassrooms);

export default router;
