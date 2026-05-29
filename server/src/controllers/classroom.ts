import { Request, Response } from 'express';
import { z } from 'zod';
import { ClassroomService } from '../services/classroom';

export class ClassroomController {
  static async joinClassroom(req: Request, res: Response) {
    try {
      const schema = z.object({
        inviteCode: z.string().length(8),
      });
      const data = schema.parse(req.body);
      const membership = await ClassroomService.joinClassroom(
        req.prisma,
        req.user!.id,
        data.inviteCode
      );
      res.status(201).json(membership);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async listMyClassrooms(req: Request, res: Response) {
    try {
      const classrooms = await ClassroomService.listUserClassrooms(req.prisma, req.user!.id);
      res.json(classrooms);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
