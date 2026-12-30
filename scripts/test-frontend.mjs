import {preview} from 'vite';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';

const server = await preview({
  root: resolve('apps/web'),
  preview: {host: '127.0.0.1', port: 0, strictPort: true},
});
try {
  const address = server.httpServer.address();
  if (!address || typeof address === 'string') throw new Error('Vite preview did not start');
  const code = await new Promise((resolveExit,reject) => {
    const child = spawn(process.execPath, [
      resolve('node_modules/@playwright/test/cli.js'), 'test', ...process.argv.slice(2)
    ], {
      stdio:'inherit',
      env:{...process.env,VIRA_E2E_URL:'http://127.0.0.1:'+address.port}
    });
    child.once('error', reject);
    child.once('exit', status => resolveExit(status ?? 1));
  });
  process.exitCode = code;
} finally {
  server.httpServer.closeAllConnections();
  await new Promise(resolveClose=>server.httpServer.close(resolveClose));
}
