import { defineConfig } from 'vitest/config';

// Subir o MongoDB temporário pode levar mais que os 10 s padrão na primeira vez.
export default defineConfig({
  test: { hookTimeout: 60_000 },
});
