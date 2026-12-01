// Wrangler bundles .woff2 imports as raw bytes (the "Data" rule in wrangler.jsonc).
declare module '*.woff2' {
  const data: ArrayBuffer;
  export default data;
}
