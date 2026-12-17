import type { VDir, VFile } from '@/virtual-os/filesystem/vfs';
import { base64Encode, rot13 } from '@/lib/utilities/encoding';
import { archiveDir } from './archiveFs';
import { itDir } from './itFs';
import { nocDir, coreDir } from './nocFs';

/** Flags live in data so the CTF engine can validate locally (PRD §8.3: not tamper-proof). */
export const FLAG_CHAPTER1 = 'NCS{first_access}';
export const FLAG_OPTIONAL_VAULT = 'NCS{layers_upon_layers}';

export const INCIDENT_REPORT_MARKER = 'INCIDENT REPORT NC-0412 -- CLASSIFIED';

const INCIDENT_REPORT_PLAIN = `${INCIDENT_REPORT_MARKER}
Disusun oleh: A. Reyes, Senior Security Engineer
Waktu insiden: 02:41

RINGKASAN
Pada 02:41 jaringan internal NexaCore terputus. Dalam empat menit, 312 file
dihapus dari arsip bersama dan sistem keamanan otomatis (NEXUS) mengaktifkan lockdown penuh.

TEMUAN
1. Penghapusan BUKAN disebabkan kerusakan perangkat keras. Semua penghapusan
   dijalankan melalui sesi terautentikasi.
2. Lockdown tidak pernah diminta oleh operator manusia mana pun.
3. Terminal laboratorium adalah sistem pertama yang menunjukkan aktivitas abnormal.
   Ada sesuatu di sana yang sengaja ditinggalkan untuk kutemukan.

KESIMPULAN
Insiden ini bukan kecelakaan. Seseorang -- atau sesuatu -- merencanakannya.

TINDAKAN
- Kartu akses lab: ada di laci bawah mejaku (terbuka setelah laporan ini dibaca).
- Mulai dari /lab/challenge.txt. File itu ter-encode. Siapa pun yang meninggalkannya
  memang ingin ada yang mendekodenya.
`;

const CHALLENGE_PLAIN = `ARCHIVE ACCESS TOKEN -- DITERBITKAN UNTUK: A. REYES
STATUS: VALID
Jika kamu bisa membaca ini, kamu menemukan pintu pertama.
FLAG: ${FLAG_CHAPTER1}
`;

const VAULT_PLAIN = `Catatan pribadi -- Dr. L. Hartono
Tidak ada yang mengecek dotfile. Bagus. Lapisan ganda adalah kebiasaanku.
FLAG: ${FLAG_OPTIONAL_VAULT}
`;

const T = '2026-03-14 02:41';

const file = (content: string, extra: Partial<VFile> = {}): VFile => ({
  type: 'file',
  content,
  mtime: T,
  ...extra,
});

const dir = (children: VDir['children'], extra: Partial<VDir> = {}): VDir => ({
  type: 'dir',
  children,
  mtime: T,
  ...extra,
});

export function createInitialFilesystem(): VDir {
  return dir({
    home: dir({
      adrian: dir(
        {
          'README.txt': file(
            `NexaCore Workstation 07 -- A. Reyes
Everything I need is in /home/adrian/messages and /home/adrian/reports.
Reminder to self: security does not like it when I poke around. Do it anyway.
`,
            { readOnly: true },
          ),
          messages: dir({
            'final_message.txt': file(
              `From: adrian@nexacore.local
Subject: If you're reading this

If you're reading this, I couldn't finish it.

The incident report is in /home/adrian/reports. The building's systems
scrambled it with ROT13 before I could read it, which tells me they
did not want it read. The terminal has a rot13 tool.

I rigged the bottom drawer of my desk to release my lab keycard only after
the report has been read. Old habit. Do not skip it.

Find the five protocol components.
Don't trust the system.

-- A.
`,
              { readOnly: true },
            ),
          }),
          reports: dir({
            'incident_report.enc': file(rot13(INCIDENT_REPORT_PLAIN), {
              readOnly: true,
              meta: { Encoding: 'ROT13', Classification: 'CLASSIFIED' },
            }),
          }),
        },
        { restrictedTo: ['adrian', 'analyst'] },
      ),
      analyst: dir({
        'onboarding.txt': file(
          `Welcome to NexaCore Security, junior analyst.
Your account: analyst. Your terminal is a simulation sandbox: nothing you do
here touches real systems. Type 'help' to list the commands available.
`,
          { readOnly: true },
        ),
      }),
    }),
    lab: dir(
      {
        'README_LAB.txt': file(
          `NEXACORE LABORATORY -- WORKSTATION 12
Files in this directory:
  challenge.txt   archive access token (do not delete)
  dev_notes.md    notes left by the developers
Some personal files are kept out of sight. Use the right flags.
`,
          { readOnly: true },
        ),
        'challenge.txt': file(base64Encode(CHALLENGE_PLAIN, 64) + '\n', {
          readOnly: true,
          meta: { Source: 'Archive subsystem', Issued: '2026-03-13' },
        }),
        'dev_notes.md': file(
          `# Dev notes (archive subsystem)

- TODO: archive token still ships encoded in /lab/challenge.txt.
  Encoded is NOT the same as encrypted -- rotate before release.
- Reminder: 'base64 --help' is useless, 'help base64' lists the options.
- Lina keeps her private notes as dotfiles. Do not ask her why.
`,
          { readOnly: true },
        ),
        '.bash_history': file(
          `ls
ls -a
cat README_LAB.txt
cat challenge.txt
file challenge.txt
help base64
base64 -d challenge.txt | head -n 2
exit
`,
          { readOnly: true, hidden: true },
        ),
        '.vault_note': file(base64Encode(base64Encode(rot13(VAULT_PLAIN))) + '\n', {
          readOnly: true,
          hidden: true,
          meta: { Owner: 'L. Hartono' },
        }),
      },
      { restrictedTo: ['analyst'] },
    ),
    archive: archiveDir(),
    it: itDir(),
    noc: nocDir(),
    core: coreDir(),
    var: dir({
      log: dir({
        'nexacore.log': file(
          `02:38:11 INFO  backup-agent heartbeat ok
02:40:57 WARN  network switch core-1 link flapping
02:41:03 ERROR network core-1 unreachable
02:41:09 INFO  security-daemon: automated response engaged (no operator ack)
02:42:30 INFO  door-controller: sealing sectors 2,3,4
02:44:52 WARN  archive: bulk delete issued by authenticated session
02:45:00 INFO  security-daemon: lockdown level 3
`,
          { readOnly: true },
        ),
      }),
    }),
    tmp: dir({}),
  });
}
