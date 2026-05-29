import { Request, Response } from 'express';
import { z } from 'zod';
import { ContestService } from '../services/contest';

export class AdminContestController {
  static async createContest(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1),
        description: z.string().optional(),
        startTime: z.string().datetime(),
        endTime: z.string().datetime(),
        scoringMode: z.enum(['ICPC', 'POINTS']).default('ICPC'),
        isPublic: z.boolean().default(false),
        classroomId: z.string().optional()
      });
      const data = schema.parse(req.body);
      const contest = await ContestService.createContest(
        req.prisma,
        {
          collegeId: req.collegeId!,
          title: data.title,
          description: data.description,
          startTime: new Date(data.startTime),
          endTime: new Date(data.endTime),
          scoringMode: data.scoringMode,
          isPublic: data.isPublic,
          classroomId: data.classroomId,
          createdById: req.user!.id
        }
      );
      res.status(201).json(contest);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async attachProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        problemId: z.string().min(1),
        label: z.string().min(1), // e.g. "A", "B"
        points: z.number().int().default(100),
        ordering: z.number().int()
      });
      const data = schema.parse(req.body);
      
      const cp = await ContestService.attachProblem(req.prisma, req.params.id as string, data.problemId, data);
      res.status(201).json(cp);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async detachProblem(req: Request, res: Response) {
    try {
      await ContestService.detachProblem(req.prisma, req.params.id as string, req.params.problemId as string);
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
