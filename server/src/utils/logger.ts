import pino from 'pino';
import dotenv from 'dotenv';
dotenv.config();

export const logger = pino({
  level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
});
