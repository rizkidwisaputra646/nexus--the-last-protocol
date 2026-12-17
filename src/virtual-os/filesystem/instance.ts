import { createInitialFilesystem } from '@/data/filesystem';
import { VirtualFileSystem } from './vfs';

/** The one filesystem shared by Terminal, File Explorer, Text Editor and every future app. */
export const vfs = new VirtualFileSystem(createInitialFilesystem());

export function resetVfs() {
  vfs.load(createInitialFilesystem());
}
