import { createWebServer } from './server.js';

export { createWebServer };
export type { WebServerOptions } from './server.js';

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  const server = createWebServer();
  const port = Number(process.env.PORT ?? '3001');
  server.listen(port, () => {
    console.log(`Web BFF listening on port ${port}`);
  });
}
