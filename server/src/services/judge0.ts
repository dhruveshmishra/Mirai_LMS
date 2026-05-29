import axios from 'axios';

const JUDGE0_URL = process.env.JUDGE0_URL || 'http://localhost:2358';
const JUDGE0_TOKEN = process.env.JUDGE0_TOKEN || '';

const client = axios.create({
  baseURL: JUDGE0_URL,
  headers: {
    'Content-Type': 'application/json',
    ...(JUDGE0_TOKEN ? { 'X-Auth-Token': JUDGE0_TOKEN } : {})
  }
});

export class Judge0Service {
  // Returns Judge0 submission token
  static async submitCode(data: {
    source_code: string;
    language_id: number;
    expected_output?: string;
    cpu_time_limit?: number;
    memory_limit?: number;
    stdin?: string;
  }): Promise<string> {
    const res = await client.post('/submissions?base64_encoded=false&wait=false', data);
    return res.data.token;
  }

  // Returns batch tokens
  static async submitBatch(submissions: {
    source_code: string;
    language_id: number;
    expected_output?: string;
    cpu_time_limit?: number;
    memory_limit?: number;
    stdin?: string;
  }[]): Promise<string[]> {
    const res = await client.post('/submissions/batch?base64_encoded=false&wait=false', {
      submissions
    });
    return res.data.map((item: any) => item.token);
  }

  static async getSubmission(token: string) {
    const res = await client.get(`/submissions/${token}?base64_encoded=false`);
    return res.data;
  }

  static async getBatchSubmissions(tokens: string[]) {
    const tokensParam = tokens.join(',');
    const res = await client.get(`/submissions/batch?tokens=${tokensParam}&base64_encoded=false`);
    return res.data.submissions;
  }
}
