import type { GameState } from '@/types';
import { ITEMS } from './items';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  test: (s: GameState) => boolean;
}

const TOTAL_EVIDENCE = Object.values(ITEMS).filter((i) => i.category === 'evidence').length;

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_access',
    title: 'Akses Pertama',
    description: 'Selesaikan tantangan kriptografi Bab 1 (NCS{first_access}).',
    test: (s) => s.completedChallenges.includes('ch1_base64'),
  },
  {
    id: 'digital_detective',
    title: 'Detektif Digital',
    description: 'Lacak penghapusan massal arsip pada Bab 2.',
    test: (s) => s.completedChallenges.includes('ch2_forensics'),
  },
  {
    id: 'packet_hunter',
    title: 'Pemburu Paket',
    description: 'Identifikasi tunnel rahasia di konsol NOC pada Bab 4.',
    test: (s) => s.completedChallenges.includes('ch4_network'),
  },
  {
    id: 'root_analyst',
    title: 'Analis Root',
    description: 'Ekstrak kunci otorisasi Root Core dari biner NEXUS pada Bab 5.',
    test: (s) => s.completedChallenges.includes('ch5_reversing'),
  },
  {
    id: 'no_hint_used',
    title: 'Tanpa Petunjuk',
    description: 'Kalahkan NEXUS tanpa pernah membuka satu pun petunjuk.',
    test: (s) => !!s.bossDefeated && Object.values(s.hintsUsed).reduce((a, b) => a + b, 0) === 0,
  },
  {
    id: 'evidence_collector',
    title: 'Kolektor Bukti',
    description: `Kumpulkan minimal 12 bukti investigasi (dari ${TOTAL_EVIDENCE} total).`,
    test: (s) => s.inventory.filter((id) => ITEMS[id]?.category === 'evidence').length >= 12,
  },
  {
    id: 'untouched',
    title: 'Tak Tersentuh',
    description: 'Kalahkan NEXUS tanpa menerima kerusakan sama sekali.',
    test: (s) => !!s.bossDefeated && (s.damageTaken ?? 0) === 0,
  },
  {
    id: 'nexus_destroyer',
    title: 'Penghancur NEXUS',
    description: 'Hentikan Protokol Terakhir dan kalahkan NEXUS di Arena Inti.',
    test: (s) => !!s.bossDefeated,
  },
];
