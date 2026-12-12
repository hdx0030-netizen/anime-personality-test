import { once } from 'node:events';
import { createPreview } from '../scripts/serve.mjs';

// Keep the static server in the test runner, including on Windows.
export default async function setup(config) {
  const { port } = new URL(config.projects[0].use.baseURL);
  const server = createPreview().listen(Number(port), '127.0.0.1');
  await once(server, 'listening');
  return async () => {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  };
}
