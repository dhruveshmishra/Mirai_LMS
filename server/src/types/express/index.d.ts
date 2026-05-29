import { Role } from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        collegeId: string | null;
      };
      collegeId?: string | null;
      prisma?: any; // The tenant-scoped prisma instance
    }
  }
}
