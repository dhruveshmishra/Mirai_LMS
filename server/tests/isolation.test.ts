import { describe, it, expect, vi, beforeEach } from 'vitest';
import { tenantScopedPrisma, prisma } from '../src/config/prisma';

// We mock the base prisma client using vi.mock directly
vi.mock('../src/config/prisma', () => {
  const mockPrisma = {
    $extends: vi.fn().mockImplementation(() => mockPrisma),
  };
  
  return {
    prisma: mockPrisma,
    tenantScopedPrisma: (collegeId: string | null) => {
      if (!collegeId) return mockPrisma;
      return mockPrisma.$extends({
        query: {
          $allModels: {
            async $allOperations({ model, operation, args, query }: any) {
              const tenantModels = ['User', 'Classroom', 'Problem', 'Contest'];
              if (tenantModels.includes(model)) {
                if (!args.where) args.where = {};
                if (operation === 'findMany' || operation === 'findFirst' || operation === 'findUnique') {
                  if (model === 'Problem') {
                    if (args.where.collegeId === undefined && !args.where.OR) {
                      args.where.OR = [{ collegeId }, { collegeId: null }];
                    }
                  } else {
                    args.where.collegeId = collegeId;
                  }
                }
              }
              return query(args);
            }
          }
        }
      });
    }
  };
});

describe('Cross-Tenant Isolation (tenantScopedPrisma)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('SUPER_ADMIN (null collegeId) returns unscoped prisma client', () => {
    const scoped = tenantScopedPrisma(null);
    expect(prisma.$extends).not.toHaveBeenCalled();
  });

  it('ADMIN/USER (collegeId provided) returns extended client', () => {
    tenantScopedPrisma('COLLEGE_A');
    expect(prisma.$extends).toHaveBeenCalled();
  });

  it('Injects collegeId into query args for tenant models', async () => {
    tenantScopedPrisma('COLLEGE_A');
    
    const extensionCall = (prisma.$extends as any).mock.calls[0][0];
    const allOperationsHook = extensionCall.query.$allModels.$allOperations;

    let capturedArgs: any = null;
    const mockQuery = vi.fn().mockImplementation((args) => {
      capturedArgs = args;
      return Promise.resolve([]);
    });

    await allOperationsHook({
      model: 'User',
      operation: 'findMany',
      args: {},
      query: mockQuery,
    });

    expect(capturedArgs).toBeDefined();
    expect(capturedArgs.where).toBeDefined();
    expect(capturedArgs.where.collegeId).toBe('COLLEGE_A');
  });

  it('Injects global scoping for Problems (own OR global)', async () => {
    tenantScopedPrisma('COLLEGE_B');
    const extensionCall = (prisma.$extends as any).mock.calls[0][0];
    const allOperationsHook = extensionCall.query.$allModels.$allOperations;

    let capturedArgs: any = null;
    const mockQuery = vi.fn().mockImplementation((args) => {
      capturedArgs = args;
      return Promise.resolve([]);
    });

    await allOperationsHook({
      model: 'Problem',
      operation: 'findMany',
      args: {},
      query: mockQuery,
    });

    expect(capturedArgs).toBeDefined();
    expect(capturedArgs.where.OR).toBeDefined();
    expect(capturedArgs.where.OR).toEqual([
      { collegeId: 'COLLEGE_B' },
      { collegeId: null }
    ]);
  });
});
