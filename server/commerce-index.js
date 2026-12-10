import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createCommerceServer } from './commerce-server.js';

const serverDirectory = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.COMMERCE_API_PORT || 3002);
const server = await createCommerceServer({ dataFile: join(serverDirectory, 'data', 'commerce.json') });

server.on('error', (error) => {
  console.error('Dashora commerce API failed to start:', error);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.info(`Dashora commerce API listening on http://127.0.0.1:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
