// Warms the lazy 3D island chunk so the hunt opens without a wait (UI-7.1).
// Its own module: a component file that also exports functions breaks React fast refresh.

/** Start fetching the 3D island while the player reads the first screen (three.js stays in the game entry). */
export const preload3D = (): void => {
  void import('./three/island3d.ts').catch(() => undefined);
};
