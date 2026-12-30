import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(import.meta.url);
const root = resolve(dirname(script), '..');
const runtime = resolve(root, '.vira-local');
const ownerFile = resolve(runtime, 'owner.json');
const statusFile = resolve(runtime, 'status.json');
const supervisorLog = resolve(runtime, 'supervisor.log');
const vite = resolve(root, 'node_modules/vite/bin/vite.js');
const host = '127.0.0.1';
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function config(previous = {}) {
  const apiPort = Number(process.env.VIRA_API_PORT || previous.apiPort || 8000);
  const webPort = Number(process.env.VIRA_WEB_PORT || previous.webPort || 5173);
  const python = process.env.VIRA_PYTHON || previous.python || (process.platform === 'win32' ? 'python' : 'python3');
  if (![apiPort, webPort].every(v => Number.isInteger(v) && v > 0 && v < 65536) || apiPort === webPort) throw new Error('Use two different valid TCP ports.');
  return { apiPort, webPort, python };
}
function readJson(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}
function isAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; }
  catch (error) { return error.code !== 'ESRCH'; }
}
function removeFile(file) {
  try { unlinkSync(file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
function activeOwner() {
  const owner = readJson(ownerFile);
  return owner && isAlive(owner.pid) ? owner : null;
}
function stopFile(owner) { return resolve(runtime, `stop-${owner.token}`); }
function checkPort(port) {
  return new Promise((ok, fail) => {
    const server = createServer();
    server.once('error', () => fail(new Error(`Port ${port} is already in use. Stop that stand or choose another VIRA port.`)));
    server.listen(port, host, () => server.close(ok));
  });
}
async function preflight(cfg) {
  if (!existsSync(vite)) throw new Error('Dependencies missing. Run npm ci in the VIRA directory first.');
  await Promise.all([checkPort(cfg.apiPort), checkPort(cfg.webPort)]);
}
async function health(port, path) {
  try {
    const response = await fetch(`http://${host}:${port}${path}`, { signal: AbortSignal.timeout(1500) });
    await response.body?.cancel();
    return response.ok;
  } catch { return false; }
}
function urls(cfg) { return { web: `http://${host}:${cfg.webPort}/portfolio/`, api: `http://${host}:${cfg.apiPort}/api/health` }; }
async function healthStatus(cfg) {
  const [web, api] = await Promise.all([health(cfg.webPort, '/portfolio/'), health(cfg.apiPort, '/api/health')]);
  return { web, api };
}

async function supervise(cfg) {
  mkdirSync(runtime, { recursive: true });
  const old = readJson(ownerFile);
  if (old && isAlive(old.pid)) throw new Error(`VIRA supervisor is already running (PID ${old.pid}).`);
  if (old) removeFile(ownerFile);
  const owner = { token: randomUUID(), pid: process.pid, ...cfg, startedAt: new Date().toISOString() };
  writeFileSync(ownerFile, JSON.stringify(owner), { flag: 'wx' });
  const services = [
    { name: 'API', command: cfg.python, args: ['-u', '-m', 'vira', '--host', host, '--port', String(cfg.apiPort)], cwd: root, port: cfg.apiPort, env: { ...process.env, PYTHONPATH: resolve(root, 'apps/api/src') } },
    { name: 'Web', command: process.execPath, args: [vite, '--host', host, '--port', String(cfg.webPort), '--strictPort'], cwd: resolve(root, 'apps/web'), port: cfg.webPort, env: { ...process.env, API_PROXY_TARGET: `http://${host}:${cfg.apiPort}` } },
  ].map(service => ({ ...service, child: null, timer: null, failures: 0, restarts: 0, state: 'starting' }));
  let stopping = false;
  let heartbeat;
  function log(message) {
    appendFileSync(supervisorLog, `[${new Date().toISOString()}] ${message}\n`);
    if (process.argv[2] === 'foreground') console.log(message);
  }
  function publish() {
    const snapshot = { ...owner, updatedAt: new Date().toISOString(), services: Object.fromEntries(services.map(service => [service.name, { pid: service.child?.pid ?? null, state: service.state, restarts: service.restarts }])) };
    const tmp = `${statusFile}.${owner.token}.tmp`;
    try { writeFileSync(tmp, JSON.stringify(snapshot, null, 2)); renameSync(tmp, statusFile); }
    catch (error) { log(`Could not write status: ${error.message}`); }
  }
  function schedule(service) {
    if (stopping) return;
    service.failures += 1;
    service.restarts += 1;
    const delay = Math.min(30000, 1000 * 2 ** Math.min(service.failures - 1, 5));
    service.state = 'restarting';
    log(`${service.name} will restart in ${delay / 1000}s.`);
    publish();
    service.timer = setTimeout(() => { service.timer = null; void launch(service); }, delay);
  }
  async function launch(service) {
    if (stopping) return;
    let fd;
    try {
      await checkPort(service.port);
      if (stopping) return;
      const logPath = resolve(runtime, `${service.name.toLowerCase()}.log`);
      appendFileSync(logPath, `\n[${new Date().toISOString()}] Starting ${service.name}\n`);
      fd = openSync(logPath, 'a');
      const child = spawn(service.command, service.args, { cwd: service.cwd, env: service.env || process.env, windowsHide: true, stdio: ['ignore', fd, fd] });
      service.child = child;
      service.state = 'running';
      const started = Date.now();
      child.once('spawn', () => { log(`${service.name} started (PID ${child.pid}).`); publish(); });
      child.once('error', error => log(`${service.name}: ${error.message}`));
      child.once('close', (code, signal) => {
        service.child = null;
        service.state = 'stopped';
        log(`${service.name} stopped (${signal ?? code}).`);
        if (Date.now() - started > 30000) service.failures = 0;
        if (!stopping) schedule(service);
      });
    } catch (error) {
      log(`${service.name}: ${error.message}`);
      schedule(service);
    } finally { if (fd !== undefined) closeSync(fd); }
  }
  async function stop() {
    if (stopping) return;
    stopping = true;
    clearInterval(heartbeat);
    for (const service of services) {
      clearTimeout(service.timer);
      service.state = 'stopping';
      if (service.child?.exitCode === null) service.child.kill();
    }
    const until = Date.now() + 5000;
    while (services.some(service => service.child) && Date.now() < until) await sleep(100);
    log('Supervisor stopped.');
    removeFile(stopFile(owner));
    if (readJson(ownerFile)?.token === owner.token) {
      removeFile(statusFile);
      removeFile(ownerFile);
    }
  }
  process.once('SIGINT', () => { void stop(); });
  process.once('SIGTERM', () => { void stop(); });
  try {
    await preflight(cfg);
    log(`Supervisor started (PID ${process.pid}).`);
    heartbeat = setInterval(() => {
      if (existsSync(stopFile(owner))) { void stop(); return; }
      publish();
    }, 750);
    await Promise.all(services.map(launch));
    publish();
  } catch (error) {
    log(error.message);
    await stop();
    throw error;
  }
}

async function start(cfg) {
  const running = activeOwner();
  if (running) { console.log(`VIRA is already managed by PID ${running.pid}.`); await printStatus(); return; }
  await preflight(cfg);
  mkdirSync(runtime, { recursive: true });
  const fd = openSync(supervisorLog, 'a');
  let child;
  try {
    child = spawn(process.execPath, [script, '--supervise'], {
      cwd: root, detached: true, windowsHide: true, stdio: ['ignore', fd, fd],
      env: { ...process.env, VIRA_API_PORT: String(cfg.apiPort), VIRA_WEB_PORT: String(cfg.webPort), VIRA_PYTHON: cfg.python },
    });
    await new Promise((ok, fail) => { child.once('spawn', ok); child.once('error', fail); });
    child.unref();
  } finally { closeSync(fd); }
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const owner = activeOwner();
    if (owner) {
      const result = await healthStatus(owner);
      if (result.web && result.api) { console.log(`VIRA running in background: ${urls(owner).web}`); console.log(`API: ${urls(owner).api}`); return; }
    }
    if (child.exitCode !== null && !owner) break;
    await sleep(400);
  }
  throw new Error(`VIRA did not become ready. See ${supervisorLog} and service logs. Run npm run local:status to check.`);
}

async function stopManaged() {
  const owner = activeOwner();
  if (!owner) { console.log('VIRA supervisor is not running.'); return; }
  writeFileSync(stopFile(owner), 'stop\n');
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (activeOwner()?.token !== owner.token) { console.log('VIRA stopped.'); return; }
    await sleep(200);
  }
  throw new Error(`Supervisor did not stop in time. See ${supervisorLog}. No unrelated processes were terminated.`);
}
async function printStatus() {
  const owner = activeOwner();
  if (!owner) { console.log('VIRA supervisor is not running.'); return; }
  const status = readJson(statusFile);
  const result = await healthStatus(owner);
  console.log(`Supervisor PID ${owner.pid}; Web ${result.web ? 'OK' : 'unavailable'}; API ${result.api ? 'OK' : 'unavailable'}`);
  if (status?.token === owner.token) console.log(JSON.stringify(status.services, null, 2));
  console.log(`Logs: ${runtime}`);
  if (!result.web || !result.api) process.exitCode = 1;
}

try {
  const action = process.argv[2] || 'start';
  if (action === 'start') await start(config());
  else if (action === '--supervise' || action === 'foreground') await supervise(config());
  else if (action === 'status') await printStatus();
  else if (action === 'stop') await stopManaged();
  else if (action === 'restart') { const cfg = config(activeOwner() || {}); await stopManaged(); await start(cfg); }
  else throw new Error('Use start, stop, restart, status or foreground.');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
