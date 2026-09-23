import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist/manage-transactions",
    lib: {
      entry: "src/portable/index.ts",
      formats: ["es"],
      fileName: () => "transactions.js",
      cssFileName: "style",
    },
    rollupOptions: { external: ["react", "react/jsx-runtime"] },
  },
});
