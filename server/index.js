import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createAuthServer } from './auth-server.js';

const serverDirectory = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.AUTH_API_PORT || 3001);
const server = await createAuthServer({ usersFile: join(serverDirectory, 'data', 'users.json') });

server.on('error', (error) => {
  console.error('Dashora authentication API failed to start:', error);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.info(`Dashora authentication API listening on http://127.0.0.1:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
