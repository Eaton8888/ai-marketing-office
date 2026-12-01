import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { OfficeTextures } from './textures';

export function LeatherMaterial({
  textures,
  repeat = [1, 1],
  roughness = 0.62,
  color = '#ffffff',
}: {
  textures: OfficeTextures;
  repeat?: [number, number];
  roughness?: number;
  color?: string;
}) {
  const maps = useMemo(() => {
    const color = textures.leather.color.clone();
    const normal = textures.leather.normal.clone();
    for (const map of [color, normal]) {
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(repeat[0], repeat[1]);
      map.needsUpdate = true;
    }
    color.colorSpace = THREE.SRGBColorSpace;
    normal.colorSpace = THREE.NoColorSpace;
    return { color, normal, scale: new THREE.Vector2(0.7, 0.7) };
  }, [textures, repeat[0], repeat[1]]);
  useEffect(
    () => () => {
      maps.color.dispose();
      maps.normal.dispose();
    },
    [maps],
  );
  return <meshStandardMaterial color={color} map={maps.color} normalMap={maps.normal} normalScale={maps.scale} roughness={roughness} metalness={0.05} />;
}
