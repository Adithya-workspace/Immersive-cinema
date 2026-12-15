import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};

/** Window width / height, kept current across rotation and address-bar changes. */
export const useAspect = () => useSyncExternalStore(subscribe, () => window.innerWidth / window.innerHeight);
