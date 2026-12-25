import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

interface DoomModelViewerProps {
  isAnalyzing?: boolean;
  onClick?: () => void;
}

export const DoomModelViewer: React.FC<DoomModelViewerProps> = ({
  isAnalyzing = false,
  onClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const analyzingRef = useRef(isAnalyzing);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    analyzingRef.current = isAnalyzing;
  }, [isAnalyzing]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let disposed = false;
    let frameId = 0;
    let pointerX = 0;
    let pointerY = 0;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    camera.position.set(0, 1.15, 6.3);
    camera.lookAt(0, 0.85, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setStatus('error');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x000000, 0);

    scene.add(new THREE.HemisphereLight(0xbfefff, 0x07111a, 2.2));

    const keyLight = new THREE.DirectionalLight(0xcafcff, 4.5);
    keyLight.position.set(-3, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x25d9c2, 3.2);
    rimLight.position.set(4, 2, -3);
    scene.add(rimLight);

    const greenLight = new THREE.PointLight(0x42ff9a, 4.5, 3);
    greenLight.position.set(1.1, 1.15, 0.5);
    scene.add(greenLight);

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0x62ffae,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.visible = false;
    scene.add(glow);

    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 24),
      new THREE.MeshBasicMaterial({
        color: 0x20c984,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.add(aura);

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    let head: THREE.Object3D | undefined;
    let spine: THREE.Object3D | undefined;
    let rightArm: THREE.Object3D | undefined;
    let rightForeArm: THREE.Object3D | undefined;
    let rightHand: THREE.Object3D | undefined;

    const baseHead = new THREE.Quaternion();
    const baseSpine = new THREE.Quaternion();
    const baseRightArm = new THREE.Quaternion();
    const baseRightForeArm = new THREE.Quaternion();

    new GLTFLoader().load(
      '/models/victor_von_doom.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;

        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const scale = 2.65 / Math.max(size.y, size.x, size.z);
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -bounds.min.y * scale - 0.18, -center.z * scale);

        model.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.castShadow = true;
            object.receiveShadow = true;
          }
          if (object instanceof THREE.SkinnedMesh) {
            object.frustumCulled = false;
          }
        });

        const cleanName = (name: string) => name.replace(':', '').toLowerCase();
        model.traverse((object) => {
          const name = cleanName(object.name);
          if (name.includes('head') && !name.includes('top')) head ||= object;
          if (name.includes('spine')) {
            if (!spine) spine = object;
          }
          if (name.includes('rightarm')) rightArm ||= object;
          if (name.includes('rightforearm')) rightForeArm ||= object;
          if (name.includes('righthand') && !name.includes('thumb') && !name.includes('index') && !name.includes('middle') && !name.includes('ring') && !name.includes('pinky')) {
            rightHand ||= object;
          }
        });

        if (head) baseHead.copy(head.quaternion);
        if (spine) baseSpine.copy(spine.quaternion);
        if (rightArm) baseRightArm.copy(rightArm.quaternion);
        if (rightForeArm) baseRightForeArm.copy(rightForeArm.quaternion);

        modelRoot.add(model);
        modelRoot.rotation.y = -0.12;
        setStatus('ready');
      },
      undefined,
      () => {
        if (!disposed) setStatus('error');
      },
    );

    const clock = new THREE.Clock();
    const axisX = new THREE.Vector3(1, 0, 0);
    const axisY = new THREE.Vector3(0, 1, 0);
    const axisZ = new THREE.Vector3(0, 0, 1);
    const rotation = new THREE.Quaternion();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const active = analyzingRef.current;

      modelRoot.position.y = Math.sin(elapsed * (active ? 2.1 : 1.15)) * (active ? 0.045 : 0.018);
      modelRoot.rotation.y += ((-0.12 + pointerX * 0.16) - modelRoot.rotation.y) * 0.035;
      modelRoot.rotation.x += ((pointerY * 0.035) - modelRoot.rotation.x) * 0.035;

      if (head) {
        rotation.setFromAxisAngle(axisY, Math.sin(elapsed * 0.72) * 0.08 + pointerX * 0.09);
        head.quaternion.copy(baseHead).multiply(rotation);
      }
      if (spine) {
        rotation.setFromAxisAngle(axisX, Math.sin(elapsed * 0.92) * (active ? 0.025 : 0.012));
        spine.quaternion.copy(baseSpine).multiply(rotation);
      }
      if (rightArm) {
        const lift = active ? 0.42 : 0.12;
        rotation.setFromAxisAngle(axisZ, -lift + Math.sin(elapsed * 1.1) * (active ? 0.08 : 0.025));
        rightArm.quaternion.copy(baseRightArm).multiply(rotation);
      }
      if (rightForeArm) {
        const foreArmMotion = active ? 0.5 : 0.18;
        rotation.setFromAxisAngle(axisX, -foreArmMotion + Math.sin(elapsed * 1.35) * 0.08);
        rightForeArm.quaternion.copy(baseRightForeArm).multiply(rotation);
      }

      if (rightHand) {
        rightHand.updateWorldMatrix(true, false);
        rightHand.getWorldPosition(glow.position);
        glow.visible = true;
      }
      glow.scale.setScalar(1 + Math.sin(elapsed * 5.2) * 0.12);
      aura.scale.setScalar(1 + Math.sin(elapsed * 3.4) * 0.18);
      greenLight.intensity = active ? 7 + Math.sin(elapsed * 6) * 2 : 3.5;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="doom-model-viewer"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onClick?.();
        }
      }}
      className="relative flex h-[340px] w-[340px] cursor-pointer select-none items-center justify-center overflow-hidden rounded-full border-2 border-slate-700/80 bg-[#03070b] shadow-[0_22px_60px_rgba(0,0,0,0.95),0_0_35px_rgba(45,212,191,0.09),inset_0_0_25px_rgba(0,0,0,0.85)] transition-transform duration-300 group-hover:scale-[1.015] sm:h-[410px] sm:w-[410px] md:h-[440px] md:w-[440px] lg:h-[460px] lg:w-[460px]"
    >
      <div className="pointer-events-none absolute inset-1 rounded-full border border-white/20 shadow-[inset_0_0_15px_rgba(255,255,255,0.05)]" />
      <canvas ref={canvasRef} className="h-full w-full" />

      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#03070b]/80">
          <span className="text-[10px] font-mono tracking-[0.28em] text-teal-300">LOADING MODEL</span>
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center px-10 text-center">
          <span className="text-xs font-mono uppercase tracking-widest text-rose-300">
            3D model unavailable
          </span>
        </div>
      )}
    </div>
  );
};
