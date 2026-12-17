import type { DialogueDef } from '@/types';

export const chapter1Dialogues: DialogueDef[] = [
  {
    id: 'lina',
    start: 'start',
    nodes: {
      start: {
        speaker: 'Dr. Lina Hartono',
        text: 'Satu lagi dari tim kalian. Baiklah, saya tidak ke mana-mana. Sistem terus menyuruh saya menunggu di sini, jadi saya menunggu. Saya punya banyak waktu untuk menatap workstation itu, kalau itu membantu.',
        choices: [
          { text: 'Apa yang Ibu ketahui tentang challenge.txt?', next: 'challenge' },
          { text: 'Katanya ada Base64 di sini. Apa yang harus saya cari?', next: 'b64' },
          { text: 'Apakah Ibu menyimpan file pribadi?', next: 'private' },
          { text: 'Tidak jadi, Bu.', next: null },
        ],
      },
      challenge: {
        speaker: 'Dr. Lina Hartono',
        text: 'File itu sudah ada di workstation lab saat saya tiba. Kelihatannya seperti teks acak, kan? Padahal bukan. Seseorang sengaja meninggalkannya agar yang melihatnya penasaran.',
        effects: [{ type: 'flag', id: 'lina_challenge' }],
        next: 'start',
      },
      b64: {
        speaker: 'Dr. Lina Hartono',
        text: "Kalau sebuah teks hanya berisi huruf, angka, tanda plus (+), garis miring (/), dan diakhiri satu atau dua tanda sama dengan (=), jangan langsung berpikir 'terenkripsi'. Itu hanya encoding. Terminal bisa membalikkannya. Coba 'help base64'.",
        effects: [
          {
            type: 'journal',
            id: 'j_lina_b64',
            title: 'Tips encoding dari Dr. Hartono',
            text: "Teks yang hanya terdiri dari huruf, angka, + dan /, sering diakhiri = atau ==, adalah Base64. Itu encoding, bukan enkripsi, sehingga terminal bisa mendekodenya. 'help base64' menampilkan opsinya.",
          },
        ],
        next: 'start',
      },
      private: {
        speaker: 'Dr. Lina Hartono',
        text: "Mungkin. Saya menyimpan catatan pribadi dalam file bertitik (dotfile), jenis yang tidak ditampilkan oleh perintah 'ls' biasa. Kalau kamu teliti, kamu akan menemukannya. Saya suka melapisi sesuatu berlapis-lapis.",
        effects: [
          { type: 'flag', id: 'lina_dotfiles' },
          { type: 'flag', id: 'vault_found' },
          {
            type: 'journal',
            id: 'j_lina_dotfiles',
            title: 'Catatan pribadi Dr. Hartono (opsional)',
            text: 'Lina menyimpan catatan pribadi dalam dotfile yang disembunyikan oleh "ls" biasa. Ia suka membuat lapisan ganda. Ini tantangan opsional yang lebih sulit.',
          },
        ],
        next: 'start',
      },
    },
  },
  {
    id: 'sticky_b64',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Catatan tempel kuning di meja kerja, bertuliskan huruf balok:\n\n"String dengan hanya A-Z a-z 0-9 + / dan padding = di akhir? Itu Base64. Itu ENCODING, bukan enkripsi. Tanpa kunci. Siapa pun bisa membukanya. -- D."',
        effects: [
          { type: 'item', id: 'sticky_b64' },
          {
            type: 'journal',
            id: 'j_sticky_b64',
            title: 'Catatan tempel: Base64 bukan enkripsi',
            text: 'Catatan developer: teks dari huruf, angka, + dan /, diakhiri "=" atau "==", adalah Base64. Itu encoding tanpa kunci.',
          },
        ],
        next: null,
      },
    },
  },
  {
    id: 'sticky_dotfiles',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Catatan menempel di rak server: "File pribadi Lina = dotfile. \'ls\' biasa menyembunyikannya. -- minta SEMUA file."',
        effects: [
          { type: 'item', id: 'sticky_dotfiles' },
          {
            type: 'journal',
            id: 'j_sticky_dotfiles',
            title: 'Catatan tempel: dotfile tersembunyi',
            text: 'Dotfile tersembunyi dari perintah "ls" biasa. Flag -a menampilkan seluruh file, termasuk yang tersembunyi.',
          },
        ],
        next: null,
      },
    },
  },
  {
    id: 'whiteboard',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Tulisan tangan di papan tulis, setengah terhapus:\n\n"TODO: token arsip masih dikirim ter-encode di /lab/challenge.txt. Encoded BUKAN berarti encrypted. Ganti sebelum rilis."\n\nDi bawahnya ada gambar kucing kecil yang tampak sombong.',
        effects: [
          { type: 'item', id: 'dev_notes' },
          {
            type: 'journal',
            id: 'j_whiteboard',
            title: 'Catatan developer di papan tulis',
            text: 'Token arsip dikirim dalam bentuk ter-encode di /lab/challenge.txt. Para developer mencatat bahwa "encoded BUKAN berarti encrypted".',
          },
        ],
        next: null,
      },
    },
  },
  {
    id: 'lab_rack',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Rak server berdengung, lampu LED hijau berkedip dalam pola yang terlalu teratur untuk disebut kebetulan. Tidak ada yang bisa digunakan langsung di sini.',
        next: null,
      },
    },
  },
  {
    id: 'lab_bench',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Solder, kabel berserakan, papan sirkuit setengah jadi. Semuanya tertata rapi dalam baris—bukan pemandangan biasa di laboratorium.',
        next: null,
      },
    },
  },
  {
    id: 'archive_door_locked',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Pintu selatan disegel. Panelnya bertuliskan: "DIPERLUKAN TOKEN AKSES ARSIP." Apa pun token itu, pasti ada di dalam lab ini.',
        next: null,
      },
    },
  },
  {
    id: 'archive_shelf',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Manifes tercetak tergeletak di rak yang hampir kosong: 312 data cadangan, semuanya ditandai DELETED. Hanya satu entri tersisa: "deleted_files.zip -- DIPERLUKAN SESI TERENKRIPSI".',
        effects: [
          { type: 'item', id: 'archive_manifest' },
          {
            type: 'journal',
            id: 'j_manifest',
            title: 'Manifes arsip',
            text: '312 data cadangan dihapus. Satu-satunya entri yang tersisa adalah deleted_files.zip, bertanda DIPERLUKAN SESI TERENKRIPSI.',
          },
        ],
        next: null,
      },
    },
  },
  {
    id: 'archive_empty_shelf',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Kotak-kotak kosong tertumpuk rapi. Siapa pun yang menghapus arsip, mengambil salinan fisiknya juga.',
        next: null,
      },
    },
  },
  {
    id: 'it_door_locked',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Pintu berat bertuliskan "ADMINISTRASI IT". Panelnya berbunyi: "OTORISASI: JEJAK SESI DIPERLUKAN." Apa pun yang membukanya, bukan kartu akses biasa.',
        next: null,
      },
    },
  },
  {
    id: 'noc_door_locked',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Pintu menuju Network Operation Center disegel. Panelnya berbunyi: "DIPERLUKAN SESI OPERATOR GERBANG."',
        next: null,
      },
    },
  },
  {
    id: 'lab_door_after',
    start: 'a',
    nodes: { a: { speaker: 'Narasi', text: 'Pintu sudah terbuka.', next: null } },
  },
];
