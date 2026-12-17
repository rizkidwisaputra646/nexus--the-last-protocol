import type { VDir, VFile } from '@/virtual-os/filesystem/vfs';
import { base64Encode } from '@/lib/utilities/encoding';
import { hash } from '@/game/art/hashShared';

/** Flags for Chapter 2. The main one is assembled by the player from several sources. */
export const SESSION_ID = 'SID-7731';
export const FLAG_CHAPTER2 = 'NCS{trace_sid7731}';
export const FLAG_OPTIONAL_RECORD = 'NCS{ghost_employee_0042}';
export const FLAG_OPTIONAL_META = 'NCS{metadata_never_lies}';

const T = '2026-03-14 02:45';
const file = (content: string, extra: Partial<VFile> = {}): VFile => ({ type: 'file', content, mtime: T, ...extra });

function systemLog(): string {
  const L: string[] = [
    '02:15:02 INFO  [CRON]   nightly integrity check passed',
    '02:22:40 INFO  [AUTH]   user=adrian session=SID-7702 opened via badge (office)',
    '02:24:18 INFO  [AUTH]   user=mayas session=SID-7718 opened read-only (office)',
    '02:29:51 INFO  [FS]     session=SID-7702 read /lab/challenge.txt',
    '02:31:07 INFO  [FS]     session=SID-7718 read /archive/manifest.idx',
    '02:33:12 INFO  [CRON]   job=tmp_cleaner session=SID-7704 invoked delete target=/tmp/* count=12',
    '02:35:44 WARN  [NET]    switch core-1 latency above threshold',
    '02:36:30 INFO  [FS]     session=SID-7702 closed',
    '02:38:55 WARN  [AUTH]   console login user=NEXUS_ADMIN tty=console0 (no badge, no operator ack)',
    `02:38:56 INFO  [AUTH]   session=${SESSION_ID} opened user=NEXUS_ADMIN priv=root`,
    '02:39:40 INFO  [AUTH]   session=SID-7718 closed',
    '02:40:57 WARN  [NET]    link flap core-1',
    '02:41:03 ERROR [NET]    core-1 unreachable',
    `02:41:07 WARN  [BACKUP] actor=svc_backup session=${SESSION_ID} invoked bulk_delete target=/archive/* count=312`,
    '02:41:09 INFO  [SEC]    security-daemon: automated response engaged (no operator ack)',
    '02:42:30 INFO  [DOOR]   sealing sectors 2,3,4',
    '02:43:11 INFO  [FS]     session=SID-7704 closed',
    '02:44:52 WARN  [BACKUP] backup index purged by actor=svc_backup',
    '02:45:00 INFO  [SEC]    lockdown level 3',
  ];
  return L.join('\n') + '\n';
}

/** Minimal PNG-like file: real signature, then chunks that `strings` can recover. */
function imagePng(): string {
  const hidden = base64Encode(
    `Token Tahap 2: NCS{trace_<session>}\nGanti <session> dengan ID sesi huruf kecil (tanpa tanda hubung) yang melakukan penghapusan massal.\nCek system.log.`,
  );
  const bin = (n: number, seed: number) =>
    Array.from({ length: n }, (_, i) => String.fromCharCode(Math.floor(hash(i, seed) * 8) + 1)).join('');
  return `\u0089PNG\r\n\u001a\n\u0000\u0000\u0000\rIHDR${bin(12, 1)}\u0000tEXtComment\u0000${hidden}\u0000${bin(6, 2)}\u0000IEND\u00ae`;
}

function zipArchive(): string {
  const entries = [
    { name: 'record_01.txt', content: 'DELETED payroll_2025_Q4.xlsx  size=88KB  by=svc_backup\n' },
    { name: 'record_02.txt', content: 'DELETED vendor_contracts.zip  size=1.2MB  by=svc_backup\n' },
    { name: 'record_03.txt', content: 'DELETED hr_reviews_2025.docx  size=240KB  by=svc_backup\n' },
    {
      name: 'session_dump.txt',
      content: `session=${SESSION_ID}\nactor=svc_backup (service account, no interactive login)\nopened_by=NEXUS_ADMIN\nnote=service token borrowed, not stolen: it was reissued at 02:38:56\n`,
    },
    {
      name: '.employee_0042.rec',
      content: `EMPLOYEE RECORD 0042 -- no matching HR entry\nCreated: 2023-03-14 by NEXUS_ADMIN\nTitle: (blank)   Badge: (blank)   Access: root\nFLAG: ${FLAG_OPTIONAL_RECORD}\n`,
    },
  ];
  return 'PK\u0003\u0004' + JSON.stringify({ entries });
}

function backupBin(): string {
  const noise = (n: number, seed: number) =>
    Array.from({ length: n }, (_, i) => {
      const v = Math.floor(hash(i, seed) * 20);
      return String.fromCharCode(v < 9 ? v : v + 5); // only non-printable codes: no accidental strings
    }).join('');
  const parts = ['BACKUP-INDEX v2.1', 'volume=ARCHIVE-03', 'owner=NEXUS_ADMIN', 'last_sync=02:44:52', 'status=PURGED', 'note=keys rotated by owner'];
  return parts.map((p, i) => noise(24, i + 10) + '\u0000' + p + '\u0000').join('') + noise(24, 99);
}

export function archiveDir(): VDir {
  return {
    type: 'dir',
    mtime: T,
    restrictedTo: ['archivist'],
    children: {
      'README_ARCHIVE.txt': file(
        `RUANG ARSIP & CADANGAN -- WORKSTATION 03
Bukti yang tersisa di volume ini:
  system.log          log autentikasi & filesystem (02:15 - 02:45)
  image.png           tangkapan layar di area pembersihan
  deleted_files.zip   catatan file yang dihapus
  backup.bin          indeks cadangan mentah
Siapa yang menghapus 312 file? File, log, dan metadata menyimpan petunjuknya.
`,
        { readOnly: true },
      ),
      'system.log': file(systemLog(), { readOnly: true, meta: { Source: 'syslog-archive', Rotated: '2026-03-14' } }),
      'image.png': file(imagePng(), {
        readOnly: true,
        meta: { Software: 'NexaShot 2.1', Created: '2026-03-14 02:41:07', Author: 'svc_backup' },
      }),
      'deleted_files.zip': file(zipArchive(), { readOnly: true, meta: { Created: '2026-03-14 02:44:50' } }),
      'backup.bin': file(backupBin(), {
        readOnly: true,
        meta: { Volume: 'ARCHIVE-03', Serial: base64Encode(`owner tag: ${FLAG_OPTIONAL_META}`) },
      }),
    },
  };
}
