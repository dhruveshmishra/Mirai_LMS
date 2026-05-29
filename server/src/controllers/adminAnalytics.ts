import { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export class AdminAnalyticsController {
  static async getAnalytics(req: Request, res: Response) {
    try {
      const collegeId = req.user?.collegeId;
      if (!collegeId && req.user?.role !== 'SUPER_ADMIN') {
        return res.status(403).json({ error: 'No college context' });
      }

      // If SUPER_ADMIN is viewing, they should have collegeId set or it shouldn't happen,
      // but let's safely query. If collegeId is null, we can query all or fail.
      const whereCollege = collegeId ? { collegeId } : {};
      const whereUserCollege = collegeId ? { collegeId } : {};

      const [totalStudents, totalProblems, totalClassrooms, upcomingContests] = await Promise.all([
        req.prisma.user.count({ where: { role: 'USER', ...whereUserCollege } }),
        req.prisma.problem.count({ where: { OR: [{ collegeId }, { collegeId: null }] } }),
        req.prisma.classroom.count({ where: whereCollege }),
        req.prisma.contest.count({ where: { ...whereCollege, startTime: { gt: new Date() } } }),
      ]);

      // Recent 5 submissions
      const recentSubmissions = await req.prisma.submission.findMany({
        where: { user: { collegeId: collegeId || undefined } },
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: { user: true, problem: true }
      });

      // Format for frontend
      const liveSubmissions = recentSubmissions.map((sub: any) => ({
        id: sub.id,
        student: sub.user.name,
        problem: sub.problem.title,
        lang: sub.language,
        verdict: sub.verdict,
        time: sub.runtimeMs ? `${sub.runtimeMs}ms` : '-',
        ago: new Date(sub.createdAt).toLocaleString(),
      }));

      res.json({
        stats: {
          activeStudents: totalStudents,
          totalProblems,
          upcomingContests,
          activeClassrooms: totalClassrooms
        },
        liveSubmissions
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
