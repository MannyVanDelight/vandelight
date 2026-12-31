// Tile collision on the z = 0 gameplay plane. 1 world unit = 1 tile.
// Tile (tx, ty) covers x ∈ [tx, tx+1], y ∈ [ty, ty+1]; ty counts up from the bottom.
// Bodies are boxes with x = centre, y = feet, half-width hw, height h.

import { PX } from './tuning.js';

export const EMPTY = 0, SOLID = 1, ONEWAY = 2, HAZARD = 3, BOUNCY = 4, CRUMBLE = 5, CRYSTAL = 6;
const KIND = { ground: SOLID, oneway: ONEWAY, bramble: HAZARD, bouncyCloud: BOUNCY, crumbleCloud: CRUMBLE, crystalWall: CRYSTAL };
// Walls you bump into (cracked crystal is solid until you bump it in the air)
export const isSolid = (k) => k === SOLID || k === CRYSTAL;
// Platforms that only catch you from above
export const isPlatform = (k) => k === ONEWAY || k === BOUNCY || k === CRUMBLE;
const EPS = 1e-4;

export class TileWorld {
  constructor(level) {
    const [w, h] = level.size;
    this.w = w; this.h = h;
    this.grid = new Uint8Array(w * h);
    level.tiles.forEach((row, r) => {
      const ty = h - 1 - r;
      for (let tx = 0; tx < w; tx++) {
        const name = level.legend[row[tx]];
        this.grid[ty * w + tx] = (name && KIND[name]) || EMPTY;
      }
    });
  }
  get(tx, ty) {
    if (tx < 0 || tx >= this.w) return SOLID;      // level edges are walls
    if (ty < 0 || ty >= this.h) return EMPTY;      // pits are open below
    return this.grid[ty * this.w + tx];
  }
  set(tx, ty, k) {
    if (tx >= 0 && tx < this.w && ty >= 0 && ty < this.h) this.grid[ty * this.w + tx] = k;
  }
  // Tiles of a kind inside a box, as [tx, ty] pairs.
  tilesIn(x0, y0, x1, y1, kind) {
    const out = [];
    for (let ty = Math.floor(y0 + EPS); ty <= Math.floor(y1 - EPS); ty++)
      for (let tx = Math.floor(x0 + EPS); tx <= Math.floor(x1 - EPS); tx++)
        if (this.get(tx, ty) === kind) out.push([tx, ty]);
    return out;
  }
  // Is any SOLID tile inside the box?
  boxSolid(x0, y0, x1, y1) {
    for (let ty = Math.floor(y0 + EPS); ty <= Math.floor(y1 - EPS); ty++)
      for (let tx = Math.floor(x0 + EPS); tx <= Math.floor(x1 - EPS); tx++)
        if (isSolid(this.get(tx, ty))) return true;
    return false;
  }
  boxPlatform(x0, y0, x1, y1) {
    for (let ty = Math.floor(y0 + EPS); ty <= Math.floor(y1 - EPS); ty++)
      for (let tx = Math.floor(x0 + EPS); tx <= Math.floor(x1 - EPS); tx++)
        if (isPlatform(this.get(tx, ty))) return true;
    return false;
  }
  boxHas(x0, y0, x1, y1, kind) {
    for (let ty = Math.floor(y0 + EPS); ty <= Math.floor(y1 - EPS); ty++)
      for (let tx = Math.floor(x0 + EPS); tx <= Math.floor(x1 - EPS); tx++)
        if (this.get(tx, ty) === kind) return true;
    return false;
  }
  // Top of the first floor (solid or one-way) at or below y, for the blob shadow.
  floorBelow(x, y) {
    const tx = Math.floor(x);
    for (let ty = Math.min(this.h - 1, Math.floor(y - EPS)); ty >= 0; ty--) {
      const k = this.get(tx, ty);
      if (isSolid(k) || isPlatform(k)) return ty + 1;
    }
    return null;
  }
}

// Dreamy Clouds: the same tiles seen upside down (row ty of the view is row
// h-1-ty of the world). The player runs its normal step against this view while
// gravity is flipped, so standing on a ceiling is just standing on a floor.
export function mirrorView(world) {
  const m = Object.create(world);
  m.get = (tx, ty) => world.get(tx, world.h - 1 - ty);
  m.set = (tx, ty, k) => world.set(tx, world.h - 1 - ty, k);
  return m;
}

// Moves a body one step and resolves collisions.
// opts: { corner: px, ledge: px, dropThrough: bool }
// Returns what happened so the player can react.
export function moveBody(world, b, dt, opts) {
  const res = { wall: 0, landed: false, headBump: false, corrected: false, ledge: false };

  // ---- Horizontal ----
  if (b.vx !== 0) {
    const nx = b.x + b.vx * dt;
    const dir = Math.sign(b.vx);
    // Only the strip swept by the leading edge counts, so a body that ever ends
    // up overlapping a wall can still walk out of it.
    const blockedX = dir > 0
      ? world.boxSolid(b.x + b.hw, b.y, nx + b.hw, b.y + b.h)
      : world.boxSolid(nx - b.hw, b.y, b.x - b.hw, b.y + b.h);
    if (blockedX) {
      // Ledge assist: feet only just below a ledge top → pop up onto it.
      const assist = opts.ledge * PX;
      const top = Math.floor(b.y + EPS) + 1;
      if (assist > 0 && top - b.y <= assist + EPS &&
          !world.boxSolid(nx - b.hw, top, nx + b.hw, top + b.h)) {
        b.y = top; b.x = nx; res.ledge = true;
        if (b.vy < 0) b.vy = 0;
      } else {
        b.x = dir > 0
          ? Math.floor(nx + b.hw - EPS) - b.hw - EPS
          : Math.floor(nx - b.hw + EPS) + 1 + b.hw + EPS;
        b.vx = 0; res.wall = dir;
      }
    } else {
      b.x = nx;
    }
  }

  // ---- Vertical ----
  const ny = b.y + b.vy * dt;
  if (b.vy > 0) {
    if (world.boxSolid(b.x - b.hw, b.y + b.h, b.x + b.hw, ny + b.h)) {
      // Corner correction: try a small sideways nudge before bonking.
      let fixed = false;
      const steps = Math.round(opts.corner);
      for (let d = 1; d <= steps && !fixed; d++) {
        for (const s of [-1, 1]) {
          const tx = b.x + s * d * PX;
          if (!world.boxSolid(tx - b.hw, ny, tx + b.hw, ny + b.h)) {
            b.x = tx; b.y = ny; fixed = true; res.corrected = true; break;
          }
        }
      }
      if (!fixed) {
        b.y = Math.floor(ny + b.h - EPS) - b.h - EPS;
        b.vy = 0; res.headBump = true;
      }
    } else {
      b.y = ny;
    }
  } else if (b.vy < 0) {
    const ty = Math.floor(ny + EPS);
    const top = ty + 1;
    let blocked = world.boxSolid(b.x - b.hw, ny, b.x + b.hw, b.y);
    // One-way platforms only catch you from above.
    if (!blocked && !opts.dropThrough && b.y >= top - EPS && ny < top) {
      blocked = world.boxPlatform(b.x - b.hw, ty, b.x + b.hw, ty + 1);
    }
    if (blocked) {
      b.y = top; b.vy = 0; res.landed = true;
    } else {
      b.y = ny;
    }
  }
  return res;
}

// Standing on something? (feet exactly on a tile top)
export function supported(world, b, dropThrough) {
  const y = Math.round(b.y);
  if (Math.abs(b.y - y) > 0.002) return false;
  const x0 = Math.floor(b.x - b.hw + EPS), x1 = Math.floor(b.x + b.hw - EPS);
  for (let tx = x0; tx <= x1; tx++) {
    const k = world.get(tx, y - 1);
    if (isSolid(k) || (isPlatform(k) && !dropThrough)) return true;
  }
  return false;
}

// Kinds of the tiles directly under the feet.
export function under(world, b) {
  const y = Math.round(b.y) - 1, out = [];
  if (Math.abs(b.y - (y + 1)) > 0.002) return out;
  for (let tx = Math.floor(b.x - b.hw + EPS); tx <= Math.floor(b.x + b.hw - EPS); tx++) out.push([tx, y, world.get(tx, y)]);
  return out;
}

// Wall directly beside the body? -1 left, +1 right, 0 none.
export function wallBeside(world, b) {
  const y0 = b.y + 0.2, y1 = b.y + b.h - 0.2;
  if (world.boxSolid(b.x + b.hw, y0, b.x + b.hw + 0.06, y1)) return 1;
  if (world.boxSolid(b.x - b.hw - 0.06, y0, b.x - b.hw, y1)) return -1;
  return 0;
}
