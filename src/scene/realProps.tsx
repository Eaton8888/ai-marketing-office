import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const FILES = {
  chair: 'chair.glb',
  desk: 'desk.glb',
  sofa: 'sofa.glb',
  table: 'table.glb',
  plant: 'plant.glb',
  lamp: 'lamp.glb',
  shelf: 'shelf.glb',
  screen: 'screen.glb',
  ottoman: 'ottoman.glb',
  rack: 'rack.glb',
} as const;

export type PropName = keyof typeof FILES;

function modelUrl(name: PropName): string {
  return `${import.meta.env.BASE_URL}models/${FILES[name]}`;
}

function fittedClone(source: THREE.Object3D, height: number, maxWidth: number | undefined, tint: string, low: boolean): THREE.Object3D {
  const inner = source.clone(true);
  const tintColor = new THREE.Color(tint);
  inner.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = !low;
    mesh.receiveShadow = !low;
    const sourceMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = sourceMats.map((material) => {
      const cloned = material.clone() as THREE.MeshStandardMaterial;
      if (cloned.color) cloned.color.multiply(tintColor);
      cloned.roughness = Math.max(cloned.roughness ?? 0.6, 0.45);
      return cloned;
    });
    mesh.material = Array.isArray(mesh.material) ? next : next[0];
  });
  const raw = new THREE.Box3().setFromObject(inner);
  const size = raw.getSize(new THREE.Vector3());
  let scale = height / Math.max(size.y, 0.001);
  if (maxWidth && size.x * scale > maxWidth) scale = maxWidth / size.x;
  inner.scale.setScalar(scale);
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const center = box.getCenter(new THREE.Vector3());
  inner.position.set(-center.x, -box.min.y, -center.z);
  return inner;
}

export function Prop({
  name,
  height,
  maxWidth,
  tint = '#ffffff',
  low = false,
}: {
  name: PropName;
  height: number;
  maxWidth?: number;
  tint?: string;
  low?: boolean;
}) {
  const gltf = useGLTF(modelUrl(name));
  const object = useMemo(() => fittedClone(gltf.scene, height, maxWidth, tint, low), [gltf.scene, height, maxWidth, tint, low]);
  return <primitive object={object} />;
}

for (const file of Object.values(FILES)) {
  useGLTF.preload(`${import.meta.env.BASE_URL}models/${file}`);
}
