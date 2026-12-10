import { spawn } from 'node:child_process';

const steps = [
  ['lint', 'node_modules/eslint/bin/eslint.js', '.'],
  ['source types', 'node_modules/typescript/bin/tsc', '--noEmit'],
  ['runtime test types', 'node_modules/typescript/bin/tsc', '-p', 'tsconfig.runtime-tests.json'],
  ['unit coverage', 'node_modules/vitest/vitest.mjs', 'run', '--coverage'],
  ['clean output', 'scripts/clean-dist.mjs'],
  ['build', 'node_modules/rollup/dist/bin/rollup', '--config'],
  ['declaration types', 'node_modules/typescript/bin/tsc', '-p', 'tsconfig.type-tests.json'],
  ['isolated consumer types', 'node_modules/typescript/bin/tsc', '-p', 'tsconfig.package-tests.json'],
  ['packed package', 'scripts/test-package.mjs'],
  ['form browser checks', 'scripts/test-forms-browser.mjs'],
  ['observer browser checks', 'scripts/test-observers-browser.mjs'],
  ['geometry and animation browser checks', 'scripts/test-geometry-animations-browser.mjs'],
];

for (const [label, ...args] of steps) {
  console.log(`Checking ${label}`);
  const code = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { stdio: 'inherit' });
    child.once('error', reject);
    child.once('close', resolve);
  });
  if (code !== 0) {
    process.exitCode = code ?? 1;
    break;
  }
}
