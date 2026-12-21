const path = require('path');
// Resolve paths from this file, so the server works no matter which folder it is started from.
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
process.env.MONGOMS_DOWNLOAD_DIR ||= path.join(__dirname, '..', 'node_modules', '.cache', 'mongodb-memory-server');
const createApp = require('./app');
const { connectDB, disconnectDB } = require('./config/db');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  let mongoUri = process.env.MONGO_URI;
  let memoryServer;

  // `npm run dev:memory` starts a throwaway in-memory MongoDB, so the app can be
  // tried without installing MongoDB or creating an Atlas cluster. Data is lost on exit.
  if (process.env.USE_MEMORY_DB === 'true') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    mongoUri = memoryServer.getUri('expense-tracker');
    console.log('Using in-memory MongoDB (data is not persisted)');
  }

  await connectDB(mongoUri);
  if (memoryServer) {
    const { seedDatabase } = require('./seed');
    console.log(`Loaded ${await seedDatabase()} sample expenses`);
  }
  const server = createApp().listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDB();
    if (memoryServer) await memoryServer.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
