import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting DB Seeding...');

  // 1. Seed Colleges
  const defaultColleges = [
    { name: 'HI University', slug: 'HI', status: 'ACTIVE' },
    { name: 'Stanford University', slug: 'STANFORD', status: 'ACTIVE' },
    { name: 'GH University', slug: 'GH', status: 'ACTIVE' }
  ];

  let hiCollegeId = '';
  for (const col of defaultColleges) {
    const college = await prisma.college.upsert({
      where: { slug: col.slug },
      update: { name: col.name, status: col.status as any },
      create: { name: col.name, slug: col.slug, status: col.status as any }
    });
    if (col.slug === 'HI') hiCollegeId = college.id;
    console.log(`✅ Upserted college: ${college.name}`);
  }

  const passwordHash = await bcrypt.hash('1234', 12);

  // 2. Seed Super Admin
  const superAdmin = await prisma.user.upsert({
    where: { email: 'harsh@cb.in' },
    update: { passwordHash, role: 'SUPER_ADMIN', name: 'Harsh Superadmin', collegeId: null },
    create: {
      email: 'harsh@cb.in',
      name: 'Harsh Superadmin',
      passwordHash,
      role: 'SUPER_ADMIN',
      collegeId: null,
    },
  });
  console.log('✅ Upserted SUPER_ADMIN: harsh@cb.in / 1234');

  // 3. Seed Admin
  const admin = await prisma.user.upsert({
    where: { email: 'sap@cb.in' },
    update: { passwordHash, role: 'ADMIN', name: 'Sap Admin', collegeId: hiCollegeId },
    create: {
      email: 'sap@cb.in',
      name: 'Sap Admin',
      passwordHash,
      role: 'ADMIN',
      collegeId: hiCollegeId,
    },
  });
  console.log('✅ Upserted ADMIN: sap@cb.in / 1234');

  // 4. Seed Student
  const student = await prisma.user.upsert({
    where: { email: 'student@cb.in' },
    update: { passwordHash, role: 'USER', name: 'Demo Student', collegeId: hiCollegeId },
    create: {
      email: 'student@cb.in',
      name: 'Demo Student',
      passwordHash,
      role: 'USER',
      collegeId: hiCollegeId,
    },
  });
  console.log('✅ Upserted STUDENT: student@cb.in / 1234');

  // 5. Seed Problems
  const problemTitles = [
    { title: 'Two Sum', diff: 'EASY' }, { title: 'Palindrome Number', diff: 'EASY' }, { title: 'Roman to Integer', diff: 'EASY' },
    { title: 'Longest Common Prefix', diff: 'EASY' }, { title: 'Valid Parentheses', diff: 'EASY' },
    { title: 'Add Two Numbers', diff: 'MEDIUM' }, { title: 'Longest Substring Without Repeating Characters', diff: 'MEDIUM' },
    { title: 'String to Integer (atoi)', diff: 'MEDIUM' }, { title: 'Container With Most Water', diff: 'MEDIUM' },
    { title: '3Sum', diff: 'MEDIUM' },
    { title: 'Median of Two Sorted Arrays', diff: 'HARD' }, { title: 'Regular Expression Matching', diff: 'HARD' },
    { title: 'Merge k Sorted Lists', diff: 'HARD' }, { title: 'Reverse Nodes in k-Group', diff: 'HARD' },
    { title: 'Substring with Concatenation of All Words', diff: 'HARD' }
  ];

  const createdProblems = [];
  for (let i = 0; i < problemTitles.length; i++) {
    const slug = problemTitles[i].title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const p = await prisma.problem.upsert({
      where: { slug },
      update: { difficulty: problemTitles[i].diff as any },
      create: {
        title: problemTitles[i].title,
        slug,
        statementMd: `# ${problemTitles[i].title}\nSolve this algorithmic challenge.`,
        difficulty: problemTitles[i].diff as any,
        tags: ['Array', 'Math'],
        visibility: 'PUBLIC',
        cpuTimeLimit: 2,
        memoryLimit: 256000,
        createdById: superAdmin.id,
        collegeId: null
      }
    });
    createdProblems.push(p);
  }
  console.log(`✅ Seeded ${createdProblems.length} problems`);

  // 6. Generate Mock Submissions (Last 365 Days)
  // Delete existing demo submissions to prevent unlimited growth
  await prisma.submission.deleteMany();

  const allStudents = await prisma.user.findMany({ where: { role: 'USER' } });
  
  const submissionsData = [];
  const now = new Date();
  
  for (const stu of allStudents) {
    // We'll generate a pattern of submissions to make the Activity map look realistic
    for (let daysAgo = 365; daysAgo >= 0; daysAgo--) {
      // 60% chance of being active on any given day
      if (Math.random() < 0.6) {
        const numSubmissions = Math.floor(Math.random() * 5) + 1; // 1 to 5 submissions
        const submitDate = new Date(now);
        submitDate.setDate(submitDate.getDate() - daysAgo);
        
        for (let s = 0; s < numSubmissions; s++) {
          // Pick a random problem
          const prob = createdProblems[Math.floor(Math.random() * createdProblems.length)];
          
          // Slightly randomize time within the day
          const specificTime = new Date(submitDate);
          specificTime.setHours(Math.floor(Math.random() * 24), Math.floor(Math.random() * 60));

          submissionsData.push({
            userId: stu.id,
            problemId: prob.id,
            context: 'PRACTICE' as any,
            language: 'javascript',
            judge0LangId: 63,
            codeKey: 'dummy/code.js',
            verdict: (Math.random() < 0.7 ? 'AC' : 'WA') as any, // 70% chance of AC
            createdAt: specificTime,
            judgedAt: specificTime,
            runtimeMs: Math.floor(Math.random() * 100) + 10,
            memoryKb: 40000 + Math.floor(Math.random() * 10000),
            passedCount: 10,
            totalCount: 10
          });
        }
      }
    }
  }

  await prisma.submission.createMany({ data: submissionsData });
  console.log(`✅ Generated ${submissionsData.length} mock submissions for ${allStudents.length} students.`);
}

main()
  .catch((e) => {
    console.error('❌ Failed to seed database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
