import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const configUrl = new URL('../tsconfig.paths.json', import.meta.url);
const { compilerOptions } = JSON.parse(readFileSync(configUrl, 'utf8'));
const baseUrl = fileURLToPath(new URL(`${compilerOptions.baseUrl}/`, configUrl));
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const importAliases = Object.entries(compilerOptions.paths).map(([name, targets]) => {
  if (targets.length !== 1) {
    throw new Error(`Alias ${name} must have exactly one target.`);
  }
  const pattern = name.split('*').map(escapeRegex).join('(.*)');
  return {
    find: new RegExp(`^${pattern}$`),
    replacement: resolve(baseUrl, targets[0]).replace('*', '$1'),
  };
});
