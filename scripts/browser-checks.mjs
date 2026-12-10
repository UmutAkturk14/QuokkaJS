import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

export async function runBrowserChecks({ fixture, label, timeoutMs = 30000 }) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const dist = resolve(root, 'dist');
  const artifacts = resolve(root, 'test-results', label);
  rmSync(artifacts, { recursive: true, force: true });
  const profile = mkdtempSync(join(tmpdir(), `quokka-${label}-browser-`));
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    try {
      if (path === '/') {
        response.setHeader('Content-Type', 'text/html');
        response.end(readFileSync(resolve(root, fixture)));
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
    let sequence = 0, buffer = '', errors = '', terminalError;
    let sessionId, summary;
    const fail = error => {
      terminalError = error;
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
      if (terminalError) { reject(terminalError); return; }
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      browser.stdio[3].write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });
    const timeout = setTimeout(() => { fail(new Error(`${label} browser checks timed out`)); browser.kill('SIGKILL'); }, timeoutMs);
    try {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
      ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
      await send('Target.activateTarget', { targetId });
      await send('Page.enable', {}, sessionId);
      const loaded = new Promise((resolve, reject) => events.set(`${sessionId}:Page.loadEventFired`, { resolve, reject }));
      const address = server.address();
      await send('Page.navigate', { url: `http://127.0.0.1:${address.port}/` }, sessionId);
      await loaded;
      const evaluation = await send('Runtime.evaluate', {
        expression: `new Promise(resolve => {
          const deadline = Date.now() + ${Math.max(100, timeoutMs - 5000)};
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
      summary = evaluation.result.value;
      assert.equal(summary.status, 'passed', JSON.stringify(summary, null, 2));
      assert.ok(Number.isInteger(summary.total) && summary.total > 0, 'Browser suite ran no scenarios');
      assert.equal(summary.passed, summary.total, 'Browser summary contains failures');
      assert.equal(summary.results.length, summary.total, 'Browser result count mismatch');
      assert.ok(summary.results.every(result => result.passed === true), 'Browser scenario failed');
      console.log(`Chrome ${label} checks passed: ${summary.passed}/${summary.total}.`);
    } catch (error) {
      mkdirSync(artifacts, { recursive: true });
      writeFileSync(join(artifacts, 'failure.json'), JSON.stringify({ error: String(error.stack ?? error), summary, stderr: errors }, null, 2));
      if (sessionId && !terminalError) {
        try {
          const page = await send('Runtime.evaluate', { expression: 'document.documentElement.outerHTML', returnByValue: true }, sessionId);
          writeFileSync(join(artifacts, 'page.html'), page.result.value);
          const shot = await send('Page.captureScreenshot', { format: 'png' }, sessionId);
          writeFileSync(join(artifacts, 'page.png'), Buffer.from(shot.data, 'base64'));
        } catch { /* Diagnostics must not replace the original failure. */ }
      }
      throw error;
    } finally {
      clearTimeout(timeout);
      if (browser.exitCode === null && browser.signalCode === null) browser.kill('SIGTERM');
      const forceClose = setTimeout(() => browser.kill('SIGKILL'), 3000);
      await closed;
      clearTimeout(forceClose);
    }
  } finally {
    await new Promise(resolve => server.close(resolve));
    rmSync(profile, { recursive: true, force: true });
  }
}
