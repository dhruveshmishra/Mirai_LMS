import { Request, Response } from 'express';
import { z } from 'zod';
import { ContestService } from '../services/contest';

export class ContestController {
  static async register(req: Request, res: Response) {
    try {
      const registration = await ContestService.registerUser(req.prisma, req.params.id as string, req.user!.id);
      res.status(201).json(registration);
    } catch (err: any) {
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async listContests(req: Request, res: Response) {
    try {
      const activeOnly = req.query.active === 'true';
      const now = new Date();
      
      // A user can see public contests in their college
      // AND private contests where they are in the classroom
      
      const whereClause: any = {
        OR: [
          { isPublic: true },
          {
            classroom: {
              members: { some: { userId: req.user!.id } }
            }
          }
        ]
      };

      if (activeOnly) {
        whereClause.startTime = { lte: now };
        whereClause.endTime = { gte: now };
      }

      const contests = await req.prisma.contest.findMany({
        where: whereClause,
        orderBy: { startTime: 'desc' }
      });
      
      res.json(contests);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
