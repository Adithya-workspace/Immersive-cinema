import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { Movie } from '../../types';
import { useCinema } from '../../store/cinemaStore';
import type { Auditorium } from './seatLayout';

export function TheatreLighting({ auditorium, movie }: { auditorium: Auditorium; movie: Movie }) {
  const quality = useCinema((s) => s.quality);
  const { lighting, screen, room } = auditorium.config;
  const { gl, invalidate } = useThree();
  useMemo(() => RectAreaLightUniformsLib.init(), []);

  // Geometry is static, so shadows are rendered once rather than every frame.
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, auditorium, quality, invalidate]);

  const D = auditorium.depth;
  const shadowSize = quality === 'high' ? 2048 : 1024;

  return (
    <>
      <ambientLight intensity={lighting.ambient * 1.7} color="#b9aecb" />
      <hemisphereLight args={['#8d86b5', '#2a1510', 0.8]} />
      <rectAreaLight
        position={[0, auditorium.screenCentre[1], 0.2]}
        width={screen.width}
        height={screen.height}
        intensity={lighting.screenGlow}
        color={movie.art.colors[2]}
        rotation={[0, Math.PI, 0]}
      />
      <directionalLight
        key={quality}
        position={[5, room.height + 4, D * 0.35]}
        intensity={1.35}
        color="#ffe2bd"
        castShadow={quality !== 'low'}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
      />
      {[0.35, 0.72].flatMap((f) =>
        [-1, 1].map((side) => (
          <pointLight key={`${f}${side}`} position={[side * (room.width / 2 - 1), 5, D * f]} intensity={9} distance={11} decay={2} color={lighting.accent} />
        )),
      )}
    </>
  );
}
