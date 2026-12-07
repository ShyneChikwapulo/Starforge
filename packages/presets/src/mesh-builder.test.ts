import { describe, expect, it } from 'vitest';
import { addBox, addMesh, createMeshBuilder, toMesh } from './mesh-builder';

const box = (() => {
  const b = createMeshBuilder();
  addBox(b, [1, 2, 3], [2, 4, 6], [0.2, 0.4, 0.6]);
  return toMesh(b);
})();

describe('addBox', () => {
  it('makes six faces of four vertices and two triangles each', () => {
    expect(box.positions.length / 3).toBe(24);
    expect(box.indices.length / 3).toBe(12);
  });

  it('fits exactly the box it was given', () => {
    const lows = [Infinity, Infinity, Infinity];
    const highs = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < box.positions.length; i += 3) {
      for (let axis = 0; axis < 3; axis++) {
        lows[axis] = Math.min(lows[axis]!, box.positions[i + axis]!);
        highs[axis] = Math.max(highs[axis]!, box.positions[i + axis]!);
      }
    }
    expect(lows).toEqual([0, 0, 0]);
    expect(highs).toEqual([2, 4, 6]);
  });

  it('gives every vertex a unit normal and the colour it was given', () => {
    for (let i = 0; i < box.normals.length; i += 3) {
      expect(Math.hypot(box.normals[i]!, box.normals[i + 1]!, box.normals[i + 2]!)).toBeCloseTo(
        1,
        5,
      );
      expect(box.colors[i]).toBeCloseTo(0.2, 5);
      expect(box.colors[i + 1]).toBeCloseTo(0.4, 5);
      expect(box.colors[i + 2]).toBeCloseTo(0.6, 5);
    }
  });

  it('winds every triangle so that it faces along its normal', () => {
    const p = box.positions;
    const n = box.normals;
    for (let t = 0; t < box.indices.length; t += 3) {
      const [i, j, k] = [box.indices[t]!, box.indices[t + 1]!, box.indices[t + 2]!];
      const ux = p[j * 3]! - p[i * 3]!;
      const uy = p[j * 3 + 1]! - p[i * 3 + 1]!;
      const uz = p[j * 3 + 2]! - p[i * 3 + 2]!;
      const vx = p[k * 3]! - p[i * 3]!;
      const vy = p[k * 3 + 1]! - p[i * 3 + 1]!;
      const vz = p[k * 3 + 2]! - p[i * 3 + 2]!;
      const facing =
        (uy * vz - uz * vy) * n[i * 3]! +
        (uz * vx - ux * vz) * n[i * 3 + 1]! +
        (ux * vy - uy * vx) * n[i * 3 + 2]!;
      expect(facing).toBeGreaterThan(0);
    }
  });
});

describe('addMesh', () => {
  it('copies a mesh to a new place, keeping its shape, normals and colours', () => {
    const b = createMeshBuilder();
    addBox(b, [0, 0, 0], [1, 1, 1], [1, 0, 0]);
    addMesh(b, box, [10, 0, 0]);
    const mesh = toMesh(b);
    expect(mesh.positions.length / 3).toBe(48);
    expect(mesh.indices.length / 3).toBe(24);
    expect(Math.max(...mesh.indices)).toBe(47);
    expect(mesh.positions[24 * 3]).toBeCloseTo(box.positions[0]! + 10, 5);
    expect(mesh.positions[24 * 3 + 1]).toBeCloseTo(box.positions[1]!, 5);
    expect(mesh.normals[24 * 3]).toBe(box.normals[0]);
    expect(mesh.colors[24 * 3]).toBeCloseTo(box.colors[0]!, 6);
  });
});
