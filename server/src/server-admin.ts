import http from 'http';
import app, { logger } from './app-admin';

const PORT = process.env.ADMIN_PORT || 3666;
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
  logger.info(`Admin Server is running on port ${PORT}`);
});
