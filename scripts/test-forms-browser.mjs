import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, 'dist');
const profile = mkdtempSync(join(tmpdir(), 'quokka-forms-browser-'));
const server = createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  try {
    if (path === '/') {
      response.setHeader('Content-Type', 'text/html');
      response.end(readFileSync(join(root, 'tests/browser/forms.html')));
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
  const address = server.address();
  const browser = spawn(process.env.CHROME_BIN || 'google-chrome', [
    '--headless', '--no-sandbox', '--disable-gpu', '--disable-background-networking', '--no-first-run',
    `--user-data-dir=${profile}`, '--dump-dom', '--virtual-time-budget=10000', `http://127.0.0.1:${address.port}/`,
  ], { stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '', errors = '';
  browser.stdout.setEncoding('utf8').on('data', data => { output += data; });
  browser.stderr.setEncoding('utf8').on('data', data => { errors += data; });
  const timeout = setTimeout(() => browser.kill('SIGKILL'), 30000);
  try {
    const code = await new Promise((resolve, reject) => { browser.once('error', reject); browser.once('close', resolve); });
    assert.equal(code, 0, `Chrome failed: ${errors.slice(-2000)}`);
    const match = output.match(/<pre id="results" data-status="(passed|failed)">([\s\S]*?)<\/pre>/);
    assert.ok(match, `Browser checks did not finish: ${output.slice(-3000)}`);
    const summary = match[2].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    assert.equal(match[1], 'passed', summary);
    const results = JSON.parse(summary);
    console.log(`Chrome form checks passed: ${results.passed}/${results.total}.`);
  } finally { clearTimeout(timeout); }
} finally {
  await new Promise(resolve => server.close(resolve));
  rmSync(profile, { recursive: true, force: true });
}
