import { useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import type { Movie, SeatStatus } from '../../types';
import { useCinema } from '../../store/cinemaStore';
import { Audience } from './Audience';
import { CameraController, overviewPose, OVERVIEW_FOV } from './CameraController';
import { CinemaEnvironment } from './CinemaEnvironment';
import { CinemaScreen } from './CinemaScreen';
import { SeatLayout } from './SeatLayout';
import { SightlineGuide } from './SightlineGuide';
import { TheatreLighting } from './TheatreLighting';
import { registerRenderer } from './snapshot';
import type { Auditorium as AuditoriumModel } from './seatLayout';

interface Props {
  auditorium: AuditoriumModel;
  movie: Movie;
  statuses: Record<string, SeatStatus>;
  selected: string[];
  onToggle: (seatId: string) => void;
  onPointer: (x: number, y: number) => void;
  onReady: () => void;
}

function Ready({ onReady }: { onReady: () => void }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    registerRenderer(get());
    const id = requestAnimationFrame(() => requestAnimationFrame(onReady));
    return () => {
      cancelAnimationFrame(id);
      registerRenderer(null);
    };
  }, [get]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function Auditorium(props: Props) {
  const quality = useCinema((s) => s.quality);
  const maxDpr = quality === 'high' ? 2 : quality === 'balanced' ? 1.5 : 1.25;
  const [dprScale, setDprScale] = useState(1);
  const dpr = Math.max(0.75, Math.min(window.devicePixelRatio, maxDpr) * dprScale);
  const start = overviewPose(props.auditorium, window.innerWidth / window.innerHeight, false);

  return (
    <Canvas
      frameloop="demand"
      shadows={quality !== 'low' ? 'percentage' : false}
      dpr={dpr}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ fov: OVERVIEW_FOV, near: 0.05, far: 200, position: start.position }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
      }}
      style={{ touchAction: 'none' }}
      aria-label="Interactive 3D cinema auditorium. Use the Seat map button for a keyboard accessible layout."
    >
      <color attach="background" args={['#08070b']} />
      <PerformanceMonitor onDecline={() => setDprScale((s) => Math.max(0.6, s - 0.15))} flipflops={3} />
      <TheatreLighting auditorium={props.auditorium} movie={props.movie} />
      <CinemaEnvironment auditorium={props.auditorium} />
      <CinemaScreen auditorium={props.auditorium} movie={props.movie} />
      <SeatLayout {...props} />
      <Audience auditorium={props.auditorium} statuses={props.statuses} selected={props.selected} />
      <SightlineGuide auditorium={props.auditorium} selected={props.selected} />
      <CameraController auditorium={props.auditorium} />
      <Ready onReady={props.onReady} />
    </Canvas>
  );
}
