import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function disableViteClientWs() {
  return {
    name: 'disable-vite-client-ws',
    transform(code: string, id: string) {
      if (id.includes('vite/dist/client/client.mjs')) {
        return code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled */',
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), disableViteClientWs()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
    ws: false,
  },
});
