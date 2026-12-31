/**
 * Deterministic, loop-exact choreography for the six Moves tutorial videos.
 * Every function maps u ∈ [0, 1] to rigid-body poses with exact loop continuity
 * (identical transform matrices at u=0 and u=1) and provably non-intersecting cards.
 *
 * Conventions:
 * - Packets (Charlier, Sybil): cards lie flat, stacked along local Z, group rotated by rx = -π/2
 *   so local Z points along world +Y (vertical stack). Card slab thickness = 0.0063, pitch = 0.0065.
 * - Isolations: 51-card block + 1 isolated card share a common parent frame where cards lie in XY
 *   and stack along local Z. The isolated card slides along +Y clear of the block before any
 *   rotation, and gains extra +Z clearance before spinning.
 */

export function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

export function sstep(a: number, b: number, x: number) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/** Smooth 0→1→0 window with exact 1 plateau on [up1, down0]. */
export function window01(u: number, up0: number, up1: number, down0: number, down1: number) {
  return sstep(up0, up1, u) * (1 - sstep(down0, down1, u));
}

export const PACKET_PITCH = 0.0065;
export const CARD_SLAB = 0.0063; // CARD_T (0.0058) + 2 * 0.00025 face offsets

export type PacketPose = {
  startIndex: number;
  count: number;
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
};

export function packetHalfHeight(count: number) {
  return ((count - 1) * PACKET_PITCH + CARD_SLAB) / 2;
}

/**
 * Charlier Cut: two 26-card packets. Upper packet lifts straight up until completely clear of the
 * lower packet, then swings forward/left in an arc above it and returns overhead to reseat flush.
 */
export function charlierPackets(uRaw: number): PacketPose[] {
  const u = clamp01(uRaw);
  const lift = window01(u, 0.04, 0.2, 0.78, 0.96);
  const swing = window01(u, 0.22, 0.4, 0.56, 0.74); // strictly inside lift==1 plateau [0.2, 0.78]
  const lowerTurn = window01(u, 0.1, 0.28, 0.68, 0.88);

  const h = packetHalfHeight(26);
  const baseY = -(h + 0.006);
  const topY = h + 0.006;

  return [
    {
      startIndex: 0,
      count: 26,
      x: 0,
      y: baseY,
      z: 0,
      rx: -Math.PI / 2 + lowerTurn * 0.12,
      ry: 0,
      rz: lowerTurn * 0.18,
    },
    {
      startIndex: 26,
      count: 26,
      x: -swing * 1.65,
      y: topY + lift * 1.9,
      z: swing * 0.35,
      rx: -Math.PI / 2 + lift * 0.14 + swing * 0.12,
      ry: swing * 0.25,
      rz: -swing * 0.85,
    },
  ];
}

/**
 * Sybil Cut: three packets (18 + 17 + 17 = 52). Packets fan vertically into three well-separated
 * altitude bands first; horizontal orbit runs ONLY while vertical spread is at its exact 1 plateau.
 */
export function sybilPackets(uRaw: number): PacketPose[] {
  const u = clamp01(uRaw);
  const spread = window01(u, 0.04, 0.2, 0.8, 0.96);
  const orbit = window01(u, 0.24, 0.4, 0.6, 0.76); // strictly inside spread==1 plateau [0.2, 0.8]

  const counts = [18, 17, 17];
  const starts = [0, 18, 35];
  const bandY = [-1.65, 0, 1.65];
  const h18 = packetHalfHeight(18);
  const h17 = packetHalfHeight(17);
  const baseStackOffsets = [-(h18 + h17 + 0.006), 0, h17 + h18 + 0.006];
  const phases = [0, (Math.PI * 2) / 3, (4 * Math.PI) / 3];
  const radii = [1.05, 0.72, 1.05];

  return counts.map((count, i) => {
    const angle = orbit * Math.PI * 2 + phases[i] * orbit;
    const r = radii[i] * orbit;
    const yBand = baseStackOffsets[i] * (1 - spread) + bandY[i] * spread;
    const tiltAmp = spread * 0.14;
    return {
      startIndex: starts[i],
      count,
      x: Math.cos(angle) * r * orbit,
      y: yBand + Math.sin(angle + phases[i]) * 0.1 * orbit,
      z: Math.sin(angle) * r * orbit,
      rx: -Math.PI / 2 + tiltAmp * Math.cos(angle),
      ry: tiltAmp * 0.5 * Math.sin(angle),
      rz: (i - 1) * 0.14 * orbit,
    };
  });
}

export type IsolationPose = {
  isoX: number;
  isoY: number;
  isoZ: number;
  isoRx: number;
  isoRy: number;
  isoRz: number;
};

/** Z center of the 52nd card sitting flush on top of a 51-card block stacked at PACKET_PITCH. */
export const ISOLATION_SLOT_Z = 25 * PACKET_PITCH + 0.0072;

/**
 * Card Isolation: isolated card slides straight up (+Y, parallel to its plane) out of the deck.
 * Only once fully clear (lift == 1 plateau) does it gain extra Z separation and rotate 360° about
 * its long axis, showing front then back, before sliding cleanly back into the deck.
 */
export function isolationPose(uRaw: number): IsolationPose {
  const u = clamp01(uRaw);
  const lift = window01(u, 0.04, 0.22, 0.8, 0.96); // plateau [0.22, 0.8]
  const zClear = window01(u, 0.23, 0.3, 0.72, 0.79); // strictly inside lift==1 plateau
  const spinWindow = window01(u, 0.28, 0.32, 0.7, 0.74); // strictly inside lift==1 plateau
  const spin = sstep(0.28, 0.74, u) * Math.PI * 2;

  return {
    isoX: 0,
    isoY: lift * 2.35,
    isoZ: ISOLATION_SLOT_Z + zClear * 0.55,
    isoRx: -spinWindow * 0.2,
    isoRy: spin,
    isoRz: 0,
  };
}

/**
 * Orbital Isolation: card slides straight out of the deck along +Y, then (once lift == 1) traces a
 * closed 3D loop above and in front of the squared deck before returning to its exact seat.
 */
export function orbitIsolationPose(uRaw: number): IsolationPose {
  const u = clamp01(uRaw);
  const lift = window01(u, 0.04, 0.22, 0.8, 0.96); // plateau [0.22, 0.8]
  const fly = window01(u, 0.26, 0.34, 0.66, 0.74); // strictly inside lift==1 plateau
  const theta = sstep(0.26, 0.74, u) * Math.PI * 2;

  return {
    isoX: fly * Math.sin(theta) * 1.2,
    isoY: lift * 2.55 + fly * (Math.cos(theta) - 1) * 0.32,
    isoZ: ISOLATION_SLOT_Z + lift * 0.75 + fly * (1 - Math.cos(theta)) * 0.28,
    isoRx: fly * Math.sin(theta) * 0.36,
    isoRy: fly * Math.sin(theta) * 0.55,
    isoRz: fly * (Math.cos(theta) - 1) * 0.28,
  };
}

/**
 * Fan spread for Thumb Fan & Pressure Fan (pure Z rotation + monotonic Z pitch > slab -> zero intersections).
 */
export function fanSpreadCards(
  setCard: (i: number, x: number, y: number, z: number, rx: number, ry: number, rz: number) => void,
  commit: () => void,
  arcRad: number,
  fanAmt: number,
  pivotY = -0.88,
  pivotOffset = 1.76 * 0.42,
) {
  for (let i = 0; i < 52; i++) {
    const uNorm = (i / 51) * 2 - 1;
    const sweep = uNorm * arcRad * 0.5;
    const fanRotZ = -sweep;
    const fx = -pivotOffset * Math.sin(fanRotZ);
    const fy = pivotY + pivotOffset * Math.cos(fanRotZ);
    const stackZ = (i - 25.5) * 0.0065;
    const fanZ = (i - 25.5) * 0.0086;
    const x = fx * fanAmt;
    const y = -0.08 * (1 - fanAmt) + fy * fanAmt;
    const z = stackZ * (1 - fanAmt) + fanZ * fanAmt;
    setCard(i, x, y, z, 0, 0, fanRotZ * fanAmt);
  }
  commit();
}
