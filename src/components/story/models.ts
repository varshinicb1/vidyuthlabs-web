import { useGLTF } from '@react-three/drei';

/** The CAD models of the product renders, made by scripts/models/export.py. */
const PATHS = { analytex: '/models/analytex.glb', nanox: '/models/nanox.glb' };

// (path, no Draco, Meshopt): the Meshopt decoder is bundled, Draco's would come from a CDN
export const useModel = (name: keyof typeof PATHS) => useGLTF(PATHS[name], false, true).scene;
export const preloadModels = () => Object.values(PATHS).forEach((path) => useGLTF.preload(path, false, true));
