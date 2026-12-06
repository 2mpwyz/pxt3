import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import { loadEnv } from "vite";
import path from "path";
import { createServer } from "./server";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ""));

  return {
  server: {
    host: "::",
    port: 8080,
    allowedHosts: ["sb-3xnkwf1i2pbg.vercel.run"],
  },
  build: {
    outDir: "dist/spa",
  },
  optimizeDeps: {
    force: true,
  },
  plugins: [react(), expressPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./client"),
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },
  };
});

function expressPlugin(): Plugin {
  return {
    name: "express-plugin",
    apply: "serve", // Only apply during development (serve mode)
    configureServer(server) {
      const app = createServer();

      // Add Express app as middleware to Vite dev server
      server.middlewares.use(app);
    },
  };
}
