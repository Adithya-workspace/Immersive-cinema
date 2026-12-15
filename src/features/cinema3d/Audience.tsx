import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import type { SeatStatus } from '../../types';
import { useCinema } from '../../store/cinemaStore';
import { HEAD } from './ScreenVisibility';
import type { Auditorium } from './seatLayout';

/**
 * Seated silhouettes, shown from a seat view. By default only sample-occupied
 * seats are filled; "full house" fills every seat ahead, which is exactly the
 * case the visibility percentage models.
 */
export function Audience({ auditorium, statuses, selected }: { auditorium: Auditorium; statuses: Record<string, SeatStatus>; selected: string[] }) {
  const view = useCinema((s) => s.view);
  const fullHouse = useCinema((s) => s.fullHouse);
  const heads = useRef<THREE.InstancedMesh>(null);
  const bodies = useRef<THREE.InstancedMesh>(null);
  const viewer = view.kind === 'seat' ? auditorium.byId.get(view.seatId) : undefined;

  useLayoutEffect(() => {
    if (!viewer || !heads.current || !bodies.current) return;
    const people = auditorium.seats.filter((s) => {
      if (s.id === viewer.id) return false;
      // Never seat anyone close enough to fill the lens.
      if (Math.abs(s.x - viewer.x) < 1 && s.row === viewer.row) return false;
      return (fullHouse && s.z < viewer.z) || (statuses[s.id] === 'occupied' && !selected.includes(s.id));
    });
    const o = new THREE.Object3D();
    people.forEach((s, i) => {
      o.position.set(s.x, s.floorY + HEAD.height, s.z + HEAD.zOffset);
      o.scale.set(0.9, 1.05, 0.95);
      o.updateMatrix();
      heads.current!.setMatrixAt(i, o.matrix);
      o.position.set(s.x, s.floorY + 0.83, s.z + 0.08);
      o.scale.set(1.45, 1, 0.8);
      o.updateMatrix();
      bodies.current!.setMatrixAt(i, o.matrix);
    });
    for (const mesh of [heads.current, bodies.current]) {
      mesh.count = people.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [auditorium, viewer, fullHouse, statuses, selected]);

  return (
    <group visible={!!viewer} key={auditorium.config.id}>
      <instancedMesh ref={heads} args={[undefined, undefined, auditorium.seats.length]} raycast={() => null}>
        <sphereGeometry args={[HEAD.radius, 16, 12]} />
        <meshStandardMaterial color="#19141a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={bodies} args={[undefined, undefined, auditorium.seats.length]} raycast={() => null}>
        <capsuleGeometry args={[0.15, 0.22, 4, 12]} />
        <meshStandardMaterial color="#1f1a22" roughness={0.9} />
      </instancedMesh>
    </group>
  );
}
