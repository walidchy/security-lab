import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // Only this computer can open the lab. The name has to match the service, or the browser keeps the session cookie back.
  // The shared styles live one folder up.
  server: { host: 'localhost', port: 3000, strictPort: true, fs: { allow: ['..'] } },
  test: { environment: 'jsdom', globals: true },
});
