import {defineConfig} from 'vitest/config';

const config = defineConfig({
  // The API tests share one database, so test files run one after another.
  test: {fileParallelism: false, include: ['test/**/*.test.ts'], setupFiles: ['reflect-metadata']},
});

export default config;
