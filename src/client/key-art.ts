// Today's whole island in each biome, rendered by the game itself (DAY-3.6). The splash and the
// chart room (UI-10.2) share these files; a browser only fetches the one an <img> asks for.
import keyAutumn from './assets/keyart-autumn.webp';
import keyCoral from './assets/keyart-coral.webp';
import keyFrost from './assets/keyart-frost.webp';
import keyMangrove from './assets/keyart-mangrove.webp';
import keyTropical from './assets/keyart-tropical.webp';
import keyVolcanic from './assets/keyart-volcanic.webp';
import type { Biome } from '../shared/biome.ts';

export const KEY_ART: Record<Biome, string> = {
  tropical: keyTropical,
  volcanic: keyVolcanic,
  autumn: keyAutumn,
  mangrove: keyMangrove,
  frost: keyFrost,
  coral: keyCoral,
};
