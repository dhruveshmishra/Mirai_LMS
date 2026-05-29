import { Request, Response, NextFunction } from 'express';
import { redisConnection } from '../config/queue';

export const submissionRateLimiter = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });

    const limit = parseInt(process.env.SUBMISSION_RATE_LIMIT || '5', 10);
    const windowSeconds = 60; // 1 minute window
    
    const key = `ratelimit:submission:${userId}`;
    
    // Increment the counter
    const current = await redisConnection.incr(key);
    
    // Set expiry if it's a new window
    if (current === 1) {
      await redisConnection.expire(key, windowSeconds);
    }
    
    if (current > limit) {
      return res.status(429).json({
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: `Submission rate limit exceeded. You can only submit ${limit} times per minute.`
        }
      });
    }

    next();
  } catch (err) {
    next(err);
  }
};
