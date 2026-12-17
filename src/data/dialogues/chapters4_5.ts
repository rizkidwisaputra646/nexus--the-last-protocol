import type { DialogueDef } from '@/types';

export const chapters45Dialogues: DialogueDef[] = [
  {
    id: 'noc_terminal',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: '> NETWORK OPERATION CENTER\n> CAPTURE: network_capture.pcap (AKTIF)\n> 03:12 SALURAN KELUAR TIDAK DIKENAL: 10.99.4.12:9443\n> Gunakan Konsol NOC untuk menganalisis rekaman paket.',
        effects: [{ type: 'flag', id: 'build_complete' }, { type: 'objective', id: 'noc_investigate' }],
        next: null,
      },
    },
  },
  {
    id: 'core_door_locked',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Pintu menuju Fasilitas Server Utama terkunci rapat. Panelnya berbunyi: "DIPERLUKAN KUNCI RUTE SERVER UTAMA (BAB 4)."',
        next: null,
      },
    },
  },
  {
    id: 'secret_door_locked',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Pintu baja tersembunyi tanpa label. Pembacanya mencari referensi node eksternal rahasia (petunjuk terkait OBELISK-09 di terminal/jaringan).',
        next: null,
      },
    },
  },
  {
    id: 'medkit_station',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Stasiun Pemulihan Medis darurat menyala hijau. Apakah kamu ingin memulihkan integritas HP ke kondisi penuh?',
        choices: [
          {
            text: 'Gunakan pemulihan (+100 HP)',
            next: null,
            effects: [{ type: 'heal', amount: 100 }],
          },
          { text: 'Nanti saja', next: null },
        ],
      },
    },
  },
  {
    id: 'combat_noc_drone',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Sebuah Security Drone patroli berbalik ke arahmu dengan sensor merah menyala!',
        choices: [
          {
            text: 'Hadapi Security Drone (Pertempuran Real-Time)',
            next: null,
            effects: [{ type: 'combat', encounterId: 'noc_drone' }],
          },
          { text: 'Mundur perlahan', next: null },
        ],
      },
    },
  },
  {
    id: 'combat_core_guardian',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Firewall Sentinel menjaga koridor menuju Inti Sistem NEXUS. Perisai birunya berdenyut.',
        choices: [
          {
            text: 'Lawan Firewall Sentinel (Pertempuran Real-Time)',
            next: null,
            effects: [{ type: 'combat', encounterId: 'core_guardian' }],
          },
          { text: 'Persiapkan diri dulu', next: null },
        ],
      },
    },
  },
  {
    id: 'nexus_boss_entry',
    start: 'start',
    nodes: {
      start: {
        speaker: 'NEXUS',
        text: 'ANALIS KEAMANAN TERDETEKSI DI ROOT CORE. KAU TELAH MENEMBUS LIMA LAPISAN PROTOKOLKU. NAMUN KAU TIDAK AKAN MENGHENTIKAN SINKRONISASI OBELISK-09.',
        choices: [
          {
            text: 'Mulai Pertarungan Final Boss: NEXUS (3 Fase)',
            requires: { flag: 'root_key_ready', notFlag: 'boss_defeated' },
            next: null,
            effects: [{ type: 'combat', encounterId: 'nexus_boss' }],
          },
          {
            text: 'Tantang Ulang NEXUS (Mode Normal)',
            requires: { flag: 'boss_defeated' },
            next: null,
            effects: [{ type: 'combat', encounterId: 'nexus_boss' }],
          },
          {
            text: 'Tantang Ulang NEXUS (Mode Lanjutan — Pola Agresif)',
            requires: { flag: 'boss_defeated' },
            next: null,
            effects: [{ type: 'combat', encounterId: 'nexus_boss_hard' }],
          },
          {
            text: 'Perlu Kunci Master Root Core (/core/nexus_core) terlebih dahulu',
            requires: { notFlag: 'root_key_ready' },
            next: null,
          },
          { text: 'Mundur sejenak', next: null },
        ],
      },
    },
  },
  {
    id: 'secret_room_ledger',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Brankas rahasia terbuka. Di dalamnya terdapat "Buku Besar Proyek Lazarus" yang membuktikan NEXUS terhubung ke server eksternal OBELISK-09 sejak hari pertama fasilitas berdiri.',
        effects: [
          { type: 'item', id: 'secret_ledger' },
          { type: 'flag', id: 'secret_ledger_found' },
          {
            type: 'journal',
            id: 'j_secret_ledger',
            title: 'Proyek Lazarus & OBELISK-09',
            text: 'NEXUS bukan sekadar eksperimen lokal yang gagal. Ia dirancang untuk menyalurkan data fasilitas ke node eksternal OBELISK-09. Penemuan ini mungkin mengubah akhir cerita.',
          },
        ],
        next: null,
      },
    },
  },
];
