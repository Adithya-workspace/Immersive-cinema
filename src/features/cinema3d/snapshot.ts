import * as THREE from 'three';
import type { RootState } from '@react-three/fiber';
import { eyePosition, type Auditorium } from './seatLayout';

let root: RootState | null = null;
export const registerRenderer = (state: RootState | null) => (root = state);

/** Renders the 3D view from a seat to a JPEG, used by the comparison panel. */
export function seatSnapshot(auditorium: Auditorium, seatId: string): string | null {
  const seat = auditorium.byId.get(seatId);
  if (!root || !seat) return null;
  const { gl, scene, camera: main } = root;
  const canvas = gl.domElement;
  const camera = new THREE.PerspectiveCamera(58, canvas.width / canvas.height, 0.05, 200);
  // Widen until the output crop holds a natural ~86° horizontal field.
  const outAspect = 16 / 10;
  const cropW = Math.min(canvas.width, canvas.height * outAspect);
  const cropH = cropW / outAspect;
  const tanH = Math.tan(THREE.MathUtils.degToRad(86) / 2) * (canvas.width / cropW);
  camera.fov = (2 * Math.atan(tanH / camera.aspect) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  camera.position.set(...eyePosition(seat));
  camera.lookAt(...auditorium.screenCentre);

  gl.render(scene, camera);
  const out = document.createElement('canvas');
  out.width = 480;
  out.height = 300;
  out.getContext('2d')!.drawImage(canvas, (canvas.width - cropW) / 2, (canvas.height - cropH) / 2, cropW, cropH, 0, 0, out.width, out.height);
  const url = out.toDataURL('image/jpeg', 0.85);
  gl.render(scene, main);
  return url;
}
