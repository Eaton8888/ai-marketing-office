import { Component, useEffect, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { OfficeScene } from './scene/OfficeScene';
import { useStore } from './state/store';
import { Drawer } from './ui/panels';
import { MeetingDock, StorageBanner, TopBar } from './ui/chrome';
import { useLowQuality } from './ui/quality';

export function App() {
  const store = useStore();
  const low = useLowQuality(store.state.settings.quality);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') store.closePanel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store]);

  return (
    <div className={store.panel ? 'app with-panel' : 'app'}>
      <div className="stage">
        <WebGLBoundary>
          <Canvas
            key={low ? 'low' : 'high'}
            shadows={!low}
            dpr={low ? [1, 1] : [1, 1.5]}
            camera={{ position: [16.4, 13.6, 17.2], fov: 32, near: 0.1, far: 120 }}
            gl={{ antialias: !low, powerPreference: 'high-performance' }}
            onCreated={({ gl, camera }) => {
              gl.toneMapping = THREE.ACESFilmicToneMapping;
              gl.toneMappingExposure = 1.05;
              gl.outputColorSpace = THREE.SRGBColorSpace;
              gl.shadowMap.type = THREE.PCFSoftShadowMap;
              camera.lookAt(0, 2.2, 0.15);
            }}
          >
            <OfficeScene
              members={store.members}
              low={low}
              gatheringIds={store.gatheringIds}
              onSelectMember={store.openMember}
              onSelectCeo={store.openCeo}
            />
          </Canvas>
        </WebGLBoundary>
      </div>
      <StorageBanner />
      <TopBar low={low} />
      {store.panel ? <Drawer /> : null}
      <MeetingDock />
      {store.toast ? (
        <div className="toast" role="status">
          {store.toast}
        </div>
      ) : null}
    </div>
  );
}

class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="webgl-fallback" role="alert">
          此環境無法顯示 3D。成員、會議與資料功能仍可使用。
        </div>
      );
    }
    return this.props.children;
  }
}
