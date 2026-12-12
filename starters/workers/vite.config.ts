import tailwindcss from "@tailwindcss/vite";
import tinynext from "tinynext";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [tailwindcss(), tinynext({ workers: true })],
  fmt: { sortImports: true },
  lint: { options: { typeAware: true, typeCheck: true } },
});
