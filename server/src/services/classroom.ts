import crypto from 'crypto';

export class ClassroomService {
  static async createClassroom(prisma: any, data: { collegeId: string; name: string; createdById: string }) {
    const inviteCode = crypto.randomBytes(4).toString('hex').toUpperCase();

    return prisma.classroom.create({
      data: {
        collegeId: data.collegeId,
        name: data.name,
        createdById: data.createdById,
        inviteCode
      }
    });
  }

  static async listAdminClassrooms(prisma: any) {
    return prisma.classroom.findMany({
      orderBy: { createdAt: 'desc' }
    });
  }

  static async joinClassroom(prisma: any, userId: string, inviteCode: string) {
    // invite code is globally unique (we generated 8 random hex chars)
    // but we still enforce tenant scope via the passed prisma instance
    const classroom = await prisma.classroom.findUnique({
      where: { inviteCode }
    });

    if (!classroom) {
      throw new Error('Invalid invite code');
    }

    return prisma.classroomMember.create({
      data: {
        classroomId: classroom.id,
        userId
      }
    });
  }

  static async listUserClassrooms(prisma: any, userId: string) {
    const memberships = await prisma.classroomMember.findMany({
      where: { userId },
      include: { classroom: true }
    });
    return memberships.map((m: any) => m.classroom);
  }
}
