'use client';
import { useSyncExternalStore } from 'react';
import { vfs } from '@/virtual-os/filesystem/instance';

/** Re-render whenever the shared virtual filesystem changes. */
export function useVfsVersion(): number {
  return useSyncExternalStore(vfs.subscribe, vfs.getVersion, vfs.getVersion);
}
