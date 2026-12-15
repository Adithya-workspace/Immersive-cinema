import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import type { SeatStatus } from '../../types';
import { CATEGORY_META, STATE_COLORS } from '../../data/auditoriumConfig';
import { useCinema } from '../../store/cinemaStore';
import { seatGeometries } from './CinemaSeat';
import { isRecliner, type Auditorium } from './seatLayout';
import { canvasTexture } from './textures';

interface Props {
  auditorium: Auditorium;
  statuses: Record<string, SeatStatus>;
  selected: string[];
  onToggle: (seatId: string) => void;
  onPointer: (x: number, y: number) => void;
}

const noRaycast = () => null;
const tmp = new THREE.Object3D();
const color = new THREE.Color();

export function SeatLayout({ auditorium, statuses, selected, onToggle, onPointer }: Props) {
  const quality = useCinema((s) => s.quality);
  const hovered = useCinema((s) => s.hovered);
  const view = useCinema((s) => s.view);
  const invalidate = useThree((s) => s.invalidate);

  const groups = useMemo(
    () =>
      (['classic', 'recliner'] as const).map((style) => ({
        style,
        seats: auditorium.seats.filter((s) => isRecliner(s) === (style === 'recliner')),
        geometry: seatGeometries(style, quality === 'high' ? 3 : quality === 'balanced' ? 2 : 1),
      })),
    [auditorium, quality],
  );
  useEffect(() => () => groups.forEach((g) => { g.geometry.upholstery.dispose(); g.geometry.frame.dispose(); }), [groups]);

  const upholstery = useRef<(THREE.InstancedMesh | null)[]>([]);
  const frames = useRef<(THREE.InstancedMesh | null)[]>([]);
  const hits = useRef<THREE.InstancedMesh>(null);
  const marks = useRef<THREE.InstancedMesh>(null);
  const rings = useRef<THREE.InstancedMesh>(null);
  const lift = useRef(new Map<string, number>());
  const tint = useRef(new Map<string, THREE.Color>());
  const settled = useRef(false);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const inSeatView = view.kind === 'seat';

  const targetColor = (id: string, category: keyof typeof CATEGORY_META) => {
    const status = statuses[id] ?? 'available';
    if (selectedSet.has(id)) return color.set(STATE_COLORS.selected);
    if (status === 'occupied') return color.set(STATE_COLORS.occupied);
    if (status === 'unavailable') return color.set(STATE_COLORS.unavailable);
    color.set(CATEGORY_META[category].color);
    return hovered === id ? color.lerp(new THREE.Color('#ffffff'), 0.4) : color;
  };

  // Static placement of hit volumes and unavailable markers.
  useLayoutEffect(() => {
    auditorium.seats.forEach((s, i) => {
      tmp.position.set(s.x, s.floorY + 0.65, s.z + 0.05);
      tmp.rotation.set(0, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      hits.current!.setMatrixAt(i, tmp.matrix);
    });
    hits.current!.instanceMatrix.needsUpdate = true;
    hits.current!.computeBoundingSphere();
  }, [auditorium]);

  // A cross above seats that cannot be booked, so state does not rely on colour alone.
  const blocked = auditorium.seats.filter((s) => (statuses[s.id] ?? 'available') !== 'available');
  useLayoutEffect(() => {
    blocked.forEach((s, i) => {
      // Above the headrest, so the overview (which looks from behind) can see it.
      tmp.position.set(s.x, s.floorY + 1.25, s.z + 0.3);
      tmp.rotation.set(-0.95, 0, 0);
      const size = statuses[s.id] === 'occupied' ? 0.3 : 0.36;
      tmp.scale.set(size, size, 1);
      tmp.updateMatrix();
      marks.current!.setMatrixAt(i, tmp.matrix);
    });
    marks.current!.count = blocked.length;
    marks.current!.instanceMatrix.needsUpdate = true;
  });

  useLayoutEffect(() => {
    settled.current = false;
    invalidate();
  }, [statuses, selected, hovered, groups, invalidate]);

  useFrame((_, delta) => {
    if (settled.current) return;
    let busy = false;
    const k = Math.min(1, delta * 12);
    groups.forEach((group, g) => {
      const up = upholstery.current[g];
      const frame = frames.current[g];
      if (!up || !frame) return;
      group.seats.forEach((s, i) => {
        const isSelected = selectedSet.has(s.id);
        const wantLift = isSelected ? 0.07 : hovered === s.id ? 0.035 : 0;
        const y = THREE.MathUtils.lerp(lift.current.get(s.id) ?? 0, wantLift, k);
        lift.current.set(s.id, y);
        const want = targetColor(s.id, s.category);
        let current = tint.current.get(s.id);
        if (!current) tint.current.set(s.id, (current = want.clone()));
        current.lerp(want, k);
        if (Math.abs(y - wantLift) > 0.001 || Math.abs(current.r - want.r) + Math.abs(current.g - want.g) + Math.abs(current.b - want.b) > 0.004) busy = true;
        tmp.position.set(s.x, s.floorY + y, s.z);
        tmp.rotation.set(0, 0, 0);
        tmp.scale.set(1, 1, 1);
        tmp.updateMatrix();
        up.setMatrixAt(i, tmp.matrix);
        frame.setMatrixAt(i, tmp.matrix);
        up.setColorAt(i, current);
      });
      up.instanceMatrix.needsUpdate = frame.instanceMatrix.needsUpdate = true;
      if (up.instanceColor) up.instanceColor.needsUpdate = true;
      up.computeBoundingSphere();
      frame.computeBoundingSphere();
    });

    // Glowing floor ring under every selected seat.
    const ringMesh = rings.current!;
    selected.forEach((id, i) => {
      const s = auditorium.byId.get(id);
      if (!s) return;
      tmp.position.set(s.x, s.floorY + 0.015, s.z - 0.05);
      tmp.rotation.set(-Math.PI / 2, 0, 0);
      tmp.scale.set(1, 1, 1);
      tmp.updateMatrix();
      ringMesh.setMatrixAt(i, tmp.matrix);
    });
    ringMesh.count = selected.length;
    ringMesh.instanceMatrix.needsUpdate = true;
    settled.current = !busy;
  });

  const seatAt = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    e.instanceId === undefined ? undefined : auditorium.seats[e.instanceId];

  const hover = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (inSeatView || e.pointerType === 'touch') return;
    const seat = seatAt(e);
    if (!seat) return;
    onPointer(e.nativeEvent.clientX, e.nativeEvent.clientY);
    useCinema.getState().setHovered(seat.id);
    document.body.style.cursor = (statuses[seat.id] ?? 'available') === 'available' ? 'pointer' : 'not-allowed';
  };
  const leave = () => {
    useCinema.getState().setHovered(null);
    document.body.style.cursor = '';
  };
  useEffect(() => () => { document.body.style.cursor = ''; }, []);

  const cross = useMemo(
    () =>
      canvasTexture(64, 64, (c) => {
        c.strokeStyle = '#d9d4c7';
        c.lineWidth = 9;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(14, 14); c.lineTo(50, 50); c.moveTo(50, 14); c.lineTo(14, 50);
        c.stroke();
      }),
    [],
  );

  return (
    <group>
      {groups.map((group, g) => (
        <group key={`${auditorium.config.id}-${group.style}-${quality}`}>
          <instancedMesh ref={(m) => void (upholstery.current[g] = m)} args={[group.geometry.upholstery, undefined, group.seats.length]} castShadow receiveShadow raycast={noRaycast}>
            <meshStandardMaterial roughness={0.78} metalness={0.02} />
          </instancedMesh>
          <instancedMesh ref={(m) => void (frames.current[g] = m)} args={[group.geometry.frame, undefined, group.seats.length]} castShadow receiveShadow raycast={noRaycast}>
            <meshStandardMaterial color="#1b191d" roughness={0.42} metalness={0.45} />
          </instancedMesh>
        </group>
      ))}

      <instancedMesh
        key={`hit-${auditorium.config.id}`}
        ref={hits}
        args={[undefined, undefined, auditorium.seats.length]}
        onPointerMove={hover}
        onPointerOut={leave}
        onClick={(e) => {
          e.stopPropagation();
          if (inSeatView || e.delta > 6) return; // a drag is a camera move, not a pick
          const seat = seatAt(e);
          if (seat) onToggle(seat.id);
        }}
      >
        <boxGeometry args={[0.64, 1.05, 0.66]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </instancedMesh>

      <instancedMesh key={`x-${auditorium.config.id}`} ref={marks} args={[undefined, undefined, auditorium.seats.length]} raycast={noRaycast} frustumCulled={false} visible={!inSeatView}>
        <planeGeometry />
        <meshBasicMaterial map={cross} transparent opacity={0.8} depthWrite={false} />
      </instancedMesh>

      <instancedMesh key={`ring-${auditorium.config.id}`} ref={rings} args={[undefined, undefined, 24]} raycast={noRaycast} frustumCulled={false}>
        <ringGeometry args={[0.36, 0.43, 32]} />
        <meshBasicMaterial color={STATE_COLORS.selected} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
