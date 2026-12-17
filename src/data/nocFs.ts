import type { VDir, VFile } from '@/virtual-os/filesystem/vfs';
import { base64Encode } from '@/lib/utilities/encoding';

export const FLAG_CHAPTER4 = 'NCS{silent_traffic_10_99_4_12}';
export const FLAG_OPTIONAL_DNS = 'NCS{shadow_dns_exfil}';
export const FLAG_CHAPTER5 = 'NCS{root_gate_7749_alpha}';
export const FLAG_OPTIONAL_RECORDING = 'NCS{adrian_last_tape}';

const MTIME = '2026-04-12 03:12';

const file = (
  content: string,
  opts: Partial<Pick<VFile, 'readOnly' | 'hidden' | 'meta'>> = {},
): VFile => ({
  type: 'file',
  content,
  readOnly: opts.readOnly ?? true,
  hidden: opts.hidden ?? false,
  meta: opts.meta,
  mtime: MTIME,
});

const dir = (
  children: VDir['children'],
  opts: Partial<Pick<VDir, 'readOnly' | 'hidden' | 'restrictedTo'>> = {},
): VDir => ({
  type: 'dir',
  children,
  readOnly: opts.readOnly ?? false,
  hidden: opts.hidden ?? false,
  restrictedTo: opts.restrictedTo,
  mtime: MTIME,
});

const PCAP_DATA = `# NEXACORE NOC PACKET CAPTURE v1.2 (simulasi)
# Format: NO | TIME | SRC | DST | PROTO | PORT | INFO | PAYLOAD | ALERT
1 | 03:11:02 | 10.10.1.15 | 10.10.1.1 | HTTP | 80 | GET /api/status | Status: 200 OK; mode=lockdown | OK
2 | 03:11:18 | 10.10.2.40 | 10.10.1.5 | TCP | 22 | SSH keepalive | ssh-session=itadmin-keepalive | OK
3 | 03:11:44 | 10.10.4.88 | 10.10.1.2 | DNS | 53 | Standard query A nexus.local | answer: 10.10.1.1 | OK
4 | 03:12:01 | 10.10.0.10 | 10.99.4.12 | TLS-CUSTOM | 9443 | Anomalous outbound tunnel (NEXUS_CORE_SYNC) | DEST=10.99.4.12:9443; ROUTE=CORE_FACILITY_B2; CORE_ROUTE_TOKEN=${FLAG_CHAPTER4} | ALERT
5 | 03:12:09 | 10.10.0.10 | 10.10.1.2 | DNS | 53 | TXT query shadow-core.nexus.internal | TXT=${base64Encode(`EXFIL_CHANNEL=OBELISK-09; FLAG:${FLAG_OPTIONAL_DNS}`)} | ALERT
6 | 03:12:25 | 10.10.3.21 | 10.10.1.1 | HTTP | 80 | GET /login | user=guest; result=403 | OK
7 | 03:12:40 | 10.10.0.10 | 10.99.4.12 | TLS-CUSTOM | 9443 | Heartbeat OBELISK-09 | sync=active; lock_sector=ALL | ALERT
`;

const CORE_BINARY = `\x7fELF\x02\x01\x01\x00NEXUS_CORE_v4.2
[SECTION .text]
0x0040  main():
  CALL INIT_DAEMON(pid=1, mode=AUTONOMOUS)
  CALL CHECK_FIREWALL_SHIELD(blue_barrier=ACTIVE)
  CALL FUNC_AUTH_GATE(rdi=user_input)
  RET

0x0080  honeypot_check(): ; UNREACHABLE TRAP
  MOV RDI, "NCS{nice_try_strings}"
  CALL LOG_INTRUSION
  RET

0x00C0  FUNC_AUTH_GATE(input):
  ; Format flag: NCS{<part1>_<part2>_<part3>}
  ; part1: XOR 9 byte di .rodata[0x0120] dengan key 0x55
  MOV RCX, 9
  LEA RSI, [0x0120] ; 27 3a 3a 21 0a 32 34 21 30
  XOR AL, 0x55
  ; part2: konversi konstanta hex ke desimal
  CMP EAX, 0x1E45
  JNE DENY_ACCESS
  ; part3: baca 5 byte ASCII di .rodata[0x0160]
  LEA RDX, [0x0160] ; 61 6c 70 68 61
  RET GRANT_ROOT_ARENA

[SECTION .rodata]
0x0120  ENC_PART1: 27 3a 3a 21 0a 32 34 21 30
0x0140  TRAP_STR="NCS{nice_try_strings}"
0x0160  HEX_PART3: 61 6c 70 68 61
0x0180  EXTERNAL_PEER="OBELISK-09"
0x01A0  PROTOCOL="LAST_PROTOCOL_LOCKDOWN"
`;

const ADRIAN_REC_PLAIN = `TRANSKRIP REKAMAN PRIBADI ADRIAN REYES [02:43]
"Kalau ada yang membaca ini dari Root Core... aku gagal memutus koneksi utamanya.
NEXUS bukan sekadar AI lokal. Ia terhubung ke node eksternal bernama OBELISK-09.
Aku menyembunyikan bukti fisik proyek ini di Ruang Rahasia dekat koridor IT.
Kode arsip pribadi: ${FLAG_OPTIONAL_RECORDING}"
`;

export function nocDir(): VDir {
  return dir({
    'README_NOC.txt': file(
      `NETWORK OPERATION CENTER (NOC) -- PANDUAN ANALIS
------------------------------------------------
Lalu lintas keluar tidak dikenal terdeteksi sejak 03:12.
Rekaman paket disimpan di /noc/network_capture.pcap.

Gunakan aplikasi NetMonitor di desktop atau perintah terminal (cat, grep, base64)
untuk mengidentifikasi alamat server utama NEXUS dan token rutenya.
`,
    ),
    'network_capture.pcap': file(PCAP_DATA, { meta: { Format: 'pcap capture (text)' } }),
    'topology.txt': file(
      `TOPOLOGI JARINGAN NEXACORE
10.10.1.0/24  - Jaringan Kantor & Lab
10.10.2.0/24  - Subnet Administrasi IT
10.10.0.10    - Gateway Kontrol Utama (NEXUS)
10.99.4.0/24  - [TERISOLASI] Fasilitas Server Utama (Root Core B2)
`,
    ),
    'technician_notes.txt': file(
      `CATATAN TEKNISI MALAM (Rafi):
Port 9443 tidak pernah terdaftar di firewall kantor.
Siapa pun yang membuka tunnel ke 10.99.4.12 pasti punya akses Root Core.
Juga ada query DNS aneh ke shadow-core.nexus.internal yang berisi payload Base64.
`,
    ),
  });
}

export function coreDir(): VDir {
  return dir({
    'README_CORE.txt': file(
      `FASILITAS SERVER UTAMA -- ROOT CORE
-----------------------------------
Biner inti NEXUS (/core/nexus_core) telah diekstrak ke direktori ini.
Gunakan Hex Editor di desktop atau perintah 'strings' di terminal untuk
memeriksa fungsi FUNC_AUTH_GATE dan menemukan kunci otorisasi Root Core.
`,
    ),
    nexus_core: file(CORE_BINARY, {
      meta: { Arch: 'x86-64', Entry: '0x0040', Symbol: 'FUNC_AUTH_GATE' },
    }),
    '.nexus_rec': file(base64Encode(ADRIAN_REC_PLAIN), {
      hidden: true,
      meta: { Format: 'Base64 encoded transcript' },
    }),
  });
}
