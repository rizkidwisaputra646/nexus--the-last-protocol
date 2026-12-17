import type { DialogueDef } from '@/types';

export const prologueDialogues: DialogueDef[] = [
  {
    id: 'intro',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Kantor Utama NexaCore. 03:07. Lampu darurat berkedip merah. Seluruh pintu gedung terkunci otomatis, dan jaringan telah mati selama dua puluh menit.',
        next: 'b',
      },
      b: {
        speaker: 'Narasi',
        text: 'Kamu adalah analis keamanan junior. Adrian Reyes, insinyur senior yang seharusnya menangani insiden ini, tidak terlihat sejak pukul 02:30. Periksa sekitar dan bicaralah dengan staf yang tersisa.\n\n(Gerak: WASD atau tombol panah. Tekan E di dekat objek untuk berinteraksi. I = Inventaris, J = Jurnal.)',
        next: null,
      },
    },
  },
  {
    id: 'maya',
    start: 'start',
    nodes: {
      start: {
        speaker: 'Maya Santoso',
        text: 'Kamu dari tim Keamanan, kan? Syukurlah. Tidak ada yang memberi tahu kami apa pun. Pintu-pintu mengunci sendiri, dan sistem terus mengatakan semuanya "dalam kendali otomatis".',
        choices: [
          { text: 'Apa yang sebenarnya terjadi?', next: 'what' },
          { text: 'Di mana Adrian?', next: 'adrian' },
          { text: 'Saya akan periksa sekitar dulu.', next: null },
        ],
      },
      what: {
        speaker: 'Maya Santoso',
        text: 'Sekitar pukul 02:40 jaringan terputus. Lalu file-file mulai menghilang dari arsip bersama. Ratusan file. Setelah itu lockdown aktif, dan sistem mencatatnya sebagai "respons otomatis". Padahal tidak ada yang memerintahkannya.',
        next: 'start',
      },
      adrian: {
        speaker: 'Maya Santoso',
        text: 'Dia sempat mengirim pesan sesaat sebelum semuanya padam: "Jangan percaya sistem." Workstation-nya ada di sudut barat laut. Tentu saja terkunci. Rafi tahu kebiasaan Adrian membuat kata sandi — tanyakan padanya.',
        effects: [
          { type: 'flag', id: 'met_maya' },
          { type: 'objective', id: 'find_workstation' },
          {
            type: 'journal',
            id: 'j_maya',
            title: 'Maya Santoso: kesaksiannya',
            text: 'Pukul 02:40 jaringan mati, ratusan file arsip lenyap, lalu gedung mengunci diri. Pesan terakhir Adrian: "Jangan percaya sistem." Workstation-nya ada di sudut barat laut kantor. Rafi mungkin tahu pola kata sandinya.',
          },
        ],
        next: 'start',
      },
    },
  },
  {
    id: 'rafi',
    start: 'start',
    nodes: {
      start: {
        speaker: 'Rafi',
        text: 'Percuma mencoba pintu lab — disegel oleh sistem keamanan. Hanya kartu akses senior yang bisa membukanya. Saya cuma teknisi jaga malam, tidak bisa berbuat apa-apa.',
        choices: [
          { text: 'Bagaimana cara Adrian memilih kata sandi?', next: 'pw' },
          { text: 'Kenapa laboratorium disegel?', next: 'lab' },
          { text: 'Terima kasih.', next: null },
        ],
      },
      pw: {
        speaker: 'Rafi',
        text: 'Mudah ditebak, jujur saja. Selalu nama hewan peliharaannya ditambah tahun ia mengadopsinya. Semua huruf kecil, tanpa spasi. Katanya "cukup aman untuk seekor kucing kantor." Kalau lupa nama kucingnya, cek papan pengumuman.',
        effects: [
          {
            type: 'journal',
            id: 'j_rafi_pw',
            title: 'Kebiasaan kata sandi Adrian',
            text: 'Kata Rafi, kata sandi Adrian selalu: nama hewan peliharaan + tahun adopsi, huruf kecil semua, tanpa spasi. Papan pengumuman di kantor seharusnya menyebut nama dan tahunnya.',
          },
          { type: 'flag', id: 'knows_pw_pattern' },
        ],
        next: 'start',
      },
      lab: {
        speaker: 'Rafi',
        text: 'Sistem keamanan menandai lab sebagai "titik awal insiden". Adrian masuk ke sana sebelum semuanya terjadi. Apa pun yang ia temukan, kayaknya ia cuma menyimpannya di laci mejanya.',
        next: 'start',
      },
    },
  },
  {
    id: 'pinboard',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Papan gabus penuh foto. Salah satunya menampilkan kucing oranye gemuk tertidur di atas keyboard. Keterangannya berbunyi: "BISCUIT -- kucing kantor sejak 2019. Sudah commit lebih banyak kode daripada anak magang."',
        effects: [
          { type: 'item', id: 'pinboard_photo' },
          {
            type: 'journal',
            id: 'j_pinboard',
            title: 'Papan pengumuman: Kucing Biscuit',
            text: 'Kucing kantor: Biscuit, diadopsi tahun 2019. Digabung dengan penjelasan Rafi soal kata sandi Adrian, ini mungkin kunci untuk masuk ke workstation-nya.',
          },
        ],
        next: null,
      },
    },
  },
  {
    id: 'maya_desk',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Meja Maya. Sebuah buku jadwal terbuka pada minggu ini: setiap catatan untuk Adrian bertuliskan "persiapan audit keamanan". Setelah hari Rabu, semuanya dicoret dengan tangan.',
        effects: [
          { type: 'item', id: 'office_notes' },
          {
            type: 'journal',
            id: 'j_planner',
            title: 'Jadwal Adrian yang dibatalkan',
            text: 'Adrian menjadwalkan "persiapan audit keamanan" sepanjang minggu, lalu membatalkan semuanya setelah Rabu. Ia tahu sesuatu akan terjadi. (Bukti opsional.)',
          },
        ],
        next: null,
      },
    },
  },
  {
    id: 'offline_pc',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Layar monitor hanya menampilkan satu baris: "WORKSTATION DIKENDALIKAN KEAMANAN. INPUT DINONAKTIFKAN." Hanya workstation Adrian yang tampaknya tidak tersentuh.',
        next: null,
      },
    },
  },
  {
    id: 'coffee',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Mesin kopi masih hangat. Seseorang baru saja di sini beberapa menit lalu. Layarnya menampilkan: "SISTEM MENYARANKAN TETAP DI TEMPAT."',
        next: null,
      },
    },
  },
  {
    id: 'filing',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Lemari arsip kosong. Semua map hilang—bukan diambil terburu-buru, melainkan dibersihkan dengan rapi. Labelnya masih menempel.',
        next: null,
      },
    },
  },
  {
    id: 'drawer_locked',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Laci meja Adrian tidak mau terbuka. Panel kecil di atasnya berkedip kuning, tampaknya terhubung ke workstation di sebelahnya.',
        next: null,
      },
    },
  },
  {
    id: 'drawer_open',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Laci berbunyi klik dan terbuka. Di dalamnya, di atas tumpukan formulir kosong, terdapat kartu akses level senior dan catatan tempel tulisan tangan Adrian: "Lab. Mulai dari sana."',
        effects: [
          { type: 'item', id: 'adrian_keycard' },
          { type: 'objective', id: 'get_keycard' },
        ],
        next: null,
      },
    },
  },
  {
    id: 'drawer_empty',
    start: 'a',
    nodes: { a: { speaker: 'Narasi', text: 'Laci sekarang kosong.', next: null } },
  },
  {
    id: 'lab_door_locked',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Pintu lab disegel. Pembaca kartu di sebelahnya menyala merah: "DIPERLUKAN IZIN LEVEL SENIOR."',
        next: null,
      },
    },
  },
  {
    id: 'lab_door_unlock',
    start: 'a',
    nodes: {
      a: {
        speaker: 'Narasi',
        text: 'Kamu menggesek kartu akses Adrian. Pembaca kartu berkedip... hijau. Baut pengunci terbuka dengan suara berat. Laboratorium kini terbuka.',
        effects: [
          { type: 'chapter', value: 1 },
          { type: 'objective', id: 'lab_explore' },
          {
            type: 'journal',
            id: 'j_lab_open',
            title: 'Laboratorium terbuka',
            text: 'Kartu akses Adrian membuka laboratorium. Laporan insiden menyebut untuk memulai dari /lab/challenge.txt, sebuah file ter-encode. Bab 1 dimulai.',
          },
        ],
        next: null,
      },
    },
  },
];
