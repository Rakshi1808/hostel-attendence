import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The port must stay 5173: the backend CORS config only allows 5173 and 3000.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
