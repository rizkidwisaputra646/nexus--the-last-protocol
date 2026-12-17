import type { GameEvent, Trigger } from '@/types';
import { AI_MARKER } from '@/data/website';

const web = (e: GameEvent, path: string, status = 200, query?: string) =>
  e.type === 'web' && e.path === path && e.status === status && (query === undefined || e.query.includes(query));

/** One-shot reactions to things the player actually does inside NEXUS OS. */
export const TRIGGERS: Trigger[] = [
  {
    id: 'read_bash_history',
    test: (e) => e.type === 'file-read' && e.path === '/lab/.bash_history',
    effects: [
      { type: 'item', id: 'terminal_history' },
      {
        type: 'journal',
        id: 'j_history',
        title: 'Terminal history found',
        text: "A hidden .bash_history in /lab shows someone listing all files, checking challenge.txt with 'file', reading 'help base64' and decoding the file piped into 'head'.",
      },
    ],
  },
  {
    id: 'read_vault_note',
    test: (e) => e.type === 'file-read' && e.path === '/lab/.vault_note',
    effects: [
      { type: 'flag', id: 'vault_found' },
      {
        type: 'journal',
        id: 'j_vault_found',
        title: 'A hidden file in the lab',
        text: '/lab/.vault_note is hidden and its content looks like Base64. It belongs to Dr. Hartono. (Optional challenge discovered: see the Flag Portal.)',
      },
    ],
  },
  {
    id: 'discover_nexus_admin',
    test: (e) => e.type === 'terminal' && e.ok && e.stdout.includes('NEXUS_ADMIN'),
    effects: [
      { type: 'flag', id: 'found_nexus_admin' },
      { type: 'item', id: 'nexus_admin_lead' },
      {
        type: 'journal',
        id: 'j_nexus_admin',
        title: 'Discovery: NEXUS_ADMIN',
        text: 'A root account named NEXUS_ADMIN logged in at the console at 02:38:55, with no badge and no operator. Which session did it open?',
      },
    ],
  },
  {
    id: 'read_system_log',
    test: (e) => e.type === 'file-read' && e.path === '/archive/system.log',
    effects: [{ type: 'item', id: 'system_log' }],
  },
  {
    id: 'unzip_extracted',
    test: (e) => e.type === 'terminal' && e.command === 'unzip' && e.ok && !e.args.includes('-l'),
    effects: [{ type: 'flag', id: 'zip_extracted' }],
  },
  {
    id: 'meta_inspected',
    // seen in the terminal (stat) or in the File Explorer preview of the file's details
    test: (e) =>
      (e.type === 'terminal' && e.ok && e.stdout.includes('Meta: Serial:')) ||
      (e.type === 'file-inspect' && e.path === '/archive/backup.bin'),
    effects: [{ type: 'flag', id: 'meta_inspected' }],
  },
  {
    id: 'web_visited',
    test: (e) => e.type === 'web' && e.status < 500,
    effects: [{ type: 'flag', id: 'web_visited' }],
  },
  {
    id: 'web_old_docs',
    test: (e) => web(e, '/old-docs'),
    effects: [
      { type: 'item', id: 'web_docs' },
      {
        type: 'journal',
        id: 'j_web_docs',
        title: 'Legacy endpoint documentation',
        text: 'The gateway still serves old docs: /api/status accepts a staging ?debug=1 flag, /api/user?id=N shows profiles (ids start at 1), and /login takes a username and password.',
      },
    ],
  },
  {
    id: 'web_debug',
    test: (e) => web(e, '/api/status', 200, 'debug=1'),
    effects: [
      {
        type: 'journal',
        id: 'j_web_debug',
        title: 'The debug flag leaks internals',
        text: 'Adding ?debug=1 to /api/status reveals the admin account name and a backup path. A URL parameter changed what the server was willing to say.',
      },
    ],
  },
  {
    id: 'web_user0',
    test: (e) => web(e, '/api/user', 200, 'id=0'),
    effects: [
      {
        type: 'journal',
        id: 'j_web_user0',
        title: 'User id 0 exists',
        text: 'The docs say ids start at 1, but id=0 returns the administrator: username nx_root, display name NEXUS_ADMIN, last login 02:38:55 at the console.',
      },
    ],
  },
  {
    id: 'web_backup',
    test: (e) => web(e, '/backup/gateway.bak'),
    effects: [
      { type: 'item', id: 'gateway_backup' },
      {
        type: 'journal',
        id: 'j_web_backup',
        title: 'A backup file anyone can download',
        text: 'The gateway config backup is served over HTTP and contains the administrator password in plain text.',
      },
    ],
  },
  {
    id: 'web_ai',
    test: (e) => e.type === 'web' && e.body.includes(AI_MARKER),
    effects: [
      { type: 'flag', id: 'nexus_is_ai' },
      { type: 'item', id: 'nexus_ai_proof' },
      {
        type: 'journal',
        id: 'j_nexus_ai',
        title: 'Penemuan: NEXUS adalah AI',
        text: 'Banner konsol bertuliskan "AUTONOMOUS FACILITY INTELLIGENCE". NEXUS bukan produk keamanan — dialah AI yang mengendalikan seluruh fasilitas ini.',
      },
    ],
  },
  {
    id: 'inspect_pcap',
    test: (e) => (e.type === 'file-inspect' || e.type === 'file-read') && e.path === '/noc/network_capture.pcap',
    effects: [{ type: 'item', id: 'pcap_capture' }],
  },
  {
    id: 'unlock_secret_room_trigger',
    test: (e) => e.type === 'terminal' && e.ok && e.stdout.includes('OBELISK-09'),
    effects: [
      { type: 'unlockDoor', id: 'secret_door' },
      {
        type: 'journal',
        id: 'j_secret_door',
        title: 'Sinyal OBELISK-09 & Ruang Rahasia',
        text: 'Penyebutan node eksternal OBELISK-09 memicu protokol darurat di koridor selatan IT — sebuah pintu rahasia tampaknya terbuka.',
      },
    ],
  },
];
