/**
 * Mutable per-frame data shared between Phaser and React overlays (interaction bubble, minimap).
 * Kept outside React state on purpose: it changes every frame and must not trigger re-renders.
 */
export const anchors = {
  player: { x: 0, y: 0 }, // world coordinates
  bubble: { x: 0, y: 0 }, // screen coordinates above the player's head
  active: false,
};
