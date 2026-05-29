import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { judgeQueue } from '../config/queue';

export class SuperAdminMetricsController {
  static async getSystemMetrics(req: Request, res: Response) {
    try {
      const [
        totalUsers,
        totalColleges,
        totalSubmissions,
        totalContests,
        submissionsToday
      ] = await Promise.all([
        prisma.user.count(),
        prisma.college.count(),
        prisma.submission.count(),
        prisma.contest.count(),
        prisma.submission.count({
          where: {
            createdAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0))
            }
          }
        })
      ]);

      res.json({
        users: totalUsers,
        colleges: totalColleges,
        contests: totalContests,
        submissions: totalSubmissions,
        submissionsToday
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getQueueMetrics(req: Request, res: Response) {
    try {
      const [
        waiting,
        active,
        completed,
        failed,
        delayed
      ] = await Promise.all([
        judgeQueue.getWaitingCount(),
        judgeQueue.getActiveCount(),
        judgeQueue.getCompletedCount(),
        judgeQueue.getFailedCount(),
        judgeQueue.getDelayedCount()
      ]);

      res.json({
        waiting,
        active,
        completed,
        failed,
        delayed
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
