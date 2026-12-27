import {defineConfig} from 'drizzle-kit';

const config = defineConfig({
  out: './drizzle',
  schema: './src/database/schema.ts',
  dialect: 'postgresql',
});

export default config;
