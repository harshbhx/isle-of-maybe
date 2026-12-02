// Warms the lazy 3D island chunk so the hunt opens without a wait (UI-7.1).
// Its own module: a component file that also exports functions breaks React fast refresh.

let webgl: boolean | null = null;
/** Whether this browser can make a WebGL context at all; asked once (UI-3.5). */
export const webglSupported = (): boolean => {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement('canvas');
    webgl = c.getContext('webgl2') !== null || c.getContext('webgl') !== null;
  } catch {
    webgl = false;
  }
  return webgl;
};

/**
 * Start fetching the 3D island while the player reads the first screen (three.js stays in the game
 * entry). Without WebGL the 2D island is used, so the 3D chunk is never downloaded (UI-3.5).
 */
export const preload3D = (): void => {
  if (!webglSupported()) return;
  void import('./three/island3d.ts').catch(() => undefined);
};
