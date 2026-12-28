import {defineConfig} from 'vitest/config';

const config = defineConfig({
  test: {include: ['test/**/*.test.ts'], setupFiles: ['reflect-metadata']},
});

export default config;
