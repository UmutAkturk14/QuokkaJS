import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, 'dist');
const profile = mkdtempSync(join(tmpdir(), 'quokka-observers-browser-'));
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  try {
    if (path === '/') {
      response.setHeader('Content-Type', 'text/html');
      response.end(readFileSync(join(root, 'tests/browser/observers.html')));
    } else {
      const file = resolve(dist, `.${path}`);
      if (!file.startsWith(`${dist}${sep}`) || !file.endsWith('.js')) { response.writeHead(404).end(); return; }
      response.setHeader('Content-Type', 'text/javascript');
      response.end(readFileSync(file));
    }
  } catch { response.writeHead(404).end(); }
});

try {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  const browser = spawn(process.env.CHROME_BIN || 'google-chrome', [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-background-networking', '--no-first-run',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--remote-debugging-pipe',
    `--user-data-dir=${profile}`,
  ], { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] });
  const pending = new Map();
  const events = new Map();
  const closed = new Promise(resolve => browser.once('close', resolve));
  let sequence = 0, buffer = '', errors = '';
  const fail = error => {
    for (const waiter of pending.values()) waiter.reject(error);
    for (const waiter of events.values()) waiter.reject(error);
    pending.clear(); events.clear();
  };
  browser.stderr.setEncoding('utf8').on('data', data => { errors = (errors + data).slice(-3000); });
  browser.on('error', fail);
  browser.on('exit', code => fail(new Error(`Chrome exited (${code}): ${errors}`)));
  browser.stdio[4].setEncoding('utf8').on('data', data => {
    buffer += data;
    let end;
    while ((end = buffer.indexOf('\0')) !== -1) {
      const message = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (message.id) {
        const waiter = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) waiter?.reject(new Error(JSON.stringify(message.error)));
        else waiter?.resolve(message.result);
      } else {
        const key = `${message.sessionId}:${message.method}`;
        const waiter = events.get(key);
        if (waiter) { events.delete(key); waiter.resolve(message.params); }
      }
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    browser.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
  });
  const timeout = setTimeout(() => { fail(new Error('Observer browser checks timed out')); browser.kill('SIGKILL'); }, 30000);
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Target.activateTarget', { targetId });
    await send('Page.enable', {}, sessionId);
    const loaded = new Promise((resolve, reject) => events.set(`${sessionId}:Page.loadEventFired`, { resolve, reject }));
    const address = server.address();
    await send('Page.navigate', { url: `http://127.0.0.1:${address.port}/` }, sessionId);
    await loaded;
    const evaluation = await send('Runtime.evaluate', {
      expression: `new Promise(resolve => {
        const deadline = Date.now() + 25000;
        const check = () => {
          const element = document.getElementById('results');
          if (element && ['passed', 'failed'].includes(element.dataset.status)) {
            resolve({ status: element.dataset.status, ...JSON.parse(element.textContent) });
          } else if (Date.now() > deadline) {
            resolve({ status: 'timeout', html: document.body.innerHTML.slice(-2000) });
          } else setTimeout(check, 20);
        };
        check();
      })`,
      awaitPromise: true, returnByValue: true,
    }, sessionId);
    assert.ok(!evaluation.exceptionDetails, JSON.stringify(evaluation.exceptionDetails));
    const summary = evaluation.result.value;
    assert.equal(summary.status, 'passed', JSON.stringify(summary, null, 2));
    console.log(`Chrome observer checks passed: ${summary.passed}/${summary.total}.`);
  } finally {
    clearTimeout(timeout);
    if (browser.exitCode === null && browser.signalCode === null) browser.kill('SIGTERM');
    await closed;
  }
} finally {
  await new Promise(resolve => server.close(resolve));
  rmSync(profile, { recursive: true, force: true });
}
