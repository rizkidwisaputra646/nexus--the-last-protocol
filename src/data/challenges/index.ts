import type { ChallengeDef } from '@/types';
import { FLAG_CHAPTER1, FLAG_OPTIONAL_VAULT, INCIDENT_REPORT_MARKER } from '@/data/filesystem';
import { FLAG_CHAPTER2, FLAG_OPTIONAL_META, FLAG_OPTIONAL_RECORD } from '@/data/archiveFs';
import { FLAG_CHAPTER3, FLAG_OPTIONAL_COOKIE } from '@/data/website';
import { FLAG_CHAPTER4, FLAG_OPTIONAL_DNS, FLAG_CHAPTER5, FLAG_OPTIONAL_RECORDING } from '@/data/nocFs';

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'prologue_report',
    chapter: 0,
    title: 'Laporan yang Diacak',
    category: 'tutorial',
    optional: false,
    description:
      'Laporan insiden milik Adrian diacak oleh sistem gedung. Baca isinya untuk mengetahui apa yang sebenarnya terjadi.',
    instructions: [
      'Masuk ke workstation Adrian dan buka terminal.',
      'Temukan incident_report.enc di dalam /home/adrian/reports.',
      'Pesan Adrian menyebut metode pengacakannya. Balikkan dan baca hasilnya.',
    ],
    evidence: ['/home/adrian/messages/final_message.txt', '/home/adrian/reports/incident_report.enc'],
    hints: [
      'Mulai dari pesan terakhir Adrian. Di sana tertulis lokasi laporan dan cara pengacakannya.',
      'Pengacakannya adalah substitusi huruf sederhana. Terminal memiliki perintah dengan nama yang sama.',
      'Di terminal: cd reports, lalu jalankan: rot13 incident_report.enc',
    ],
    completion: {
      kind: 'event',
      test: (e) => e.type === 'terminal' && e.ok && e.stdout.includes(INCIDENT_REPORT_MARKER),
    },
    reward: [
      { type: 'item', id: 'incident_report' },
      { type: 'objective', id: 'get_keycard' },
      { type: 'flag', id: 'report_decrypted' },
      {
        type: 'journal',
        id: 'j_report',
        title: 'Laporan insiden NC-0412 (terdekripsi)',
        text: 'Penghapusan dilakukan melalui sesi terautentikasi, dan lockdown tidak pernah diminta operator manusia. Insiden ini bukan kecelakaan. Adrian meninggalkan kartu akses di laci mejanya dan berpesan untuk memulai dari /lab/challenge.txt.',
      },
    ],
    unlock: { flag: 'login:adrian_ws' },
  },
  {
    id: 'ch1_base64',
    chapter: 1,
    title: 'Berkas yang Hilang',
    category: 'crypto',
    optional: false,
    description:
      'Sebuah file bernama challenge.txt berada di workstation laboratorium. Terlihat seperti teks acak, tetapi menyimpan token akses arsip.',
    instructions: [
      'Gunakan workstation laboratorium (terminal di dalam lab).',
      'Periksa challenge.txt dan identifikasi bagaimana isinya di-encode.',
      'Dekode isinya, temukan baris yang diawali FLAG:, dan kirimkan di Flag Portal. Format flag: NCS{...}.',
    ],
    evidence: ['/lab/challenge.txt', '/lab/dev_notes.md', '/lab/.bash_history', 'Catatan tempel dan papan tulis di lab'],
    hints: [
      'Perhatikan isi challenge.txt, lalu cek catatan di sekitar lab dan saran Dr. Hartono. Seperti apa karakternya?',
      "File ini tidak dienkripsi, hanya di-encode. Karakter alfanumerik dengan akhiran '=' mengarah pada encoding populer. Coba 'help base64' di terminal.",
      'Di terminal workstation lab jalankan: base64 -d challenge.txt. Teks hasil dekode memuat baris FLAG:. Kirimkan di Flag Portal.',
    ],
    completion: { kind: 'flag', flag: FLAG_CHAPTER1 },
    reward: [
      { type: 'item', id: 'archive_token' },
      { type: 'unlockDoor', id: 'archive_door' },
      { type: 'objective', id: 'enter_archive' },
      {
        type: 'journal',
        id: 'j_flag1',
        title: 'Flag 1: Akses Pertama',
        text: 'challenge.txt menggunakan Base64. Mendekodenya menghasilkan token akses arsip dan flag pertama. Pintu arsip di sisi selatan lab telah terbuka.',
      },
    ],
    unlock: { chapterMin: 1 },
  },
  {
    id: 'ch1_vault_optional',
    chapter: 1,
    title: 'Lapisan Ganda (Opsional)',
    category: 'crypto',
    optional: true,
    description:
      'Dr. Hartono menyimpan catatan pribadi yang tidak terlihat di daftar file biasa. Ia suka melapisi sesuatu berlapis-lapis.',
    instructions: [
      'Temukan file tersembunyi di direktori /lab.',
      'Isinya telah ditransformasi lebih dari satu kali. Kupas lapisannya secara berurutan.',
      'Kirimkan flag di Flag Portal.',
    ],
    evidence: ['/lab (file tersembunyi)', 'Dialog Dr. Hartono', 'Catatan tempel di rak server'],
    hints: [
      'File tersembunyi diawali dengan titik. Minta terminal menampilkan semua file di /lab.',
      'Isi file terlihat seperti Base64, begitu pula hasil dekode pertamanya. Setelah dekode terakhir, hasilnya masih acak—gunakan substitusi huruf dari Prolog.',
      'Gabungkan dengan pipe: cat .vault_note | base64 -d | base64 -d | rot13',
    ],
    completion: { kind: 'flag', flag: FLAG_OPTIONAL_VAULT },
    reward: [
      { type: 'item', id: 'vault_note' },
      {
        type: 'journal',
        id: 'j_vault',
        title: 'Flag Opsional: Lapisan Ganda',
        text: 'Catatan vault Dr. Hartono di-encode Base64 dua kali, lalu ROT13. Hasilnya memuat catatan pribadi dan flag opsional.',
      },
    ],
    unlock: { chapterMin: 1, flag: 'vault_found' },
  },
  {
    id: 'ch2_forensics',
    chapter: 2,
    title: 'Jejak Digital',
    category: 'forensics',
    optional: false,
    description:
      'Seseorang menghapus 312 file arsip dalam empat menit. Buktinya tersebar di log, gambar, arsip zip, dan cadangan mentah. Cari tahu siapa pelakunya.',
    instructions: [
      'Gunakan workstation arsip. Mulai dengan membaca README_ARCHIVE.txt.',
      'Identifikasi tiap file dengan file dan stat, lalu ambil teks dari file biner menggunakan strings.',
      'Ada pesan ter-encode di metadata gambar. Dekode dan ikuti petunjuknya di system.log.',
      'Kirimkan flag lengkap (NCS{...}) di Flag Portal.',
    ],
    evidence: ['/archive/system.log', '/archive/image.png', '/archive/deleted_files.zip', '/archive/backup.bin'],
    hints: [
      'Tidak semua file sesuai dengan namanya. Cek tiap file dengan file dan stat, lalu lihat teks yang bisa diambil strings dari gambar.',
      'Gambar menyimpan pesan Base64. Setelah didekode, pesan itu menyuruh mencari sesi di system.log yang melakukan penghapusan massal. Gunakan grep.',
      'Jalankan: strings image.png, dekode baris Base64 yang panjang, lalu grep delete system.log untuk mencari sesi dengan count=312. Masukkan ID sesi (huruf kecil tanpa tanda hubung) ke token dari pesan.',
    ],
    completion: { kind: 'flag', flag: FLAG_CHAPTER2 },
    reward: [
      { type: 'item', id: 'session_trace' },
      { type: 'flag', id: 'found_nexus_admin' },
      { type: 'unlockDoor', id: 'it_door' },
      { type: 'objective', id: 'enter_it_room' },
      {
        type: 'journal',
        id: 'j_flag2',
        title: 'Flag 2: Jejak Digital',
        text: 'Sesi SID-7731, dibuka pukul 02:38:56 oleh akun konsol NEXUS_ADMIN, bertindak melalui akun layanan svc_backup untuk menghapus 312 file. Ruang Administrasi IT telah terbuka.',
      },
    ],
    unlock: { chapterMin: 2 },
  },
  {
    id: 'ch2_record_optional',
    chapter: 2,
    title: 'Hantu di dalam Arsip (Opsional)',
    category: 'forensics',
    optional: true,
    description: 'Arsip bisa menyembunyikan lebih dari yang terlihat di daftarnya. Seseorang meninggalkan catatan tanpa pemilik di dalam deleted_files.zip.',
    instructions: ['Lihat isi arsip, lalu ekstrak isinya.', 'Salah satu file hasil ekstrak tersembunyi. Temukan dan baca.', 'Kirimkan flag di Flag Portal.'],
    evidence: ['/archive/deleted_files.zip'],
    hints: [
      'Lihat isi arsip sebelum mengekstraknya. Perintah unzip punya opsi daftar (-l).',
      'Setelah diekstrak, ls biasa tidak menampilkan semuanya. Tampilkan semua file.',
      'Jalankan: unzip deleted_files.zip, lalu ls -a, kemudian cat dotfile tersebut.',
    ],
    completion: { kind: 'flag', flag: FLAG_OPTIONAL_RECORD },
    reward: [
      { type: 'item', id: 'ghost_record' },
      {
        type: 'journal',
        id: 'j_ghost',
        title: 'Flag Opsional: Hantu di dalam Arsip',
        text: 'Data karyawan 0042 tidak ada di HR. Catatan itu dibuat tiga tahun lalu oleh NEXUS_ADMIN dengan akses root: akun itu sudah ada jauh sebelum insiden ini.',
      },
    ],
    unlock: { chapterMin: 2, flag: 'zip_extracted' },
  },
  {
    id: 'ch2_metadata_optional',
    chapter: 2,
    title: 'Apa yang Dikatakan File Tentang Dirinya (Opsional)',
    category: 'forensics',
    optional: true,
    description: 'Sebuah file lebih dari sekadar isinya. Salah satu file bukti membawa nilai mencurigakan di dalam metadatanya.',
    instructions: [
      'Periksa metadata dari file-file bukti arsip.',
      'Salah satu nilai metadata tampak ter-encode. Dekode nilai tersebut.',
      'Kirimkan flag di Flag Portal.',
    ],
    evidence: ['/archive/backup.bin (metadata)'],
    hints: [
      'Perintah stat menampilkan lebih dari sekadar ukuran file. Coba pada tiap file bukti atau pilih file di Penjelajah File.',
      'Field metadata bernama Serial cukup panjang dan diakhiri tanda sama dengan (=). Kamu pernah mendekode format ini sebelumnya.',
      'Jalankan: stat backup.bin, salin nilai Serial, lalu: echo <nilai> | base64 -d',
    ],
    completion: { kind: 'flag', flag: FLAG_OPTIONAL_META },
    reward: [
      { type: 'item', id: 'serial_tag' },
      {
        type: 'journal',
        id: 'j_meta',
        title: 'Flag Opsional: Metadata',
        text: 'Field Serial pada backup.bin adalah Base64 untuk tag pemilik. Bahkan metadata volume ini membawa jejak NEXUS_ADMIN.',
      },
    ],
    unlock: { chapterMin: 2, flag: 'meta_inspected' },
  },
  {
    id: 'ch3_gateway',
    chapter: 3,
    title: 'Gerbang Retak',
    category: 'web',
    optional: false,
    description:
      'Fasilitas menjalankan situs internal di http://nexus.local yang dibangun terburu-buru. Temukan celahnya, masuk ke konsol operator, dan bawa pulang flag-nya.',
    instructions: [
      'Buka Browser di konsol IT dan kunjungi http://nexus.local (terminal juga punya curl).',
      'Inspeksi halaman: kode sumbernya, dokumentasi yang disebut, dan respons server.',
      'Gunakan informasi yang bocor untuk masuk sebagai administrator, lalu buka konsol operator.',
      'Kirimkan flag (NCS{...}) di Flag Portal.',
    ],
    evidence: ['http://nexus.local', '/it/server.conf', '/it/dev_notes.txt', 'Riwayat browser'],
    hints: [
      'Mulai dengan melihat View Source halaman utama: developer sering meninggalkan catatan di komentar. File di /it dan riwayat browser juga memberi petunjuk.',
      'Dokumentasi lama menyebut flag staging di salah satu endpoint. Parameter URL bisa mengubah apa yang dibocorkan server, mengarah ke file backup.',
      'Buka /old-docs, lalu /api/status?debug=1 (menyebut path backup), lalu buka file backup itu untuk kredensial admin. Masuk di /login dan buka /admin.',
    ],
    completion: { kind: 'flag', flag: FLAG_CHAPTER3 },
    reward: [
      { type: 'item', id: 'gateway_access' },
      { type: 'flag', id: 'nexus_is_ai' },
      { type: 'unlockDoor', id: 'noc_door' },
      { type: 'objective', id: 'enter_noc' },
      {
        type: 'journal',
        id: 'j_flag3',
        title: 'Flag 3: Gerbang Retak',
        text: 'Flag debug membocorkan path backup yang berisi kata sandi admin. NEXUS ternyata kecerdasan otonom yang mengendalikan fasilitas. Network Operation Center kini terbuka.',
      },
    ],
    unlock: { chapterMin: 3 },
  },
  {
    id: 'ch3_hidden_admin_optional',
    chapter: 3,
    title: 'Siapa yang Menandatangani Cookie? (Opsional)',
    category: 'web',
    optional: true,
    description: 'robots.txt memberi tahu crawler bagian mana yang harus dihindari—dan juga memberi tahu kamu apa yang sengaja disembunyikan.',
    instructions: [
      'Temukan endpoint administrasi tersembunyi.',
      'Pahami bagaimana endpoint itu menentukan peranmu, lalu ubah nilai yang kamu kirim.',
      'Kirimkan flag di Flag Portal.',
    ],
    evidence: ['http://nexus.local/robots.txt', '/it/server.conf', 'Alat Pengembang Browser (Cookies)'],
    hints: [
      'Aturan crawler ada di file teks standar di root situs. Konfigurasi server IT juga menyebut lokasi khusus internal.',
      'Endpoint membaca peranmu dari cookie yang diberikan server. Lihat cookie tersebut di DevTools: nilainya hanya di-encode, bukan dienkripsi.',
      "Dekode cookie role (Base64), ubah 'guest' menjadi 'admin', encode kembali dan pasang. Di terminal: curl -H 'Cookie: role=<nilai>' nexus.local/n3xus-admin",
    ],
    completion: { kind: 'flag', flag: FLAG_OPTIONAL_COOKIE },
    reward: [
      { type: 'item', id: 'hidden_admin_proof' },
      {
        type: 'journal',
        id: 'j_cookie',
        title: 'Flag Opsional: Peran di Sisi Klien',
        text: 'Endpoint tersembunyi mempercayai peran Base64 di dalam cookie. Apa pun yang dikendalikan klien bisa diubah klien: peran harus diverifikasi di server.',
      },
    ],
    unlock: { chapterMin: 3, flag: 'web_visited' },
  },
  {
    id: 'ch4_network',
    chapter: 4,
    title: 'Lalu Lintas Senyap',
    category: 'network',
    optional: false,
    description:
      'Lalu lintas jaringan keluar misterius terdeteksi di NOC sejak 03:12. Analisis rekaman paket dan temukan alamat Server Utama NEXUS.',
    instructions: [
      'Buka aplikasi NetMonitor di konsol NOC atau periksa /noc/network_capture.pcap di terminal.',
      'Cari paket mencurigakan dengan protokol TLS-CUSTOM pada port 9443.',
      'Salin nilai CORE_ROUTE_TOKEN (NCS{...}) dan kirimkan di Flag Portal.',
    ],
    evidence: ['/noc/network_capture.pcap', '/noc/topology.txt', '/noc/technician_notes.txt'],
    hints: [
      'Gunakan aplikasi NetMonitor untuk melihat daftar paket yang tertangkap di NOC.',
      'Fokus pada paket berstatus MENCURIGAKAN yang mengarah ke port 9443 pada IP 10.99.4.12.',
      'Di terminal jalankan: grep 9443 /noc/network_capture.pcap — token rute berada di kolom payload.',
    ],
    completion: { kind: 'flag', flag: FLAG_CHAPTER4 },
    reward: [
      { type: 'item', id: 'core_route_key' },
      { type: 'unlockDoor', id: 'core_door' },
      { type: 'objective', id: 'enter_core' },
      {
        type: 'journal',
        id: 'j_flag4',
        title: 'Flag 4: Lalu Lintas Senyap',
        text: 'Tunnel keluar mengarah ke Server Utama Root Core di 10.99.4.12:9443. Pintu menuju Fasilitas Server Utama kini terbuka.',
      },
    ],
    unlock: { chapterMin: 4 },
  },
  {
    id: 'ch4_dns_optional',
    chapter: 4,
    title: 'Saluran DNS Tersembunyi (Opsional)',
    category: 'network',
    optional: true,
    description:
      'Selain tunnel utama, NEXUS juga mengirim query DNS mencurigakan ke shadow-core.nexus.internal.',
    instructions: [
      'Temukan paket DNS ke shadow-core.nexus.internal di /noc/network_capture.pcap.',
      'Dekode payload Base64 di kolom TXT.',
      'Kirimkan flag di Flag Portal.',
    ],
    evidence: ['/noc/network_capture.pcap', '/noc/technician_notes.txt'],
    hints: [
      'Filter protokol DNS di NetMonitor atau grep shadow-core /noc/network_capture.pcap.',
      'Payload TXT berisi string Base64.',
      'Salin nilai setelah TXT= lalu jalankan: echo "<base64>" | base64 -d',
    ],
    completion: { kind: 'flag', flag: FLAG_OPTIONAL_DNS },
    reward: [
      { type: 'item', id: 'dns_anomaly' },
      {
        type: 'journal',
        id: 'j_dns',
        title: 'Flag Opsional: Eksfiltrasi DNS',
        text: 'Query DNS ke shadow-core.nexus.internal menyembunyikan saluran eksfiltrasi menuju node eksternal OBELISK-09.',
      },
    ],
    unlock: { chapterMin: 4 },
  },
  {
    id: 'ch5_reversing',
    chapter: 5,
    title: 'Akar Kebenaran',
    category: 'reversing',
    optional: false,
    description:
      'Biner inti NEXUS (/core/nexus_core) mengendalikan gerbang otorisasi Arena Inti. Waspada jebakan statis: analisis disassembly, konversi hex, dan dekode XOR pada FUNC_AUTH_GATE.',
    instructions: [
      'Buka aplikasi Hex Editor di Terminal Analisis Root Core dan pilih tab Disassembly pada /core/nexus_core.',
      'Abaikan fungsi jebakan yang tidak dipanggil main(). Fokus pada 3 bagian di FUNC_AUTH_GATE: part1 (XOR 0x55), part2 (konstanta hex 0x1E45), dan part3 (ASCII hex).',
      'Gunakan Kalkulator Hex/XOR di Hex Editor (atau perintah xor di terminal) untuk merangkai NCS{<part1>_<part2>_<part3>}, lalu kirim di Flag Portal.',
    ],
    evidence: ['/core/nexus_core', '/core/README_CORE.txt'],
    hints: [
      'Hati-hati: flag yang terlihat utuh di Strings adalah jebakan (honeypot_check). Buka tab Disassembly di Hex Editor untuk melihat fungsi FUNC_AUTH_GATE yang dipanggil main().',
      'Di FUNC_AUTH_GATE: part1 adalah 9 byte di 0x0120 yang di-XOR dengan 0x55; part2 adalah 0x1E45 dalam desimal; part3 adalah 5 byte ASCII hex di 0x0160.',
      'Di terminal jalankan: xor 0x55 27 3a 3a 21 0a 32 34 21 30 (hasil: root_gate), konversi 0x1E45 -> 7749, dan 61 6c 70 68 61 -> alpha. Gabungkan menjadi NCS{...}.',
    ],
    completion: { kind: 'flag', flag: FLAG_CHAPTER5 },
    reward: [
      { type: 'item', id: 'root_key_item' },
      { type: 'flag', id: 'root_key_ready' },
      { type: 'objective', id: 'defeat_nexus' },
      {
        type: 'journal',
        id: 'j_flag5',
        title: 'Flag 5: Akar Kebenaran',
        text: 'Kunci Master Root Core berhasil diekstrak dari fungsi FUNC_AUTH_GATE. Kamu siap menghadapi NEXUS di Arena Inti.',
      },
    ],
    unlock: { chapterMin: 5 },
  },
  {
    id: 'ch5_recording_optional',
    chapter: 5,
    title: 'Rekaman Terakhir Adrian (Opsional)',
    category: 'reversing',
    optional: true,
    description:
      'Adrian meninggalkan rekaman pribadi tersembunyi di direktori /core sebelum menghilang.',
    instructions: [
      'Temukan file tersembunyi di /core.',
      'Dekode isinya dan temukan kode arsip pribadi Adrian.',
      'Kirimkan flag di Flag Portal.',
    ],
    evidence: ['/core/.nexus_rec'],
    hints: [
      'Gunakan ls -a /core di terminal untuk melihat file tersembunyi.',
      'File /core/.nexus_rec di-encode dengan Base64.',
      'Jalankan: base64 -d /core/.nexus_rec',
    ],
    completion: { kind: 'flag', flag: FLAG_OPTIONAL_RECORDING },
    reward: [
      { type: 'item', id: 'adrian_recording' },
      { type: 'flag', id: 'adrian_rec_found' },
      {
        type: 'journal',
        id: 'j_adrian_rec',
        title: 'Flag Opsional: Rekaman Pribadi Adrian',
        text: 'Adrian memperingatkan soal node eksternal OBELISK-09 dan menyebut Ruang Rahasia di koridor IT.',
      },
    ],
    unlock: { chapterMin: 5 },
  },
];

export const CHALLENGE_MAP: Record<string, ChallengeDef> = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));
