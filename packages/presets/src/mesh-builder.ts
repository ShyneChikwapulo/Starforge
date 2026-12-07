import type { SolidMesh } from '@starforge/core';
import type { Rgb } from './scale';

/**
 * A small builder for solid meshes: flat-shaded boxes, with room for more shapes. Presets that draw
 * real, lit geometry (the contribution graph's bars) build their mesh with it. Everything is in
 * world units, the same space as particle positions.
 */

type Vec = [number, number, number];

export interface MeshBuilder {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

export function createMeshBuilder(): MeshBuilder {
  return { positions: [], normals: [], colors: [], indices: [] };
}

export function toMesh(b: MeshBuilder): SolidMesh {
  return {
    positions: Float32Array.from(b.positions),
    normals: Float32Array.from(b.normals),
    colors: Float32Array.from(b.colors),
    indices: Uint32Array.from(b.indices),
  };
}

function vertex(b: MeshBuilder, p: Vec, n: Vec, c: Rgb): number {
  b.positions.push(p[0], p[1], p[2]);
  b.normals.push(n[0], n[1], n[2]);
  b.colors.push(c[0], c[1], c[2]);
  return b.positions.length / 3 - 1;
}

/** A triangle wound so that its geometric normal agrees with its vertex normals. */
function triangle(b: MeshBuilder, i: number, j: number, k: number): void {
  const p = b.positions;
  const n = b.normals;
  const ux = p[j * 3]! - p[i * 3]!;
  const uy = p[j * 3 + 1]! - p[i * 3 + 1]!;
  const uz = p[j * 3 + 2]! - p[i * 3 + 2]!;
  const vx = p[k * 3]! - p[i * 3]!;
  const vy = p[k * 3 + 1]! - p[i * 3 + 1]!;
  const vz = p[k * 3 + 2]! - p[i * 3 + 2]!;
  const dot =
    (uy * vz - uz * vy) * (n[i * 3]! + n[j * 3]! + n[k * 3]!) +
    (uz * vx - ux * vz) * (n[i * 3 + 1]! + n[j * 3 + 1]! + n[k * 3 + 1]!) +
    (ux * vy - uy * vx) * (n[i * 3 + 2]! + n[j * 3 + 2]! + n[k * 3 + 2]!);
  if (dot < 0) b.indices.push(i, k, j);
  else b.indices.push(i, j, k);
}

/** An axis-aligned box with flat faces. */
export function addBox(b: MeshBuilder, center: Vec, size: Vec, color: Rgb): void {
  const half: Vec = [size[0] / 2, size[1] / 2, size[2] / 2];
  const faces: { n: Vec; u: Vec; v: Vec }[] = [
    { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
    { n: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
    { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0] },
  ];
  for (const { n, u, v } of faces) {
    const corner = (su: number, sv: number): number =>
      vertex(
        b,
        [
          center[0] + half[0] * (n[0] + su * u[0] + sv * v[0]),
          center[1] + half[1] * (n[1] + su * u[1] + sv * v[1]),
          center[2] + half[2] * (n[2] + su * u[2] + sv * v[2]),
        ],
        n,
        color,
      );
    const a = corner(-1, -1);
    const c = corner(1, -1);
    const d = corner(1, 1);
    const e = corner(-1, 1);
    triangle(b, a, c, d);
    triangle(b, a, d, e);
  }
}

/** Copy a finished mesh, such as a piece of text, into the builder, moved by `at`. */
export function addMesh(b: MeshBuilder, mesh: SolidMesh, at: Vec): void {
  const first = b.positions.length / 3;
  for (let i = 0; i < mesh.positions.length; i += 3) {
    b.positions.push(
      mesh.positions[i]! + at[0],
      mesh.positions[i + 1]! + at[1],
      mesh.positions[i + 2]! + at[2],
    );
  }
  for (const value of mesh.normals) b.normals.push(value);
  for (const value of mesh.colors) b.colors.push(value);
  for (const index of mesh.indices) b.indices.push(first + index);
}
