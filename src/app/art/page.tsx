'use client';
import PixelCanvas from '@/components/PixelCanvas';
import { buildGrid } from '@/data/chapters/world';
import { drawCharacter, FRAMES, LOOKS, type Dir } from '@/game/art/characters';
import { drawEnemy, type EnemyKind } from '@/game/art/enemies';
import { drawIcon, type IconKind } from '@/game/art/icons';
import { P } from '@/game/art/palette';
import { drawProp, PROPS } from '@/game/art/props';
import { drawMap, paintFloorTile } from '@/game/art/tiles';
import { makeCanvas } from '@/game/art/pixel';

const DIRS: Dir[] = ['down', 'up', 'left', 'right'];
const ICONS: IconKind[] = ['card', 'doc', 'photo', 'note', 'chip', 'terminal', 'folder', 'editor', 'flag', 'lock', 'gear'];
const ENEMIES: EnemyKind[] = ['drone', 'crawler', 'sentry', 'warden'];

const floor = (zone: 'office' | 'lab' | 'archive') => () => {
  const { c, g } = makeCanvas(64, 64);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) paintFloorTile(g, x * 32, y * 32, zone, x + 3, y + 5);
  return c;
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mb-6 border border-[#1e3a66] bg-[#0a1030] p-3">
    <h2 className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-cyan-300">{title}</h2>
    <div className="flex flex-wrap items-end gap-3">{children}</div>
  </section>
);

export default function ArtGallery() {
  return (
    <div className="h-screen overflow-y-auto bg-[#060a1c] p-4 text-[#cfe8ff]" style={{ overflowY: 'auto' }}>
      <h1 className="mb-1 text-lg font-bold tracking-widest text-white">NEXUS ART SHEET</h1>
      <p className="mb-4 text-xs text-[#6b86a8]">Every sprite is drawn procedurally from one palette and one outline pass. Enemies are not used in-game yet.</p>

      <Section title="Characters (3 walk frames x 4 directions)">
        {Object.keys(LOOKS).map((look) => (
          <div key={look} className="border border-[#1e3a66] p-2">
            <div className="mb-1 text-[10px] uppercase text-[#6b86a8]">{look}</div>
            <div className="grid grid-cols-4 gap-1">
              {DIRS.map((d) => Array.from({ length: FRAMES }, (_, f) => <PixelCanvas key={d + f} source={() => drawCharacter(look, d, f)} scale={3} label={`${look} ${d} ${f}`} />))}
            </div>
          </div>
        ))}
      </Section>
      <Section title="Enemies (placeholder art for the combat milestone)">
        {ENEMIES.map((e) => <PixelCanvas key={e} source={() => drawEnemy(e)} scale={e === 'warden' ? 4 : 5} label={e} />)}
      </Section>
      <Section title="Props">
        {Object.keys(PROPS).map((k) => <div key={k} className="bg-[#10193f] p-1"><PixelCanvas source={() => drawProp(k)} scale={2} label={k} /><div className="text-[9px] text-[#6b86a8]">{k}</div></div>)}
      </Section>
      <Section title="Floor tiles: office / lab / archive">
        {(['office', 'lab', 'archive'] as const).map((z) => <PixelCanvas key={z} source={floor(z)} scale={3} label={z} />)}
      </Section>
      <Section title="Icons (16x16)">
        {ICONS.map((i) => <PixelCanvas key={i} source={() => drawIcon(i)} scale={4} label={i} />)}
      </Section>
      <Section title="Palette">
        {Object.entries(P).filter(([, v]) => v.startsWith('#')).map(([k, v]) => <div key={k} className="text-center text-[9px]"><div className="h-8 w-10 border border-black" style={{ background: v }} />{k}</div>)}
      </Section>
      <Section title="Full map (1:1)">
        <div className="max-w-full overflow-auto"><PixelCanvas source={() => drawMap(buildGrid())} scale={1} label="map" /></div>
      </Section>
    </div>
  );
}
