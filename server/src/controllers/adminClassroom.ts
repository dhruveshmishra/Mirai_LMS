import { Request, Response } from 'express';
import { z } from 'zod';
import { ClassroomService } from '../services/classroom';

export class AdminClassroomController {
  static async createClassroom(req: Request, res: Response) {
    try {
      const schema = z.object({
        name: z.string().min(1),
      });
      const data = schema.parse(req.body);
      const classroom = await ClassroomService.createClassroom(
        req.prisma,
        {
          collegeId: req.collegeId!,
          name: data.name,
          createdById: req.user!.id
        }
      );
      res.status(201).json(classroom);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listClassrooms(req: Request, res: Response) {
    try {
      const classrooms = await req.prisma.classroom.findMany({
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { members: true } } }
      });
      res.json(classrooms);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
