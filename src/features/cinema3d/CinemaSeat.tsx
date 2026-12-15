import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/*
 * Cinema chair geometry. Every chair is assembled from rounded parts, merged
 * into two meshes per style (upholstery and frame) so the whole auditorium
 * renders as a handful of instanced draw calls.
 *
 * Local space: origin on the floor under the seat, the chair faces -z.
 */

type Part = {
  size: [number, number, number];
  at: [number, number, number];
  radius?: number;
  tilt?: number; // rotation about x; positive leans the top away from the screen
};

function build(parts: Part[], segments: number) {
  const geometries = parts.map(({ size, at, radius = 0.03, tilt = 0 }) => {
    const g = new RoundedBoxGeometry(...size, segments, Math.min(radius, Math.min(...size) / 2 - 0.001));
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(tilt));
    g.translate(...at);
    return g;
  });
  const merged = mergeGeometries(geometries, false)!;
  geometries.forEach((g) => g.dispose());
  return merged;
}

export function seatGeometries(style: 'classic' | 'recliner', segments: number) {
  if (style === 'classic') {
    return {
      upholstery: build(
        [
          { size: [0.5, 0.15, 0.5], at: [0, 0.45, -0.01], radius: 0.065 },               // cushion
          { size: [0.52, 0.64, 0.13], at: [0, 0.81, 0.27], radius: 0.06, tilt: 0.1 },    // backrest
          { size: [0.4, 0.17, 0.09], at: [0, 1.09, 0.27], radius: 0.04, tilt: 0.1 },     // headrest
          { size: [0.36, 0.22, 0.06], at: [0, 0.68, 0.19], radius: 0.028, tilt: 0.1 },   // lumbar pad
        ],
        segments,
      ),
      frame: build(
        [
          { size: [0.34, 0.34, 0.34], at: [0, 0.19, 0.03], radius: 0.04 },               // pedestal
          { size: [0.56, 0.05, 0.52], at: [0, 0.355, 0.02], radius: 0.02 },              // seat base
          ...[-0.3, 0.3].flatMap((x): Part[] => [
            { size: [0.085, 0.06, 0.48], at: [x, 0.655, 0.03], radius: 0.028 },          // armrest
            { size: [0.05, 0.6, 0.3], at: [x, 0.33, 0.09], radius: 0.02 },               // side panel
          ]),
        ],
        segments,
      ),
    };
  }
  return {
    upholstery: build(
      [
        { size: [0.5, 0.19, 0.58], at: [0, 0.45, -0.03], radius: 0.085 },
        { size: [0.53, 0.66, 0.18], at: [0, 0.78, 0.31], radius: 0.085, tilt: 0.2 },
        { size: [0.42, 0.19, 0.13], at: [0, 1.06, 0.34], radius: 0.06, tilt: 0.2 },
        { size: [0.48, 0.1, 0.25], at: [0, 0.34, -0.45], radius: 0.045, tilt: -0.35 },   // footrest
      ],
      segments,
    ),
    frame: build(
      [
        { size: [0.46, 0.32, 0.48], at: [0, 0.18, 0.04], radius: 0.05 },
        ...[-0.305, 0.305].flatMap((x): Part[] => [
          { size: [0.11, 0.2, 0.66], at: [x, 0.56, 0.02], radius: 0.05 },
          { size: [0.09, 0.46, 0.56], at: [x, 0.25, 0.04], radius: 0.03 },
        ]),
      ],
      segments,
    ),
  };
}
