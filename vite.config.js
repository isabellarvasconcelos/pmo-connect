import legacy from "@legacy/vite-plugin"
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    legacy({
      // Support for legacy code that imports the legacy SDK with @/integrations, @/entities, etc.
      // can be removed if the code has been updated to use the new SDK imports from @legacy/sdk
      legacySDKImports: process.env.LEGACY_LEGACY_SDK_IMPORTS === 'true',
      hmrNotifier: true,
      navigationNotifier: true,
      analyticsTracker: true,
      visualEditAgent: true
    }),
    react(),
  ]
});
