import { Request, Response, NextFunction } from 'express';
import { tenantScopedPrisma } from '../config/prisma';

export const withTenant = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'User not authenticated' } });
  }

  if (req.user.role === 'SUPER_ADMIN') {
    // SUPER_ADMIN can optionally pass a ?collegeId= query param to scope themselves,
    // otherwise they get unscoped access (collegeId = null).
    req.collegeId = (req.query.collegeId as string) || null;
  } else {
    // ADMIN and USER are strictly bound to their collegeId from the JWT
    req.collegeId = req.user.collegeId;
  }

  // Inject the tenant-scoped prisma instance into the request
  req.prisma = tenantScopedPrisma(req.collegeId);
  
  next();
};
