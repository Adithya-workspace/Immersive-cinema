import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { useCinema } from '../../store/cinemaStore';

export const LOOK_LIMITS = {
  yaw: THREE.MathUtils.degToRad(150),
  up: THREE.MathUtils.degToRad(40),
  down: THREE.MathUtils.degToRad(35),
};

/**
 * Head movement from a fixed eye point: drag (mouse or touch) or arrow keys.
 * The camera only ever rotates here; its position is never changed.
 */
export function useLookControls() {
  const element = useThree((s) => s.gl.domElement);
  const invalidate = useThree((s) => s.invalidate);
  const state = useRef({ yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0, baseYaw: 0, basePitch: 0, active: false });

  useEffect(() => {
    let last: { x: number; y: number; id: number } | null = null;
    const turn = (dYaw: number, dPitch: number) => {
      const s = state.current;
      s.targetYaw = THREE.MathUtils.clamp(s.targetYaw + dYaw, -LOOK_LIMITS.yaw, LOOK_LIMITS.yaw);
      s.targetPitch = THREE.MathUtils.clamp(s.targetPitch + dPitch, -LOOK_LIMITS.down, LOOK_LIMITS.up);
      invalidate();
    };
    const down = (e: PointerEvent) => {
      if (!state.current.active) return;
      last = { x: e.clientX, y: e.clientY, id: e.pointerId };
      element.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!last || e.pointerId !== last.id || !state.current.active) return;
      const speed = (e.pointerType === 'touch' ? 2.6 : 2.0) * useCinema.getState().sensitivity;
      // Drag the scene: pulling right turns the head left.
      turn(((e.clientX - last.x) / element.clientWidth) * speed, ((e.clientY - last.y) / element.clientHeight) * speed * 0.7);
      last = { x: e.clientX, y: e.clientY, id: e.pointerId };
    };
    const up = () => (last = null);
    const key = (e: KeyboardEvent) => {
      if (!state.current.active || (e.target as HTMLElement).closest?.('input, select, textarea')) return;
      const step = 0.14 * useCinema.getState().sensitivity;
      const map: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      if (map[e.key]) {
        e.preventDefault();
        turn(...map[e.key]);
      }
    };
    const recentre = () => {
      state.current.targetYaw = state.current.targetPitch = 0;
      invalidate();
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    window.addEventListener('vantage:recentre', recentre);
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
      window.removeEventListener('vantage:recentre', recentre);
    };
  }, [element, invalidate]);

  return useMemo(
    () => ({
      /** Zero the head so that "straight ahead" points at the screen centre. */
      reset(eye: THREE.Vector3, screenCentre: THREE.Vector3) {
        const d = screenCentre.clone().sub(eye).normalize();
        Object.assign(state.current, {
          yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0, active: true,
          baseYaw: Math.atan2(-d.x, -d.z), basePitch: Math.asin(d.y),
        });
      },
      stop() { state.current.active = false; },
      apply(camera: THREE.Camera, delta: number) {
        const s = state.current;
        if (!s.active) return;
        const k = 1 - Math.exp(-delta * 14);
        s.yaw += (s.targetYaw - s.yaw) * k;
        s.pitch += (s.targetPitch - s.pitch) * k;
        camera.rotation.set(s.basePitch + s.pitch, s.baseYaw + s.yaw, 0, 'YXZ');
        if (Math.abs(s.targetYaw - s.yaw) + Math.abs(s.targetPitch - s.pitch) > 0.0005) invalidate();
      },
    }),
    [invalidate],
  );
}
