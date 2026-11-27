import app from './app.js';
import { connectDatabase } from './db/connect.js';
import { env } from './config/env.js';
import mongoose from 'mongoose';

await connectDatabase();

const server = app.listen(env.port, '0.0.0.0', () => {
  console.log(`Infinix Store API listening on port ${env.port}.`);
});
server.headersTimeout = 65_000;
server.requestTimeout = 120_000;

let shuttingDown = false;
const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received; shutting down.`);
  const forceCloseTimer = setTimeout(() => server.closeAllConnections(), 10_000);
  forceCloseTimer.unref();
  server.close(async (error) => {
    clearTimeout(forceCloseTimer);
    if (error) {
      console.error(error);
      process.exitCode = 1;
    }
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      console.error('Failed to disconnect from MongoDB cleanly.', disconnectError);
      process.exitCode = 1;
    }
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
