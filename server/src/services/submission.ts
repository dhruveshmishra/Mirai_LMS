import { prisma } from '../config/prisma';
import { s3, getBucketName } from '../config/s3';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { judgeQueue } from '../config/queue';

export class SubmissionService {
  static async submitCode(prismaClient: any, data: {
    userId: string;
    problemId: string;
    contestId?: string;
    language: string;
    judge0LangId: number;
    code: string;
    context: 'CONTEST' | 'PRACTICE';
  }) {
    // 1. Upload code to S3
    const bucket = getBucketName();
    const s3Key = `submissions/${data.userId}/${data.problemId}/${Date.now()}_code.txt`;
    
    await s3.send(new PutObjectCommand({
      Bucket: bucket,
      Key: s3Key,
      Body: data.code
    }));

    // 2. Create Submission in PENDING state
    const submission = await prismaClient.submission.create({
      data: {
        userId: data.userId,
        problemId: data.problemId,
        contestId: data.contestId,
        language: data.language,
        judge0LangId: data.judge0LangId,
        context: data.context,
        codeKey: s3Key,
        verdict: 'PENDING'
      }
    });

    // 3. Enqueue job for Judge worker
    await judgeQueue.add('evaluate', {
      submissionId: submission.id,
      problemId: data.problemId,
      judge0LangId: data.judge0LangId,
      codeKey: s3Key
    });

    return submission;
  }
}
