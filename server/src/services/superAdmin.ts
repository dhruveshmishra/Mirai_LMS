import { CollegeStatus } from '@prisma/client';
import { prisma, tenantScopedPrisma } from '../config/prisma';
import bcrypt from 'bcrypt';

export class SuperAdminService {
  static async createCollege(data: { name: string; slug: string }) {
    // Unscoped prisma is fine here since only SUPER_ADMIN calls this,
    // and they have null collegeId (so tenantScopedPrisma(null) is unscoped anyway).
    return prisma.college.create({
      data: {
        name: data.name,
        slug: data.slug,
      },
    });
  }

  static async listColleges() {
    return prisma.college.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  static async updateCollege(id: string, data: { name?: string; status?: CollegeStatus }) {
    return prisma.college.update({
      where: { id },
      data,
    });
  }

  static async provisionAdmin(collegeId: string, data: { email: string; name: string; password: string }) {
    const passwordHash = await bcrypt.hash(data.password, 12);
    
    // Ensure college exists
    const college = await prisma.college.findUnique({ where: { id: collegeId } });
    if (!college) throw new Error('College not found');

    return prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        passwordHash,
        role: 'ADMIN',
        collegeId,
      },
    });
  }

  static async getCrossTenantAnalytics() {
    const [totalColleges, totalUsers, totalSubmissions, totalProblems] = await Promise.all([
      prisma.college.count(),
      prisma.user.count(),
      prisma.submission.count(),
      prisma.problem.count(),
    ]);

    return {
      totalColleges,
      totalUsers,
      totalSubmissions,
      totalProblems,
    };
  }
}
