import { Line } from '@react-three/drei';
import { useCinema } from '../../store/cinemaStore';
import { eyePosition, type Auditorium } from './seatLayout';

/** Dashed lines from a seat's eye point to the screen, shown in the overview. */
export function SightlineGuide({ auditorium, selected }: { auditorium: Auditorium; selected: string[] }) {
  const view = useCinema((s) => s.view);
  const hovered = useCinema((s) => s.hovered);
  if (view.kind === 'seat') return null;
  const seat = auditorium.byId.get(hovered ?? selected[selected.length - 1] ?? '');
  if (!seat) return null;
  const eye = eyePosition(seat);
  const { width, height, bottom } = auditorium.config.screen;
  const corners: [number, number, number][] = [
    [-width / 2, bottom, 0], [width / 2, bottom, 0], [width / 2, bottom + height, 0], [-width / 2, bottom + height, 0],
  ];
  return (
    <group>
      {corners.map((c, i) => (
        <Line key={i} points={[eye, c]} color="#ffc24d" lineWidth={1} transparent opacity={0.3} dashed dashSize={0.3} gapSize={0.18} />
      ))}
      <Line points={[eye, auditorium.screenCentre]} color="#ffe3a6" lineWidth={1.6} transparent opacity={0.85} />
      <mesh position={eye}>
        <sphereGeometry args={[0.08, 12, 12]} />
        <meshBasicMaterial color="#ffe3a6" toneMapped={false} />
      </mesh>
    </group>
  );
}
