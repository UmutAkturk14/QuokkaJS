import typescript from '@rollup/plugin-typescript';
import dts from 'rollup-plugin-dts';

const entries = {
  main: 'src/main.ts',
  core: 'src/modules/core/index.ts',
  dom: 'src/modules/dom/index.ts',
  events: 'src/modules/eventManager/index.ts',
  geometry: 'src/modules/geometry/index.ts',
  animations: 'src/utils/animations/index.ts',
  utilities: 'src/modules/utilities/index.ts',
  storage: 'src/modules/storage/index.ts',
  chrono: 'src/modules/chrono/index.ts',
  forms: 'src/modules/forms/index.ts',
  observers: 'src/modules/observers/index.ts',
};

export default [
  {
    input: entries,
    output: [
      {
        dir: 'dist', format: 'es', generatedCode: 'es2015',
        entryFileNames: ({ name }) => name === 'main' ? 'quokka.es.js' : '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
      },
      {
        dir: 'dist', format: 'cjs', exports: 'named', generatedCode: 'es2015',
        entryFileNames: ({ name }) => name === 'main' ? 'quokka.cjs' : '[name].cjs',
        chunkFileNames: 'chunks/[name]-[hash].cjs',
      },
    ],
    plugins: [typescript()],
  },
  {
    input: entries.main,
    output: { file: 'dist/quokka.iife.js', format: 'iife', name: 'Q', generatedCode: 'es2015' },
    plugins: [typescript()],
  },
  ...Object.entries(entries).map(([name, input]) => ({
    input,
    output: [
      { file: `dist/${name}.d.ts`, format: 'es' },
      { file: `dist/${name}.d.cts`, format: 'es' },
    ],
    plugins: [dts({ tsconfig: './tsconfig.json' })],
  })),
];
