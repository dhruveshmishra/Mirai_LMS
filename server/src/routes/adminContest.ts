import { Router } from 'express';
import { AdminContestController } from '../controllers/adminContest';
import { ProctorController } from '../controllers/proctor';
import { requireAuth, requireRole } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(requireRole(['ADMIN', 'SUPER_ADMIN']));
router.use(withTenant);

router.post('/', AdminContestController.createContest);
router.post('/:id/problems', AdminContestController.attachProblem);
router.delete('/:id/problems/:problemId', AdminContestController.detachProblem);

router.get('/:id/proctor', ProctorController.listContestEvents);

export default router;
