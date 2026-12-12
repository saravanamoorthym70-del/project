const config = require('./config/env');
const connectDB = require('./config/db');
const logger = require('./utils/logger');

async function main() {
  config.assertEnv();
  await connectDB(config.mongoUri);
  const app = require('./app');
  const server = app.listen(config.port, () => logger.info(`API listening on http://localhost:${config.port}/api`));
  require('./jobs/deadlineReminders').start();

  const shutdown = (sig) => {
    logger.info(`${sig} received, shutting down`);
    server.close(async () => { await require('mongoose').disconnect(); process.exit(0); });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  ['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => shutdown(s)));
}
process.on('unhandledRejection', (e) => { logger.error('Unhandled rejection', e); process.exit(1); });
main().catch((e) => { logger.error('Startup failed:', e.message); process.exit(1); });
