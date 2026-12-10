import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rollup } from 'rollup';
import ts from 'typescript';
import { runInNewContext } from 'node:vm';

const root = fileURLToPath(new URL('../', import.meta.url));
const consumer = mkdtempSync(join(tmpdir(), 'quokka-package-'));
const modules = {
  core: 'Core', dom: 'DOM', events: 'eventManager', geometry: 'geometry',
  observers: 'Observers', forms: 'Forms', animations: 'css', utilities: 'Utilities', storage: 'Storage', chrono: 'Chrono',
};
const run = (command, args) => execFileSync(command, args, { cwd: consumer, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

try {
  const packed = JSON.parse(execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', consumer], { cwd: root, encoding: 'utf8' }))[0];
  assert.ok(!packed.files.some(file => file.path === 'dist/quokka.cjs.js'), 'obsolete CommonJS output included');
  const installed = join(consumer, 'node_modules/quokka-toolkit');
  mkdirSync(installed, { recursive: true });
  run('tar', ['-xzf', join(consumer, packed.filename), '--strip-components=1', '-C', installed]);
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({ private: true, type: 'module' }));

  const checks = `
    const entries = ${JSON.stringify(modules)};
    for (const name of ['window', 'document', 'localStorage', 'sessionStorage', 'navigator', 'screen', 'HTMLElement', 'getComputedStyle', 'Node', 'HTMLFormElement', 'FormData', 'IntersectionObserver', 'ResizeObserver', 'MutationObserver']) {
      Object.defineProperty(globalThis, name, { configurable: true, get() { throw new Error('Import accessed ' + name); } });
    }
    const root = await load('quokka-toolkit');
    const imported = {};
    for (const [path, symbol] of Object.entries(entries)) {
      imported[path] = await load('quokka-toolkit/' + path);
      assert.ok(imported[path][symbol], path + ' export');
    }
    assert.equal(root.Core, imported.core.Core);
    assert.equal(root.Storage, imported.storage.Storage);
    assert.equal(root.Chrono, imported.chrono.Chrono);
    assert.equal(root.Forms, imported.forms.Forms);
    assert.equal(root.Observers, imported.observers.Observers);
    for (const kind of ['visibility', 'resize', 'mutations']) {
      const stop = imported.observers.Observers[kind]([], () => {});
      stop(); stop();
    }
    assert.equal(imported.chrono.Chrono.addMinutes(1, 0).getTime(), 60000);
    assert.equal(imported.utilities.Utilities.isTruthy('yes'), true);

    const makeStore = () => {
      const data = new Map([['expired', JSON.stringify({ value: 'old', expiresAt: 1 })]]);
      return { get length() { return data.size; }, key: i => [...data.keys()][i] ?? null,
        getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
        removeItem: key => data.delete(key), clear: () => data.clear() };
    };
    const local = makeStore(), session = makeStore();
    let localReads = 0, sessionReads = 0;
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { localReads++; return local; } });
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, get() { sessionReads++; return session; } });
    const storage = imported.storage.Storage;
    const api = storage.local;
    assert.equal(localReads, 0);
    assert.equal(sessionReads, 0);
    api.set({ name: 'answer', value: '42' });
    assert.equal(api.get('answer'), '42');
    assert.equal(local.getItem('expired'), null);
    assert.equal(sessionReads, 0);
    assert.notEqual(session.getItem('expired'), null);
    storage.session.set({ name: 'answer', value: 'session' });
    assert.equal(storage.session.get('answer'), 'session');
    assert.equal(session.getItem('expired'), null);
    assert.equal(api.get('answer'), '42');
    local.setItem('expired-again', JSON.stringify({ value: 'old', expiresAt: 1 }));
    storage.cleanExpired();
    assert.equal(local.getItem('expired-again'), null);
  `;
  writeFileSync(join(consumer, 'esm.mjs'), `import assert from 'node:assert/strict';\nconst load = name => import(name);\n${checks}`);
  writeFileSync(join(consumer, 'commonjs.cjs'), `const assert = require('node:assert/strict');\nconst load = name => require(name);\n(async () => { ${checks} })().catch(error => { console.error(error); process.exitCode = 1; });`);
  run(process.execPath, ['esm.mjs']);
  run(process.execPath, ['commonjs.cjs']);

  const context = {};
  for (const name of ['window', 'document', 'localStorage', 'sessionStorage']) {
    Object.defineProperty(context, name, { get() { throw new Error(`IIFE import accessed ${name}`); } });
  }
  runInNewContext(readFileSync(join(installed, 'dist/quokka.iife.js'), 'utf8'), context);
  assert.equal(context.Q.Chrono.addMinutes(1, 0).getTime(), 60000);

  const typeConsumer = `
    import { $, Core, Storage, Chrono, Utilities, Forms as RootForms, Observers as RootObservers } from 'quokka-toolkit';
    import { Core as ModuleCore } from 'quokka-toolkit/core';
    import { Forms } from 'quokka-toolkit/forms';
    import { Observers, type ObserverCleanup } from 'quokka-toolkit/observers';
    import { DOM } from 'quokka-toolkit/dom';
    import { eventManager, type DelegatedEventHandler } from 'quokka-toolkit/events';
    import { geometry } from 'quokka-toolkit/geometry';
    import { css } from 'quokka-toolkit/animations';
    import { Storage as ModuleStorage } from 'quokka-toolkit/storage';
    import { Chrono as ModuleChrono } from 'quokka-toolkit/chrono';
    import { Utilities as ModuleUtilities } from 'quokka-toolkit/utilities';
    const selection: Core = $(document.createElement('div'));
    const moduleStorage: typeof ModuleStorage = Storage;
    const rootStorage: typeof Storage = ModuleStorage;
    const delegated: DelegatedEventHandler<'click.menu'> = (event, matched) => {
      const button: number = event.button;
      const target: Element = matched;
      void [button, target];
    };
    selection.on('click.menu', '.item', delegated, { capture: true })
      .once('keydown', (event) => { const key: string = event.key; void key; })
      .off('.menu', '.item', delegated);
    // @ts-expect-error click events have no key property
    selection.on('click', event => event.key);
    const form = document.createElement('form');
    const forms: typeof Forms = RootForms;
    const data: FormData = forms.serialize(form, new SubmitEvent('submit').submitter);
    const populated: HTMLFormElement = Forms.populate(form, { title: 'value', agree: true });
    const valid: boolean = Forms.validate(form).valid;
    const parsed: number = Forms.parseField(form, 'count', value => {
      if (typeof value !== 'string') throw new TypeError('Expected count');
      return Number(value);
    });
    // @ts-expect-error no implicit numeric field values
    Forms.setField(form, 'count', 42);
    void [data, populated, valid, parsed];
    const observers: typeof Observers = RootObservers;
    const cleanup: ObserverCleanup = observers.visibility(document.querySelectorAll('.target'), entry => {
      const ratio: number = entry.intersectionRatio;
      void ratio;
    }, { once: true, rootMargin: '20px' });
    observers.resize(document.body, entry => { const width: number = entry.contentRect.width; void width; }, { box: 'border-box' });
    observers.mutations(document.body, records => { const target: Node = records[0].target; void target; }, { childList: true });
    cleanup(); cleanup();
    // @ts-expect-error observer targets are explicit elements rather than selectors
    observers.visibility('.target', () => {});
    const other: ModuleCore = selection.hide().show();
    const width: number = other.outerWidth(true);
    const date: Date = ModuleChrono.addMinutes(1, 0);
    ModuleStorage.local.set({ name: 'example', value: 'ok' });
    const truthy: boolean = ModuleUtilities.isTruthy('yes');
    css.call(selection, 'color', 'red');
    void [moduleStorage, rootStorage, Storage, Chrono, Utilities, DOM, eventManager, geometry, width, date, truthy];
    // @ts-expect-error invalid selector
    $(42);
    // @ts-expect-error storage entries require a name
    ModuleStorage.local.set({ value: 'invalid' });
    // @ts-expect-error invalid time unit
    ModuleChrono.timeLeft(0, 'centuries');
  `;
  writeFileSync(join(consumer, 'consumer.mts'), typeConsumer);
  writeFileSync(join(consumer, 'consumer.cts'), typeConsumer);
  for (const resolution of ['Node16', 'NodeNext', 'Bundler']) {
    writeFileSync(join(consumer, 'tsconfig.json'), JSON.stringify({ compilerOptions: {
      target: 'ES2020', module: resolution === 'Bundler' ? 'ESNext' : resolution, moduleResolution: resolution,
      strict: true, noEmit: true, types: [],
    }, files: resolution === 'Bundler' ? ['consumer.mts'] : ['consumer.mts', 'consumer.cts'] }));
    run(process.execPath, [join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json']);
  }

  for (const name of Object.keys(modules)) {
    const entry = run(process.execPath, ['--input-type=module', '-e', `console.log(import.meta.resolve('quokka-toolkit/${name}'))`]).trim();
    const bundle = await rollup({ input: fileURLToPath(entry) });
    try {
      const { output } = await bundle.generate({ format: 'es' });
      const code = output.map(chunk => chunk.code ?? '').join('\n');
      if (name !== 'storage') {
        assert.doesNotMatch(code, /localStorage|sessionStorage|QuokkaStorage/, `${name} bundles storage`);
      }
      if (name !== 'chrono') assert.doesNotMatch(code, /class Chrono/, `${name} bundles Chrono`);
      if (name !== 'utilities') assert.doesNotMatch(code, /class Utilities/, `${name} bundles Utilities`);
      if (name !== 'observers') assert.doesNotMatch(code, /const Observers\s*=/, `${name} bundles Observers`);
      if (name !== 'forms') assert.doesNotMatch(code, /const Forms\s*=/, `${name} bundles Forms`);
      if (name !== 'core') assert.doesNotMatch(code, /class Core/, `${name} bundles Core`);
      if (['chrono', 'storage'].includes(name)) {
        assert.doesNotMatch(code, /document\.|window\.|getComputedStyle/, `${name} bundles DOM code`);
      }
    } finally { await bundle.close(); }
  }

  const inspect = directory => {
    for (const item of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, item.name);
      if (item.isDirectory()) inspect(path);
      else if (/\.(?:js|cjs|ts|cts)$/.test(item.name)) {
        const text = readFileSync(path, 'utf8');
        assert.doesNotMatch(text, /["']@(?:modules|utils|type|quokka)(?:\/|["'])/, `${path} leaks an alias`);
        if (/\.(?:js|cjs)$/.test(item.name)) {
          const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
          const inspectSyntax = node => {
            if (ts.isVariableDeclarationList(node)) {
              const globalBridge = item.name === 'quokka.iife.js' && node.parent === source.statements[0] &&
                node.declarations.length === 1 && node.declarations[0].name.getText(source) === 'Q';
              assert.ok(globalBridge || node.flags & (ts.NodeFlags.Let | ts.NodeFlags.Const), `${path} contains downlevel var declarations`);
            }
            ts.forEachChild(node, inspectSyntax);
          };
          inspectSyntax(source);
        }
      }
    }
  };
  inspect(join(installed, 'dist'));
  console.log('Packed-package checks passed: all 11 entries in ESM/CommonJS, browser-free imports, lazy storage, Node16/NodeNext/Bundler types, and module isolation.');
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
