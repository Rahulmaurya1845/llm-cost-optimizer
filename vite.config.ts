import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Local-only helper: serves api/intake.ts at /api/intake during `npm run dev`, reading .env.local.
 * On Vercel the same file runs as a serverless function; this plugin is never part of the build.
 */
function localApi(): Plugin {
  return {
    name: 'local-api',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      for (const [k, v] of Object.entries(env)) if (process.env[k] === undefined) process.env[k] = v;

      server.middlewares.use('/api/intake', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end();
          return;
        }
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const request = new Request('http://localhost/api/intake', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': req.socket.remoteAddress ?? 'local' },
          body: Buffer.concat(chunks),
        });
        try {
          const mod = await server.ssrLoadModule('/api/intake.ts');
          const response: Response = await mod.POST(request);
          res.statusCode = response.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(await response.text());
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