import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Auditorium } from './seatLayout';
import { noiseTexture, textTexture, washTexture } from './textures';

type Box = { size: [number, number, number]; at: [number, number, number] };

function Boxes({ items, children }: { items: Box[]; children: React.ReactNode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    items.forEach((b, i) => {
      o.position.set(...b.at);
      o.scale.set(...b.size);
      o.updateMatrix();
      ref.current!.setMatrixAt(i, o.matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh key={items.length} ref={ref} args={[undefined, undefined, items.length]} receiveShadow raycast={() => null}>
      <boxGeometry />
      {children}
    </instancedMesh>
  );
}

export function CinemaEnvironment({ auditorium }: { auditorium: Auditorium }) {
  const { room, lighting } = auditorium.config;
  const W = room.width;
  const H = room.height;
  const D = auditorium.depth;
  const half = W / 2;
  const front = -0.4;

  // Walls and ceiling are cut away whenever the camera is outside them.
  const ceiling = useRef<THREE.Group>(null);
  const rear = useRef<THREE.Group>(null);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  useFrame(({ camera }) => {
    if (ceiling.current) ceiling.current.visible = camera.position.y < H - 0.1;
    if (rear.current) rear.current.visible = camera.position.z < D - 0.1;
    if (left.current) left.current.visible = camera.position.x > -half + 0.1;
    if (right.current) right.current.visible = camera.position.x < half - 0.1;
  });

  const parts = useMemo(() => {
    const { rows, aisleCentres, config } = auditorium;
    const platforms: Box[] = [];
    const nosings: Box[] = [];
    const stepLights: Box[] = [];
    rows.forEach((row, i) => {
      const start = row.z - 0.75;
      const end = i < rows.length - 1 ? rows[i + 1].z - 0.75 : D;
      if (row.floorY > 0) platforms.push({ size: [W, row.floorY, end - start], at: [0, row.floorY / 2, (start + end) / 2] });
      if (i > 0) {
        nosings.push({ size: [W, 0.04, 0.06], at: [0, row.floorY + 0.005, start + 0.03] });
        for (const x of [...aisleCentres, -half + 0.9, half - 0.9])
          stepLights.push({ size: [config.layout.aisleWidth * 0.62, 0.025, 0.012], at: [x, row.floorY - 0.04, start - 0.004] });
      }
    });

    const slats: Box[] = [];
    const rearSlats: Box[] = [];
    for (let z = 1.6; z < D - 0.2; z += 0.34) slats.push({ size: [0.07, H - 2.6, 0.13], at: [0, (H - 2.6) / 2 + 1.5, z] });
    for (let x = -half + 0.2; x < half; x += 0.34) rearSlats.push({ size: [0.13, H - 2, 0.07], at: [x, H / 2 + 0.9, D - 0.04] });

    const sconces: [number, number][] = [];
    for (let z = 4.5; z < D - 2; z += 4) {
      const floor = [...rows].reverse().find((r) => r.z - 0.75 <= z)?.floorY ?? 0;
      sconces.push([z, floor + 2.6]);
    }

    const coves: Box[] = [-1, 1].map((s) => ({ size: [0.09, 0.05, D - 2], at: [s * (half - 1.4), H - 0.42, D / 2 + 0.6] }));
    const beams: Box[] = [];
    for (let z = 3.2; z < D; z += 3.4) beams.push({ size: [W, 0.35, 0.3], at: [0, H - 0.18, z] });

    return { platforms, nosings, stepLights, slats, rearSlats, sconces, coves, beams };
  }, [auditorium, W, H, D, half]);

  const carpet = useMemo(() => noiseTexture('#211318', '#5a2c37', [8, 10]), []);
  const wallNoise = useMemo(() => noiseTexture(lighting.wall, '#000000', [6, 3]), [lighting.wall]);
  const wash = useMemo(() => washTexture(lighting.accent), [lighting.accent]);
  const exit = useMemo(() => textTexture('EXIT', '#eafff2', '#0c7a43', 256, 112), []);
  const rowLabels = useMemo(() => auditorium.rows.map((r) => textTexture(r.label, '#f4ead8', null)), [auditorium]);

  const doorZ = [3.2, D - 1.5];
  const rearFloor = auditorium.rows[auditorium.rows.length - 1].floorY;

  const sideWall = (side: -1 | 1) => (
    <group ref={side === -1 ? left : right}>
      <mesh position={[side * (half + 0.1), H / 2, (D + front) / 2]} receiveShadow>
        <boxGeometry args={[0.2, H, D - front]} />
        <meshStandardMaterial map={wallNoise} roughness={0.95} />
      </mesh>
      <group position={[side * (half - 0.05), 0, 0]}>
        <Boxes items={parts.slats}>
          <meshStandardMaterial color="#3a241b" roughness={0.6} />
        </Boxes>
      </group>
      {[1.35, H - 1].map((y) => (
        <mesh key={y} position={[side * (half - 0.1), y, (D + 1.4) / 2]}>
          <boxGeometry args={[0.1, 0.09, D - 1.4]} />
          <meshStandardMaterial color="#b98a4e" metalness={0.75} roughness={0.35} />
        </mesh>
      ))}
      {parts.sconces.map(([z, y]) => (
        <group key={z} position={[side * (half - 0.14), y, z]} rotation={[0, -side * (Math.PI / 2), 0]}>
          <mesh>
            <planeGeometry args={[1.7, 3.4]} />
            <meshBasicMaterial map={wash} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[0.14, 0.42, 0.08]} />
            <meshBasicMaterial color={lighting.accent} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {doorZ.map((z, i) => {
        const y = i === 0 ? 0 : rearFloor;
        return (
          <group key={z} position={[side * (half - 0.13), y, z]} rotation={[0, -side * (Math.PI / 2), 0]}>
            <mesh position={[0, 1.15, 0]}>
              <boxGeometry args={[1.35, 2.3, 0.08]} />
              <meshStandardMaterial color="#18161b" metalness={0.5} roughness={0.45} />
            </mesh>
            <mesh position={[0, 1.05, 0.06]}>
              <boxGeometry args={[1, 0.07, 0.05]} />
              <meshStandardMaterial color="#c9c4bb" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 2.55, 0.06]}>
              <planeGeometry args={[0.7, 0.3]} />
              <meshBasicMaterial map={exit} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (D + front) / 2]} receiveShadow>
        <planeGeometry args={[W, D - front]} />
        <meshStandardMaterial map={carpet} roughness={1} />
      </mesh>
      <Boxes items={parts.platforms}>
        <meshStandardMaterial map={carpet} roughness={1} />
      </Boxes>
      <Boxes items={parts.nosings}>
        <meshStandardMaterial color="#7a5a36" metalness={0.6} roughness={0.45} />
      </Boxes>
      <Boxes items={parts.stepLights}>
        <meshBasicMaterial color={lighting.accent} toneMapped={false} />
      </Boxes>

      {auditorium.rows.map((r, i) =>
        [-1, 1].map((side) => (
          <mesh key={`${r.label}${side}`} position={[side * (auditorium.seatSpan / 2 + 0.42), r.floorY + 0.02, r.z]} rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <planeGeometry args={[0.46, 0.46]} />
            <meshBasicMaterial map={rowLabels[i]} transparent depthWrite={false} />
          </mesh>
        )),
      )}

      {/* screen wall */}
      <mesh position={[0, H / 2, front - 0.1]}>
        <boxGeometry args={[W, H, 0.2]} />
        <meshStandardMaterial color="#0d0a0e" roughness={1} />
      </mesh>

      {sideWall(-1)}
      {sideWall(1)}

      <group ref={rear}>
        <mesh position={[0, H / 2, D + 0.1]}>
          <boxGeometry args={[W, H, 0.2]} />
          <meshStandardMaterial map={wallNoise} roughness={0.95} />
        </mesh>
        <Boxes items={parts.rearSlats}>
          <meshStandardMaterial color="#35211a" roughness={0.6} />
        </Boxes>
        {/* projection port */}
        <mesh position={[0, rearFloor + 3.6, D - 0.1]}>
          <boxGeometry args={[1.2, 0.6, 0.1]} />
          <meshBasicMaterial color="#cfe4ff" toneMapped={false} />
        </mesh>
      </group>

      <group ref={ceiling}>
        <mesh position={[0, H + 0.1, (D + front) / 2]}>
          <boxGeometry args={[W, 0.2, D - front]} />
          <meshStandardMaterial color="#141116" roughness={1} />
        </mesh>
        <Boxes items={parts.beams}>
          <meshStandardMaterial color="#1f1920" roughness={0.85} />
        </Boxes>
        <Boxes items={parts.coves}>
          <meshBasicMaterial color={lighting.accent} toneMapped={false} />
        </Boxes>
      </group>
    </group>
  );
}
