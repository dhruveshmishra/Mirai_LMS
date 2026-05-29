import { redisConnection } from '../config/queue';
import { prisma } from '../config/prisma';

export class LeaderboardService {
  /**
   * Updates the user's score in Redis for a specific contest.
   * Uses Redis Sorted Sets (ZADD). 
   * In a real ICPC scenario, score is derived from solved count + penalty time.
   * For this simple implementation, we just use raw points (e.g. from the problem).
   */
  static async updateScore(contestId: string, userId: string, points: number) {
    const key = `leaderboard:${contestId}`;
    
    // Increment the user's score in the sorted set
    await redisConnection.zincrby(key, points, userId);
  }

  /**
   * Fetches the top N users from the contest leaderboard.
   */
  static async getLeaderboard(contestId: string, limit: number = 100) {
    const key = `leaderboard:${contestId}`;
    
    // ZREVRANGE fetches in descending order (highest score first)
    // WITHSCORES returns [userId1, score1, userId2, score2, ...]
    const data = await redisConnection.zrevrange(key, 0, limit - 1, 'WITHSCORES');
    
    const leaderboard = [];
    for (let i = 0; i < data.length; i += 2) {
      leaderboard.push({
        userId: data[i],
        score: parseInt(data[i + 1], 10)
      });
    }

    // Hydrate user names from DB (in a real app, you might cache this mapping)
    if (leaderboard.length > 0) {
      const userIds = leaderboard.map(l => l.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true }
      });
      
      const userMap = new Map(users.map(u => [u.id, u.name]));
      for (const entry of leaderboard) {
        (entry as any).name = userMap.get(entry.userId) || 'Unknown User';
      }
    }

    return leaderboard;
  }
}
