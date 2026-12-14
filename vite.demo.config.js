
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const demoRoot = fileURLToPath(
  new URL("./examples", import.meta.url)
);

export default defineConfig({
  root: demoRoot,

  resolve: {
    alias: {
      seasonfx: fileURLToPath(
        new URL("./src/index.js", import.meta.url)
      )
    }
  },

  server: {
    host: "0.0.0.0"
  }
});
