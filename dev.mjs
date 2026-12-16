import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isWin = process.platform === 'win32';

const children = [];
let shuttingDown = false;

function start(label, command, args, opts = {}) {
  const child = spawn(command, args, {
    cwd: __dirname,
    stdio: 'inherit',
    ...opts,
  });
  children.push(child);
  child.on('exit', (code) => {
    if (shuttingDown) return;
    console.error(`[${label}] exited with code ${code ?? 0}`);
    shutdown(code ?? 1);
  });
  return child;
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    try {
      if (isWin && child.pid) {
        spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
          stdio: 'ignore',
        });
      } else {
        child.kill('SIGTERM');
      }
    } catch {
      // ignore
    }
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

// 1) Backend API server (Express + JSON storage) on port 3001
start('api', process.execPath, [path.join(__dirname, 'server.js')]);

// 2) Vite dev server on port 3000 (proxies /api to the backend)
const viteBin = path.join(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
start('web', process.execPath, [viteBin, '--port=3000', '--host=0.0.0.0']);
