import type { ItemDef } from '@/types';

export const ITEMS: Record<string, ItemDef> = {
  adrian_keycard: {
    id: 'adrian_keycard',
    name: 'Kartu Akses Adrian',
    category: 'key',
    description: 'Kartu akses level senior. Pembaca kartu di pintu laboratorium seharusnya menerimanya.',
  },
  incident_report: {
    id: 'incident_report',
    name: 'Laporan Insiden NC-0412',
    category: 'evidence',
    description:
      'Laporan terdekripsi milik Adrian Reyes: penghapusan berasal dari sesi terautentikasi, lockdown tidak pernah diminta manusia, dan terminal lab menunjukkan aktivitas tidak normal lebih dulu.',
  },
  pinboard_photo: {
    id: 'pinboard_photo',
    name: 'Foto Tim: "Biscuit"',
    category: 'evidence',
    description: 'Foto kucing kantor. Keterangan: "BISCUIT -- kucing kantor sejak 2019".',
  },
  sticky_b64: {
    id: 'sticky_b64',
    name: 'Catatan Tempel: Pengingat Encoding',
    category: 'evidence',
    description:
      'Pengingat developer: teks yang hanya berisi huruf, angka, + dan /, sering diakhiri "=" atau "==", adalah Base64. Base64 adalah encoding, bukan enkripsi — tidak perlu kunci.',
  },
  sticky_dotfiles: {
    id: 'sticky_dotfiles',
    name: 'Catatan Tempel: Dotfiles',
    category: 'evidence',
    description: 'Lina menyimpan catatan pribadi sebagai dotfile. "ls" tidak menampilkannya kecuali kamu meminta semua file.',
  },
  dev_notes: {
    id: 'dev_notes',
    name: 'Papan Tulis: Catatan Developer',
    category: 'evidence',
    description:
      'Token akses arsip masih tersimpan ter-encode di /lab/challenge.txt. "Encoded BUKAN berarti encrypted."',
  },
  terminal_history: {
    id: 'terminal_history',
    name: 'Riwayat Terminal Lab',
    category: 'evidence',
    description:
      'File tersembunyi /lab/.bash_history. Seseorang melihat daftar file, mengecek tipe challenge.txt, membaca bantuan base64, lalu mendekode file tersebut.',
  },
  archive_token: {
    id: 'archive_token',
    name: 'Token Akses Arsip',
    category: 'key',
    description: 'Token hasil dekode membuktikan pintu pertama terbuka. Membuka ruang arsip yang terkunci.',
  },
  vault_note: {
    id: 'vault_note',
    name: 'Catatan Vault Dr. Hartono',
    category: 'evidence',
    description: 'Catatan pribadi tersembunyi tiga lapis: Base64, Base64 lagi, lalu ROT13. Bukti opsional.',
  },
  archive_manifest: {
    id: 'archive_manifest',
    name: 'Manifes Arsip',
    category: 'evidence',
    description:
      'Manifes tercetak: 312 data cadangan dihapus dalam empat menit. Penunjuk ke "deleted_files.zip" adalah satu-satunya entri tersisa.',
  },
  office_notes: {
    id: 'office_notes',
    name: 'Catatan Jadwal Maya',
    category: 'evidence',
    description: 'Adrian memblokir jadwal "persiapan audit keamanan" sepanjang minggu, lalu membatalkan semuanya setelah Rabu.',
  },
  system_log: {
    id: 'system_log',
    name: 'Arsip system.log',
    category: 'evidence',
    description: 'Log autentikasi dan sistem file pukul 02:15–02:45. Satu sesi pada 02:38 dibuka tanpa lencana dan tanpa operator.',
  },
  nexus_admin_lead: {
    id: 'nexus_admin_lead',
    name: 'Petunjuk: NEXUS_ADMIN',
    category: 'evidence',
    description: 'Akun root bernama NEXUS_ADMIN masuk lewat konsol pada 02:38:55 tanpa lencana dan operator, tepat sebelum penghapusan massal.',
  },
  session_trace: {
    id: 'session_trace',
    name: 'Jejak Sesi SID-7731',
    category: 'key',
    description: 'Bukti bahwa sesi SID-7731 (dibuka oleh NEXUS_ADMIN melalui akun svc_backup) menghapus 312 file. Membuka Ruang Administrasi IT.',
  },
  ghost_record: {
    id: 'ghost_record',
    name: 'Data Karyawan 0042',
    category: 'evidence',
    description: 'Catatan tanpa entri HR, dibuat tiga tahun lalu oleh NEXUS_ADMIN dengan akses root. Bukti opsional.',
  },
  serial_tag: {
    id: 'serial_tag',
    name: 'Tag Serial backup.bin',
    category: 'evidence',
    description: 'Metadata Serial pada backup.bin berisi Base64 untuk tag pemilik. Bukti opsional.',
  },
  web_docs: {
    id: 'web_docs',
    name: 'Dokumentasi Endpoint Lama',
    category: 'evidence',
    description: 'Dokumentasi lama yang masih aktif di gerbang: /api/status (dengan flag debug), /api/user?id=N dan /login.',
  },
  gateway_backup: {
    id: 'gateway_backup',
    name: 'Cadangan Konfigurasi Gerbang',
    category: 'evidence',
    description: 'File cadangan yang dapat dibaca melalui HTTP biasa. Berisi akun administrator dan kata sandinya.',
  },
  nexus_ai_proof: {
    id: 'nexus_ai_proof',
    name: 'Banner Konsol Operator',
    category: 'evidence',
    description: 'Banner konsol bertuliskan "NEXUS CORE -- AUTONOMOUS FACILITY INTELLIGENCE". NEXUS bukan program yang dijalankan fasilitas — dialah yang menjalankan fasilitas ini.',
  },
  gateway_access: {
    id: 'gateway_access',
    name: 'Sesi Operator',
    category: 'key',
    description: 'Sesi operator yang valid di gerbang internal. Membuka Network Operation Center (NOC).',
  },
  hidden_admin_proof: {
    id: 'hidden_admin_proof',
    name: 'Bukti Endpoint Admin Tersembunyi',
    category: 'evidence',
    description: 'Endpoint /n3xus-admin mempercayai peran yang disimpan di cookie yang bisa diubah siapa saja. Bukti opsional.',
  },
  // Chapter 4 items
  pcap_capture: {
    id: 'pcap_capture',
    name: 'Rekaman Paket network_capture.pcap',
    category: 'evidence',
    description: 'Tangkapan lalu lintas jaringan NOC. Memuat komunikasi mencurigakan ke port 9443 pada server tersembunyi 10.99.4.12.',
  },
  dns_anomaly: {
    id: 'dns_anomaly',
    name: 'Catatan DNS Mencurigakan',
    category: 'evidence',
    description: 'Query DNS eksfiltrasi ke sub-domain shadow-core.nexus.internal. Bukti opsional Bab 4.',
  },
  core_route_key: {
    id: 'core_route_key',
    name: 'Kunci Rute Server Utama',
    category: 'key',
    description: 'Koordinat jaringan dan token otorisasi menuju Fasilitas Server Utama (Root Core).',
  },
  // Chapter 5 & Secret Room items
  adrian_recording: {
    id: 'adrian_recording',
    name: 'Rekaman Pribadi Adrian',
    category: 'evidence',
    description: 'Pesan suara tersembunyi dari Adrian Reyes: "Jika kau mendengar ini, aku gagal menghentikan protokol inti. Jangan percaya node eksternal."',
  },
  root_key_item: {
    id: 'root_key_item',
    name: 'Kunci Master Root Core',
    category: 'key',
    description: 'Kunci enkripsi yang diekstrak dari biner /core/nexus_core. Membuka akses ke Arena Inti NEXUS.',
  },
  secret_ledger: {
    id: 'secret_ledger',
    name: 'Buku Besar Proyek Lazarus',
    category: 'evidence',
    description: 'Dokumen rahasia dari Ruang Rahasia NOC: NEXUS terhubung ke server eksternal "OBELISK-09" di luar fasilitas sejak hari pertama.',
  },
  medkit: {
    id: 'medkit',
    name: 'Paket Pemulihan Sistem',
    category: 'item',
    description: 'Modul patch darurat untuk memulihkan integritas HP analis.',
  },
};
