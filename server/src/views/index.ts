import { User, College, Problem } from '@prisma/client';

export const toUserDto = (user: User) => {
  const { passwordHash, ...safeUser } = user;
  return safeUser;
};

export const toCollegeDto = (college: College) => {
  return college;
};

export const toProblemDto = (problem: Problem) => {
  return problem; // For now we return everything, but later we might hide editorial if not PUBLIC
};
