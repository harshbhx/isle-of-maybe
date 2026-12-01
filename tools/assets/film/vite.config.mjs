// Builds the film harness: the real 3D island, scripted from outside (tools/assets/film).
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
export default { root: here, build: { outDir: '/tmp/iom-film', emptyOutDir: true }, logLevel: 'error' };
