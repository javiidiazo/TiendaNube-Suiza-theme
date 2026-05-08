import { build } from "esbuild";

const apiBaseUrl = process.env.APP_URL ?? "http://localhost:3000";

await build({
  entryPoints: ["src/worker/index.tsx"],
  bundle: true,
  format: "esm",
  outfile: "dist/public/worker.js",
  jsx: "automatic",
  jsxImportSource: "@tiendanube/nube-sdk-jsx",
  define: {
    __API_BASE_URL__: JSON.stringify(apiBaseUrl),
  },
});
