import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { federation } from "@module-federation/vite"
import { sharedSingletons } from "@jacobsen1/game-hub-sdk/federation"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // Also a Module Federation remote: the game hub loads ./mount from remoteEntry.js.
    federation({
      name: "minesweeper",
      filename: "remoteEntry.js",
      exposes: { "./mount": "./src/mount.tsx" },
      // Shared as singletons with the game hub, so the hub and the game use one React.
      shared: sharedSingletons,
      dts: false,
    }),
  ],
  // VITE_BASE sets the public path when published under a sub-path.
  base: process.env.VITE_BASE ?? "./",
  server: {
    port: 3000,
    strictPort: true,
  },
  preview: {
    port: 5002,
    strictPort: true,
    cors: true,
  },
  build: {
    outDir: "build",
    target: "esnext",
  },
})
