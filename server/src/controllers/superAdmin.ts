import { Request, Response } from 'express';
import { z } from 'zod';
import { SuperAdminService } from '../services/superAdmin';
import { toCollegeDto, toUserDto, toProblemDto } from '../views';

export class SuperAdminController {
  static async createCollege(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().min(1),
        slug: z.string().min(1),
      });
      const data = schema.parse(req.body);
      const college = await SuperAdminService.createCollege(data);
      res.status(201).json(toCollegeDto(college));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listColleges(req: Request, res: Response) {
    try {
      const colleges = await SuperAdminService.listColleges();
      res.json(colleges.map(toCollegeDto));
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async updateCollege(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().optional(),
        status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
      });
      const data = schema.parse(req.body);
      const college = await SuperAdminService.updateCollege(req.params.id as string, data);
      res.json(toCollegeDto(college));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async provisionAdmin(req: Request, res: Response) {
    try {
      const schema = z.object({
        email: z.string().email(),
        name: z.string().min(1),
        password: z.string().min(6),
      });
      const data = schema.parse(req.body);
      const adminUser = await SuperAdminService.provisionAdmin(req.params.id as string, data);
      res.status(201).json(toUserDto(adminUser));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async getAnalytics(req: Request, res: Response) {
    try {
      const analytics = await SuperAdminService.getCrossTenantAnalytics();
      res.json(analytics);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async createGlobalProblem(req: Request, res: Response) {
    try {
      const schema = z.object({
        title: z.string().min(1),
        statementMd: z.string().min(1),
        difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
        tags: z.array(z.string()).default([]),
        cpuTimeLimit: z.number().int().positive().optional(),
        memoryLimit: z.number().int().positive().optional(),
      });
      const data = schema.parse(req.body);
      
      // Global problem means collegeId = null
      // We import ProblemService dynamically or use it directly
      const { ProblemService } = require('../services/problem');
      const problem = await ProblemService.createProblem(
        req.prisma,
        req.user!.id,
        null, // collegeId = null
        data
      );
      res.status(201).json(toProblemDto(problem));
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
