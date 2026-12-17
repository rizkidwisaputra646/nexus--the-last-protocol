import Phaser from 'phaser';
import type { WorldObjectDef } from '@/types';
import { MAP_H, MAP_W, TILE, WORLD_OBJECTS, buildGrid, wallRects } from '@/data/chapters/world';
import { characterKey, generateTextures } from '../textures';
import { InputManager } from '../systems/input';
import { anchors } from '../systems/anchors';
import { runInteraction } from '../systems/interactions';
import { gameStore, setPlayerPosition, settingsStore } from '@/lib/progression/state';
import { playSfx } from '@/lib/audio/soundEngine';
import { setPrompt, uiStore } from '@/lib/ui/uiStore';
import { keyLabel } from '@/lib/utilities/keys';

interface Interactable {
  def: WorldObjectDef;
  rect: Phaser.Geom.Rectangle;
}

type Dir = 'down' | 'up' | 'left' | 'right';
const SPEED = 130;
const REACH = 30; // px from the object edge (a player hugging the north wall is 28px from desks)
const WALK_CYCLE = [1, 0, 2, 0]; // step, idle, step, idle
const STEP_MS = 130;

/** Subtle light pools: [tint, alpha, scale, offsetY]. Additive and low alpha: no excessive glow. */
const LIGHTS: Record<string, [number, number, number, number]> = {
  workstation_adrian: [0x37d6f0, 0.2, 3.4, 14],
  workstation_lab: [0x5fe39a, 0.17, 3.4, 14],
  workstation_alert: [0xe03a4a, 0.2, 3.4, 14],
  rack: [0x37d6f0, 0.14, 2.6, 0],
  rack_s: [0x37d6f0, 0.12, 1.8, 0],
  wallscreen: [0x3b6fd6, 0.22, 3.2, 12],
  coffee: [0x37d6f0, 0.12, 1.4, -4],
  bench: [0x19b6d8, 0.1, 2.6, -6],
};

function rectDistance(px: number, py: number, r: Phaser.Geom.Rectangle): number {
  const dx = Math.max(r.x - px, 0, px - r.right);
  const dy = Math.max(r.y - py, 0, py - r.bottom);
  return Math.hypot(dx, dy);
}

export class FacilityScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private spot!: Phaser.GameObjects.Image;
  private keys = new InputManager();
  private interactables: Interactable[] = [];
  private doors = new Map<string, { sprite: Phaser.Physics.Arcade.Sprite; light: Phaser.GameObjects.Image }>();
  private marker!: Phaser.GameObjects.Image;
  private facing: Dir = 'down';
  private walkClock = 0;
  private lastStepIdx = -1;
  private lastSavePos = 0;
  private unsub: (() => void) | null = null;
  private lastPrompt: string | null = null;

  constructor() {
    super('FacilityScene');
  }

  create() {
    const grid = buildGrid();
    generateTextures(this, grid);

    this.add.image(0, 0, 'map').setOrigin(0).setDepth(0);
    const W = MAP_W * TILE;
    const H = MAP_H * TILE;
    this.physics.world.setBounds(0, 0, W, H);

    const solids = this.physics.add.staticGroup();
    for (const w of wallRects(grid)) {
      const body = solids.create(w.x + w.w / 2, w.y + w.h / 2, 'px') as Phaser.Physics.Arcade.Sprite;
      body.setDisplaySize(w.w, w.h).setVisible(false).refreshBody();
    }

    const doorGroup = this.physics.add.staticGroup();
    const state = gameStore.get();
    for (const def of WORLD_OBJECTS) {
      const x = def.tx * TILE;
      const y = def.ty * TILE;
      const wpx = def.w * TILE;
      const hpx = def.h * TILE;
      const isDoor = def.interaction?.kind === 'door';

      if (def.npc) {
        const npc = solids.create(x + TILE / 2, y + TILE / 2 + 2, def.texture) as Phaser.Physics.Arcade.Sprite;
        npc.setDepth(y + TILE);
        npc.body!.setSize(14, 10).setOffset(5, 20);
        npc.refreshBody();
        this.tweens.add({ targets: npc, y: npc.y - 1, duration: 900 + (x % 5) * 90, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        if (def.interaction) this.interactables.push({ def, rect: new Phaser.Geom.Rectangle(x, y, wpx, hpx) });
        continue;
      }

      const img = isDoor
        ? (doorGroup.create(x + wpx / 2, y + hpx / 2, def.texture) as Phaser.Physics.Arcade.Sprite)
        : (this.add.image(x + wpx / 2, y + hpx / 2, def.texture) as Phaser.GameObjects.Image);
      img.setDepth(isDoor ? 1 : def.ty === 0 || !def.solid ? 2 : y + hpx);

      let light: Phaser.GameObjects.Image | undefined;
      const cfg = LIGHTS[def.texture];
      if (cfg) light = this.addLight(x + wpx / 2, y + hpx / 2 + cfg[3], cfg[0], cfg[1], cfg[2]);

      if (isDoor) {
        const sprite = img as Phaser.Physics.Arcade.Sprite;
        sprite.setData('texture', def.texture);
        const doorLight = this.addLight(x + wpx / 2, y + hpx / 2, 0xe03a4a, 0.22, 1.5);
        this.doors.set((def.interaction as { doorId: string }).doorId, { sprite, light: doorLight });
      } else if (def.solid) {
        const body = solids.create(x + wpx / 2, y + hpx / 2 + 4, 'px') as Phaser.Physics.Arcade.Sprite;
        body.setDisplaySize(wpx - 2, hpx - 8).setVisible(false).refreshBody();
      }
      if (def.interaction) this.interactables.push({ def, rect: new Phaser.Geom.Rectangle(x, y, wpx, hpx) });
      void light;
    }

    // soft spotlight under the player (reads as a cone of light on the floor)
    this.spot = this.add.image(0, 0, 'glow').setTint(0x8cecfa).setAlpha(0.1).setBlendMode(Phaser.BlendModes.ADD).setScale(1.7, 0.75);

    this.player = this.physics.add.sprite(state.player.x, state.player.y, characterKey('player', 'down', 0));
    this.player.body!.setSize(14, 10).setOffset(5, 20);
    this.player.setCollideWorldBounds(true);
    this.physics.add.collider(this.player, solids);
    this.physics.add.collider(this.player, doorGroup);

    this.marker = this.add.image(0, 0, 'marker').setDepth(9999).setVisible(false);
    this.tweens.add({ targets: this.marker, y: '-=2', duration: 450, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, H);
    cam.startFollow(this.player, true, 0.12, 0.12);
    this.applyZoom();
    this.scale.on('resize', this.applyZoom, this);

    this.keys.attach();
    this.syncDoors();
    this.unsub = gameStore.subscribe(() => this.syncDoors());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanup());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanup());
    uiStore.set((u) => ({ ...u, sceneReady: true }));
  }

  private addLight(x: number, y: number, tint: number, alpha: number, scale: number) {
    const l = this.add
      .image(x, y, 'glow')
      .setTint(tint)
      .setAlpha(alpha)
      .setScale(scale)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5000);
    this.tweens.add({ targets: l, alpha: alpha * 0.7, duration: 1400 + ((x * 7 + y * 3) % 900), yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return l;
  }

  private cleanup() {
    this.keys.detach();
    this.unsub?.();
    this.unsub = null;
    this.scale.off('resize', this.applyZoom, this);
    anchors.active = false;
    setPrompt(null);
    uiStore.set((u) => ({ ...u, sceneReady: false }));
  }

  private applyZoom() {
    // integer zoom keeps pixel art crisp: ~20x11 tiles visible at any resolution
    this.cameras.main.setZoom(Math.max(1, Math.round(this.scale.height / 360)));
  }

  /** Open doors whose id appears in the saved/unlocked list. */
  private syncDoors() {
    const unlocked = gameStore.get().unlockedDoors;
    this.doors.forEach(({ sprite, light }, id) => {
      if (unlocked.includes(id) && sprite.body?.enable) {
        sprite.disableBody(true, false);
        sprite.setTexture(`${sprite.getData('texture')}_open`);
        light.setTint(0x5fe39a).setAlpha(0.16);
      }
    });
  }

  private isOpenDoor(def: WorldObjectDef): boolean {
    const i = def.interaction;
    return !!i && i.kind === 'door' && gameStore.get().unlockedDoors.includes(i.doorId);
  }

  update(time: number, delta: number) {
    const ui = uiStore.get();
    const blocked = ui.overlay !== 'none' || ui.screen !== 'game';
    const cam = this.cameras.main;
    anchors.player.x = this.player.x;
    anchors.player.y = this.player.y;
    anchors.bubble.x = (this.player.x - cam.worldView.x) * cam.zoom;
    anchors.bubble.y = (this.player.y - 20 - cam.worldView.y) * cam.zoom;
    this.spot.setPosition(this.player.x, this.player.y + 10).setDepth(this.player.y + 13);

    if (blocked) {
      this.player.setVelocity(0, 0);
      this.keys.clearPressed();
      this.player.setTexture(characterKey('player', this.facing, 0));
      if (this.lastPrompt !== null) {
        this.lastPrompt = null;
        anchors.active = false;
        setPrompt(null);
        this.marker.setVisible(false);
      }
      return;
    }

    let vx = 0;
    let vy = 0;
    if (this.keys.isDown('left')) vx -= 1;
    if (this.keys.isDown('right')) vx += 1;
    if (this.keys.isDown('up')) vy -= 1;
    if (this.keys.isDown('down')) vy += 1;
    if (vx !== 0 && vy !== 0) {
      vx *= Math.SQRT1_2;
      vy *= Math.SQRT1_2;
    }
    this.player.setVelocity(vx * SPEED, vy * SPEED);
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      this.facing = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down';
      this.walkClock += delta;
      const stepIdx = Math.floor(this.walkClock / STEP_MS);
      if (stepIdx !== this.lastStepIdx) {
        this.lastStepIdx = stepIdx;
        if (WALK_CYCLE[stepIdx % WALK_CYCLE.length] !== 0) playSfx('step');
      }
    } else {
      this.walkClock = 0;
      this.lastStepIdx = -1;
    }
    const frame = moving ? WALK_CYCLE[Math.floor(this.walkClock / STEP_MS) % WALK_CYCLE.length] : 0;
    this.player.setTexture(characterKey('player', this.facing, frame));
    this.player.setDepth(this.player.y + 14);

    const fx = this.player.x;
    const fy = this.player.y + 8;
    let best: Interactable | null = null;
    let bestD = REACH;
    for (const it of this.interactables) {
      if (this.isOpenDoor(it.def)) continue;
      const d = rectDistance(fx, fy, it.rect);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    const label = best ? `[${keyLabel(settingsStore.get().keys.interact)}] ${best.def.prompt}` : null;
    if (label !== this.lastPrompt) {
      this.lastPrompt = label;
      setPrompt(label);
    }
    anchors.active = !!best;
    if (best) this.marker.setVisible(true).setPosition(best.rect.centerX, best.rect.y - 5);
    else this.marker.setVisible(false);

    if (this.keys.consumePress('interact') && best?.def.interaction) {
      if (performance.now() - ui.overlayChangedAt > 200) runInteraction(best.def.interaction);
    }

    if (time - this.lastSavePos > 1500) {
      this.lastSavePos = time;
      setPlayerPosition(this.player.x, this.player.y);
    }
  }
}
