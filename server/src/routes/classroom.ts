import { Router } from 'express';
import { ClassroomController } from '../controllers/classroom';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.post('/join', ClassroomController.joinClassroom);
router.get('/', ClassroomController.listMyClassrooms);

export default router;
