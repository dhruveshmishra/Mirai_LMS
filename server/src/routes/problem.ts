import { Router } from 'express';
import { ProblemController } from '../controllers/problem';
import { requireAuth } from '../middleware/auth';
import { withTenant } from '../middleware/tenant';

const router = Router();

router.use(requireAuth);
router.use(withTenant);

router.get('/', ProblemController.listProblems);
router.get('/:slug', ProblemController.getProblem);

export default router;
