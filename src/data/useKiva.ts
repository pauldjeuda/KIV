import { useSyncExternalStore } from 'react';
import { getState, subscribe } from './store';

export const useKiva = () => useSyncExternalStore(subscribe, getState);
