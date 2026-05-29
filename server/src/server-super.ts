import http from 'http';
import app, { logger } from './app-super';

const PORT = process.env.SUPER_PORT || 3333;
const server = http.createServer(app);

const gracefulShutdown = () => {
  logger.info('Received kill signal, shutting down gracefully');
  server.close(() => {
    logger.info('Closed out remaining connections');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

server.listen(PORT, () => {
  logger.info(`Super Admin Server is running on port ${PORT}`);
});
