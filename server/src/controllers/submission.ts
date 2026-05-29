import { Request, Response } from 'express';
import { z } from 'zod';
import { SubmissionService } from '../services/submission';

export class SubmissionController {
  static async submit(req: Request, res: Response) {
    try {
      const schema = z.object({
        problemId: z.string().min(1),
        contestId: z.string().optional(),
        language: z.string().min(1),
        judge0LangId: z.number().int().positive(),
        code: z.string().min(1).max(50000), // Max 50KB code length
      });
      const data = schema.parse(req.body);
      const userId = req.user!.id;
      const context = data.contestId ? 'CONTEST' : 'PRACTICE';

      const prisma = req.prisma;

      // Access Gating
      if (context === 'CONTEST') {
        const contestId = data.contestId!;
        const contest = await prisma.contest.findUnique({
          where: { id: contestId },
          include: { contestProblems: true }
        });

        if (!contest) {
          return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Contest not found' } });
        }

        const now = new Date();
        if (now < contest.startTime || now > contest.endTime) {
          return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Contest is not active' } });
        }

        // Check if user is registered
        const registration = await prisma.contestRegistration.findUnique({
          where: { contestId_userId: { contestId, userId } }
        });
        if (!registration) {
          return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not registered for this contest' } });
        }

        // Check if problem is in contest
        const isProblemInContest = contest.contestProblems.some((cp: any) => cp.problemId === data.problemId);
        if (!isProblemInContest) {
          return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Problem is not part of this contest' } });
        }

      } else {
        // PRACTICE context
        const problem = await prisma.problem.findUnique({ where: { id: data.problemId } });
        if (!problem) {
          return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Problem not found' } });
        }

        const isAdmin = req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';

        if (!isAdmin) {
          if (problem.visibility === 'DRAFT' || problem.visibility === 'READY') {
            return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Problem is not available for practice' } });
          }
          if (problem.visibility === 'CONTEST_ONLY') {
            const now = new Date();
            if (problem.lockedUntil && problem.lockedUntil > now) {
              return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Problem is locked until the contest ends' } });
            }
          }
        }
      }

      // Enqueue submission
      const submission = await SubmissionService.submitCode(req.prisma, {
        userId,
        problemId: data.problemId,
        contestId: data.contestId,
        language: data.language,
        judge0LangId: data.judge0LangId,
        code: data.code,
        context
      });

      res.status(202).json(submission);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listMySubmissions(req: Request, res: Response) {
    try {
      const contestId = req.query.contestId as string;
      const problemId = req.query.problemId as string;

      const where: any = { userId: req.user!.id };
      if (contestId) where.contestId = contestId;
      if (problemId) where.problemId = problemId;

      const limit = parseInt(req.query.limit as string) || 1000;

      const submissions = await req.prisma.submission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        include: {
          problem: { select: { title: true } }
        }
      });

      res.json(submissions);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
