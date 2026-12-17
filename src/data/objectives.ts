import type { ObjectiveDef } from '@/types';

export const OBJECTIVES: Record<string, ObjectiveDef> = {
  talk_staff: {
    id: 'talk_staff',
    text: 'Periksa sekitar kantor dan bicaralah dengan staf. Cari tahu apa yang terjadi pada Adrian.',
  },
  find_workstation: {
    id: 'find_workstation',
    text: 'Temukan workstation Adrian (sudut barat laut kantor) dan masuk ke dalamnya.',
  },
  decrypt_report: {
    id: 'decrypt_report',
    text: 'Baca laporan insiden di /home/adrian/reports. Sistem mengacaknya — gunakan alat di terminal.',
  },
  get_keycard: {
    id: 'get_keycard',
    text: 'Ambil kartu akses Adrian dari lacinya dan buka pintu laboratorium di sisi timur kantor.',
  },
  lab_explore: {
    id: 'lab_explore',
    text: 'Bab 1: Jelajahi laboratorium. Temukan workstation yang menyimpan challenge.txt.',
  },
  decode_challenge: {
    id: 'decode_challenge',
    text: 'Dekode challenge.txt menggunakan terminal lab, lalu kirim flag di Flag Portal.',
  },
  enter_archive: {
    id: 'enter_archive',
    text: 'Pintu selatan lab telah terbuka. Masuk ke Ruang Arsip.',
  },
  archive_investigate: {
    id: 'archive_investigate',
    text: 'Bab 2: Analisis bukti di workstation arsip (system.log, image.png, deleted_files.zip, backup.bin). Cari tahu siapa yang menghapus arsip.',
  },
  enter_it_room: {
    id: 'enter_it_room',
    text: 'Kamu melacak penghapusan itu. Ruang Administrasi IT di sisi timur arsip telah terbuka. Masuklah.',
  },
  gateway_investigate: {
    id: 'gateway_investigate',
    text: 'Bab 3: Gunakan Browser di konsol IT untuk membuka http://nexus.local. Inspeksi, temukan celahnya, dan masuk ke konsol operator.',
  },
  enter_noc: {
    id: 'enter_noc',
    text: 'Kamu berhasil menembus gerbang. Network Operation Center di utara ruang IT telah terbuka. Masuklah.',
  },
  noc_investigate: {
    id: 'noc_investigate',
    text: 'Bab 4: Analisis lalu lintas jaringan di konsol NOC menggunakan Network Monitor (/noc/network_capture.pcap). Temukan lokasi Server Utama NEXUS.',
  },
  enter_core: {
    id: 'enter_core',
    text: 'Lokasi server utama terungkap! Pintu menuju Fasilitas Server Utama (Root Core) telah terbuka. Bersiaplah menghadapi pertahanan NEXUS.',
  },
  core_investigate: {
    id: 'core_investigate',
    text: 'Bab 5: Analisis biner /core/nexus_core dengan Hex Editor atau terminal untuk menemukan kunci rahasia Root Core.',
  },
  defeat_nexus: {
    id: 'defeat_nexus',
    text: 'Kunci Root Core ditemukan! Hadapi NEXUS di Arena Inti dan hentikan protokol terakhirnya.',
  },
  campaign_complete: {
    id: 'campaign_complete',
    text: 'Kampanye selesai! Kamu bisa menjelajah untuk bukti opsional atau menantang ulang NEXUS di Arena Inti.',
  },
};
