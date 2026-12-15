import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import type { Movie } from '../../types';
import { drawArt, drawTitle } from '../../utils/posterArt';
import type { Auditorium } from './seatLayout';
import { canvasTexture } from './textures';

export function CinemaScreen({ auditorium, movie }: { auditorium: Auditorium; movie: Movie }) {
  const { width, height } = auditorium.config.screen;
  const [, cy] = auditorium.screenCentre;
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => { document.fonts.ready.then(() => setFontsReady(true)); }, []);

  const picture = useMemo(
    () =>
      canvasTexture(1912, 800, (ctx) => {
        drawArt(ctx, 1912, 800, movie, 0, 0.62);
        drawTitle(ctx, 900, 800, movie.title, movie.tagline, 120, 560, 130, 'left');
        // A thin frame-edge guide helps judge what is cut off from a seat.
        ctx.strokeStyle = 'rgba(255,248,236,.35)';
        ctx.lineWidth = 3;
        ctx.strokeRect(34, 30, 1912 - 68, 800 - 60);
      }),
    [movie, fontsReady],
  );
  useEffect(() => () => picture.dispose(), [picture]);

  const speakerSlot = auditorium.config.room.width / 2 - width / 2;

  return (
    <group>
      <mesh position={[0, cy, 0]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={picture} emissiveIntensity={0.92} roughness={0.62} metalness={0.05} />
      </mesh>
      {/* masking frame */}
      {([
        [0, cy + height / 2 + 0.11, width + 0.44, 0.22],
        [0, cy - height / 2 - 0.11, width + 0.44, 0.22],
        [-width / 2 - 0.11, cy, 0.22, height],
        [width / 2 + 0.11, cy, 0.22, height],
      ] as const).map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.02]}>
          <boxGeometry args={[w, h, 0.12]} />
          <meshStandardMaterial color="#08070a" roughness={0.95} />
        </mesh>
      ))}
      {/* soft halo behind the frame */}
      <mesh position={[0, cy, -0.12]}>
        <planeGeometry args={[width + 1.5, height + 1.4]} />
        <meshBasicMaterial color={movie.art.colors[1]} transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* stage and footlights */}
      <mesh position={[0, 0.19, 0.55]} receiveShadow>
        <boxGeometry args={[width + 1.2, 0.38, 1.7]} />
        <meshStandardMaterial color="#17100f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.3, 1.405]}>
        <boxGeometry args={[width + 1, 0.035, 0.01]} />
        <meshBasicMaterial color={auditorium.config.lighting.accent} toneMapped={false} />
      </mesh>
      {/* curtains */}
      {[-1, 1].map((side) =>
        Array.from({ length: Math.max(2, Math.floor(speakerSlot / 0.34)) }, (_, i) => (
          <mesh key={`${side}-${i}`} position={[side * (width / 2 + 0.45 + i * 0.3), auditorium.config.room.height / 2, 0.05 + (i % 2) * 0.09]}>
            <cylinderGeometry args={[0.2, 0.2, auditorium.config.room.height, 12]} />
            <meshStandardMaterial color="#4a0f18" roughness={0.92} />
          </mesh>
        )),
      )}
      <mesh position={[0, auditorium.config.room.height - 0.55, 0.35]}>
        <boxGeometry args={[width + 0.8, 1.1, 0.3]} />
        <meshStandardMaterial color="#3d0c14" roughness={0.9} />
      </mesh>
    </group>
  );
}
