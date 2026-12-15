import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitImpl } from 'three-stdlib';
import gsap from 'gsap';
import { useCinema } from '../../store/cinemaStore';
import { bezier, flyInPath, flyOutPath, hopPath, type Path } from './CameraTransitions';
import { useLookControls } from './FirstPersonView';
import { eyePosition, type Auditorium, type Vec3 } from './seatLayout';
import { seatedFov } from './perspective';

export const OVERVIEW_FOV = 42;

export function overviewPose(aud: Auditorium, aspect: number, map: boolean, short = false) {
  const tan = Math.tan(THREE.MathUtils.degToRad(OVERVIEW_FOV) / 2);
  const target = new THREE.Vector3(0, map ? 0 : 0.6, aud.depth * (map ? 0.56 : aspect > 1 ? 0.53 : 0.6));
  const halfW = aud.config.room.width / 2 + 0.2;
  const halfD = aud.depth / 2 + 1;
  // A sideways phone pulls further back so screen and back row both fit.
  const distance = Math.max(halfW / (tan * aspect), (halfD * (map ? 1.3 : aspect > 1 ? 1.2 : 1.04)) / tan) * (short ? 1.3 : 1);
  const dir = map ? new THREE.Vector3(0, 1, 0.001) : new THREE.Vector3(0, 0.82, 0.572);
  return { position: target.clone().addScaledVector(dir.normalize(), distance), target };
}

export function CameraController({ auditorium }: { auditorium: Auditorium }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const view = useCinema((s) => s.view);
  const moving = useCinema((s) => s.moving);
  const orbit = useRef<OrbitImpl>(null);
  const tween = useRef<gsap.core.Tween | null>(null);
  const look = useLookControls();
  const lookPoint = useRef(new THREE.Vector3(0, 0, 8));
  const previous = useRef<string>('');
  const aspect = size.width / size.height;
  // On a short landscape screen the footer is tall relative to the view, so the
  // overview is drawn shifted up to keep the back rows clear of it.
  const shortLandscape = size.height < 560 && size.width > size.height;
  const shift = useRef(0);
  const setShift = (px: number) => {
    shift.current = px;
    if (px > 0.5) camera.setViewOffset(size.width, size.height, 0, px, size.width, size.height);
    else camera.clearViewOffset();
  };

  useEffect(() => {
    const key = view.kind === 'seat' ? `seat:${view.seatId}` : view.kind;
    const first = previous.current === '';
    const was = previous.current;
    const sameView = was === key;
    previous.current = key;

    const seat = view.kind === 'seat' ? auditorium.byId.get(view.seatId) : undefined;
    const pose = overviewPose(auditorium, aspect, view.kind === 'map', shortLandscape);
    const endPos = seat ? new THREE.Vector3(...eyePosition(seat)) : pose.position;
    const endLook = seat ? new THREE.Vector3(...auditorium.screenCentre) : pose.target;
    const endFov = seat ? seatedFov(aspect) : OVERVIEW_FOV;

    const endShift = !seat && shortLandscape ? size.height * 0.12 : 0;

    const settle = () => {
      setShift(endShift);
      camera.position.copy(endPos);
      camera.fov = endFov;
      camera.updateProjectionMatrix();
      lookPoint.current.copy(endLook);
      camera.lookAt(endLook);
      if (seat) look.reset(endPos, endLook);
      else if (orbit.current) {
        orbit.current.target.copy(endLook);
        orbit.current.update();
      }
      useCinema.getState().setMoving(false);
      invalidate();
    };

    const interrupted = useCinema.getState().moving;
    tween.current?.kill();
    // First mount, or only the window size changed: place without animating.
    if (first || sameView) {
      // A resize during a flight finishes the flight straight away.
      if (sameView && seat && !interrupted) {
        camera.fov = endFov;
        camera.updateProjectionMatrix();
        invalidate();
      } else settle();
      return;
    }

    const from = camera.position.toArray() as Vec3;
    const to = endPos.toArray() as Vec3;
    const room = { height: auditorium.config.room.height, halfWidth: auditorium.config.room.width / 2, depth: auditorium.depth };
    const insideRoom = from[1] < room.height - 0.3 && Math.abs(from[0]) < room.halfWidth - 0.3 && from[2] < room.depth - 0.3;
    let path: Path;
    let duration: number;
    if (seat) {
      path = insideRoom ? hopPath(from, to, room) : flyInPath(from, to, room);
      duration = insideRoom ? 2.2 : 3.8;
    } else {
      path = was.startsWith('seat:') ? flyOutPath(from, to, room) : [from, from, to, to];
      duration = was.startsWith('seat:') ? 2.4 : 1.4;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) duration = 0.4;

    // Start from exactly where the viewer is looking now, so nothing snaps.
    const startLook = camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(8).add(camera.position);
    const startFov = camera.fov;
    const startShift = shift.current;
    const proxy = { t: 0 };
    useCinema.getState().setMoving(true);
    look.stop();
    tween.current = gsap.to(proxy, {
      t: 1,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        const t = proxy.t;
        camera.position.set(...bezier(path, t));
        // The gaze arrives before the body does, then settles.
        const g = gsap.parseEase('sine.inOut')(Math.min(1, t * 1.25));
        lookPoint.current.lerpVectors(startLook, endLook, g);
        camera.lookAt(lookPoint.current);
        camera.fov = THREE.MathUtils.lerp(startFov, endFov, t);
        setShift(THREE.MathUtils.lerp(startShift, endShift, t));
        camera.updateProjectionMatrix();
        invalidate();
      },
      onComplete: settle,
    });
  }, [view, auditorium, aspect, shortLandscape]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { tween.current?.kill(); useCinema.getState().setMoving(false); }, []);

  useFrame((_, delta) => {
    if (view.kind === 'seat' && !moving) look.apply(camera, delta);
  });

  return (
    <OrbitControls
      ref={orbit}
      enabled={view.kind !== 'seat' && !moving}
      enablePan={false}
      enableDamping
      dampingFactor={0.12}
      rotateSpeed={0.55}
      minDistance={9}
      maxDistance={90}
      minPolarAngle={view.kind === 'map' ? 0 : 0.35}
      maxPolarAngle={view.kind === 'map' ? 0.001 : 1.15}
      minAzimuthAngle={view.kind === 'map' ? 0 : -0.75}
      maxAzimuthAngle={view.kind === 'map' ? 0 : 0.75}
    />
  );
}
