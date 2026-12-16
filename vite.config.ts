import { existsSync } from 'node:fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Local-only helper: serves every file in /api during `npm run dev` (reads .env.local).
 * On Vercel the same files run as serverless functions; this plugin is never part of the build.
 */
function localApi(): Plugin {
  return {
    name: 'local-api',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      for (const [k, v] of Object.entries(env)) if (process.env[k] === undefined) process.env[k] = v;

      server.middlewares.use('/api', async (req, res) => {
        const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
        const name = url.pathname.replace(/^\//, '');
        if (!/^[a-z]+$/.test(name) || !existsSync(`api/${name}.ts`)) {
          res.statusCode = 404;
          res.end();
          return;
        }
        const method = (req.method ?? 'GET').toUpperCase();
        const chunks: Buffer[] = [];
        if (method !== 'GET') for await (const chunk of req) chunks.push(chunk as Buffer);
        const request = new Request(`http://${req.headers.host ?? 'localhost'}/api/${name}${url.search}`, {
          method,
          headers: { 'content-type': 'application/json', 'x-forwarded-for': req.socket.remoteAddress ?? 'local' },
          body: method === 'GET' ? undefined : Buffer.concat(chunks),
        });
        try {
          const mod = await server.ssrLoadModule(`/api/${name}.ts`);
          const handler = mod[method] as ((r: Request) => Promise<Response>) | undefined;
          if (!handler) {
            res.statusCode = 405;
            res.end();
            return;
          }
          const response = await handler(request);
          res.statusCode = response.status;
          response.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          server.config.logger.error(String(err));
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'dev_error' }));
        }
      });
    },
  };
}

export default defineConfig({ plugins: [react(), tailwindcss(), localApi()] });
