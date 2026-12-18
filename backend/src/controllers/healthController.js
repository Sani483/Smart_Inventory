import mongoose from 'mongoose';

const connectionStates = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

const getHealth = (request, response) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;

  response.status(isDatabaseConnected ? 200 : 503).json({
    status: isDatabaseConnected ? 'ok' : 'error',
    uptime: process.uptime(),
    database: connectionStates[mongoose.connection.readyState] ?? 'unknown'
  });
};

export default getHealth;
