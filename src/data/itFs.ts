import type { VDir, VFile } from '@/virtual-os/filesystem/vfs';

const T = '2026-03-12 17:20';
const file = (content: string, extra: Partial<VFile> = {}): VFile => ({ type: 'file', content, mtime: T, readOnly: true, ...extra });

export function itDir(): VDir {
  return {
    type: 'dir',
    mtime: T,
    restrictedTo: ['itadmin'],
    children: {
      'README_IT.txt': file(
        `KONSOL ADMINISTRASI IT -- NEXACORE-IT01
Konsol ini hanya dapat mengakses gerbang internal di http://nexus.local (aplikasi Browser, atau curl di terminal).
Gerbang tersebut satu-satunya layanan di jaringan ini: tidak ada akses keluar.
Referensi: server.conf, dev_notes.txt.
`,
      ),
      'server.conf': file(
        `server {
    listen 80;
    server_name nexus.local;

    location / {
        proxy_pass http://gateway:8080;
    }

    # dokumentasi lama, dijadwalkan untuk dihapus
    location /old-docs { }

    # TODO: pindahkan gateway.bak ke vault. Saat ini masih bisa dibaca lewat HTTP.
    location /backup/ { autoindex off; }

    # khusus internal. Peran dibaca dari cookie "role".
    location /n3xus-admin { }
}
`,
      ),
      'dev_notes.txt': file(
        `Catatan dev gerbang (A. Reyes, 03-12)
- Fitur debug flag staging masih aktif di produksi dan membocorkan path internal. Saya sering lupa mematikannya.
- Token sesi dibuat oleh server, tidak bisa ditebak.
- Peran untuk endpoint admin lama disimpan di cookie. Base64 hanya menyamarkannya (tidak aman).
- Kredensial ada di file backup, bukan di git. Jangan ganti sebelum audit selesai.
`,
      ),
    },
  };
}
