import './style.css';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import heroModelUrl from '../hero.glb?url';
import gauntletModelUrl from '../gauntlet.glb?url';
import doomAudioUrl from '../hell_answers_to_me_for_i_am_doom-[AudioTrimmer.com].mp3?url';
import snapAudioUrl from '../snap.mp3?url';
import throneImageUrl from '../throne.jpg?url';

gsap.registerPlugin(ScrollTrigger);

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

// DOM Elements
const canvas = document.getElementById('webgl-canvas');
const pinStage = document.getElementById('pin-stage');
const scrollTrack = document.getElementById('scroll-track');
const scrollBgImageEl = document.getElementById('scroll-bg-image');
const purpleGlowEl = document.getElementById('purple-glow');
const titleWrapEl = document.getElementById('hero-title-wrap');
const titleDoEl = document.getElementById('title-do');
const titleOmEl = document.getElementById('title-om');
const scrollHintEl = document.getElementById('scroll-hint');
const featuresHeadingEl = document.getElementById('features-heading');
const crystalProgressEl = document.getElementById('crystal-progress');
const crystalDots = Array.from(document.querySelectorAll('.crystal-progress__tick'));
const featureCardEls = Array.from({ length: 6 }, (_, i) =>
  document.getElementById(`feature-card-${i}`)
);
const loaderEl = document.getElementById('loader');
const loaderBarEl = document.getElementById('loader-bar');
const loaderPercentEl = document.getElementById('loader-percent');
const audioToggleBtn = document.getElementById('audio-toggle-btn');
const skipIntroBtn = document.getElementById('skip-intro-btn');
const replayBtn = document.getElementById('replay-btn');
const throneStageEl = document.getElementById('throne-stage');
const throneImageEl = document.getElementById('throne-image');
const throneNavEl = document.getElementById('throne-nav');
const throneNavBtns = Array.from(document.querySelectorAll('.throne-nav__btn'));
const throneDoomTitleEl = document.getElementById('throne-doom-title');
const throneDoomSubtitleEl = document.getElementById('throne-doom-subtitle');
const LaboratoryCtaEl = document.getElementById('Laboratory-cta');
const LaboratoryBtn = document.getElementById('Laboratory-btn');
const supernovaOverlayEl = document.getElementById('supernova-overlay');
const supernovaCoreEl = document.getElementById('supernova-core');
const supernovaRingEl = document.getElementById('supernova-ring');
const supernovaFlashEl = document.getElementById('supernova-flash');

// Timeline Split (18,750px total):
//   0.000 -> 0.192: Act 1 (3,600px — Auto-scroll synced 1:1 with ~10s DOOM audio)
//   0.192 -> 0.336: Act 2 (2,700px — DO/OM split, hero shrinks, space, gauntlet appears)
//   0.336 -> 0.800: Act 3 (8,700px — Zoom into 6 gauntlet crystals + 6 features, then snap.mp3)
//   0.800 -> 1.000: Act 4 (3,750px — Auto-scroll throne.jpg top->bottom, stop at bottom, show nav + D.O.O.M. + Enter Laboratory)
const ACT1_END_PROGRESS = 0.192;
const ACT3_START_PROGRESS = 0.336;
const ACT3_END_PROGRESS = 0.8;
const CRYSTAL_SLOT_DUR = (ACT3_END_PROGRESS - ACT3_START_PROGRESS) / 6;
const POST_AUDIO_DURATION = 27.0; // Seconds for Act 2 + Act 3 automatic scroll
const ACT4_THRONE_DURATION = 6.5; // Seconds to auto-scroll down throne.jpg
const TOTAL_SCROLL_PX = 18750;

// ---------------------------------------------------------------------------
// 1. Audio Setup (Synced 1:1 with Act 1 of the Timeline)
// ---------------------------------------------------------------------------
const DEFAULT_INTRO_DURATION = 10.0;
const doomAudio = new Audio(doomAudioUrl);
doomAudio.preload = 'auto';
doomAudio.volume = 1.0;

const snapAudio = new Audio(snapAudioUrl);
snapAudio.preload = 'auto';
snapAudio.volume = 1.0;

function getIntroDuration() {
  return Number.isFinite(doomAudio.duration) && doomAudio.duration > 0
    ? doomAudio.duration
    : DEFAULT_INTRO_DURATION;
}

// ---------------------------------------------------------------------------
// 2. Lenis Smooth Scroll + GSAP ScrollTrigger Integration
// ---------------------------------------------------------------------------
const lenis = new Lenis({
  duration: 1.15,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  smoothWheel: true,
});

lenis.on('scroll', ScrollTrigger.update);

gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// ---------------------------------------------------------------------------
// 3. Three.js Scene, Camera, Environment & Transparent Renderer
// ---------------------------------------------------------------------------
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  38,
  window.innerWidth / window.innerHeight,
  0.1,
  240
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

// Procedural environment map for metallic gauntlet reflections in Act 2 & 3
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const cosmicEnvRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
scene.environment = cosmicEnvRT.texture;
scene.environmentIntensity = 0;
pmremGenerator.dispose();

// ---------------------------------------------------------------------------
// 4. Lighting Rig: Act 1 (Purple Silhouette -> Natural Reveal) + Act 2/3 (Cosmic Gauntlet)
// ---------------------------------------------------------------------------
const ambientLight = new THREE.AmbientLight(0x1a0b2e, 0.03);
scene.add(ambientLight);

// Act 1 Lights
const purpleRimLeft = new THREE.SpotLight(0x9d4edd, 18, 25, Math.PI * 0.38, 0.75, 1.2);
purpleRimLeft.position.set(-2.6, 2.4, -3.5);
scene.add(purpleRimLeft);

const purpleRimRight = new THREE.SpotLight(0x7b2cbf, 16, 25, Math.PI * 0.38, 0.75, 1.2);
purpleRimRight.position.set(2.6, 2.0, -3.5);
scene.add(purpleRimRight);

const purpleBackHalo = new THREE.PointLight(0x8b2cf5, 12, 16, 1.5);
purpleBackHalo.position.set(0, 0.6, -2.4);
scene.add(purpleBackHalo);

const heroKeyLight = new THREE.SpotLight(0x38ff85, 0, 22, Math.PI * 0.34, 0.65, 1.15);
heroKeyLight.position.set(-2.4, 2.6, 4.2);
scene.add(heroKeyLight);

const heroFillLight = new THREE.PointLight(0x14e86c, 0, 14, 1.3);
heroFillLight.position.set(2.3, 0.8, 3.2);
scene.add(heroFillLight);

const heroUnderLight = new THREE.PointLight(0x00ff7f, 0, 10, 1.5);
heroUnderLight.position.set(0, -1.2, 2.6);
scene.add(heroUnderLight);

const heroRimLight = new THREE.DirectionalLight(0x52ffa8, 0);
heroRimLight.position.set(1.5, 2.5, -1.8);
scene.add(heroRimLight);

// Act 2 & 3 Cosmic Gauntlet Lights
const gauntletKeyLight = new THREE.DirectionalLight(0xffe4ad, 0);
gauntletKeyLight.position.set(2.4, 3.4, 5.2);
scene.add(gauntletKeyLight);

const gauntletFrontFill = new THREE.PointLight(0xffcf82, 0, 22, 0.9);
gauntletFrontFill.position.set(-1.6, 0.6, 4.6);
scene.add(gauntletFrontFill);

const gauntletFillLight = new THREE.PointLight(0x74a8ff, 0, 22, 0.95);
gauntletFillLight.position.set(-3.6, 1.4, 3.8);
scene.add(gauntletFillLight);

const gauntletRimLight = new THREE.PointLight(0x38ff9c, 0, 20, 1.1);
gauntletRimLight.position.set(1.2, -2.0, -2.6);
scene.add(gauntletRimLight);

const gauntletTopRim = new THREE.SpotLight(0xc28cff, 0, 24, Math.PI * 0.42, 0.7, 1.0);
gauntletTopRim.position.set(-2.2, 4.2, -3.0);
scene.add(gauntletTopRim);

// Close-up colored crystal accent light that follows the active stone
const crystalAccentLight = new THREE.PointLight(0xff9d3b, 0, 4.2, 1.4);
scene.add(crystalAccentLight);

const lightTarget = new THREE.Object3D();
lightTarget.position.set(0, 0.35, 0);
scene.add(lightTarget);
purpleRimLeft.target = lightTarget;
purpleRimRight.target = lightTarget;
heroKeyLight.target = lightTarget;
gauntletTopRim.target = lightTarget;

// ---------------------------------------------------------------------------
// 5. Textures, Floating Dust Particles & Deep-Space Starfield Universe
// ---------------------------------------------------------------------------
function createSoftGlowTexture() {
  const size = 64;
  const texCanvas = document.createElement('canvas');
  texCanvas.width = size;
  texCanvas.height = size;
  const ctx = texCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2
  );
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.28, 'rgba(255, 255, 255, 0.68)');
  gradient.addColorStop(0.65, 'rgba(255, 255, 255, 0.16)');
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(texCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const softParticleTexture = createSoftGlowTexture();

// Floating Dust Particles (Act 1 atmospheric dust)
const PARTICLE_COUNT = 320;
const dustGeometry = new THREE.BufferGeometry();
const basePositions = new Float32Array(PARTICLE_COUNT * 3);
const currentPositions = new Float32Array(PARTICLE_COUNT * 3);
const dustSeeds = new Float32Array(PARTICLE_COUNT * 3);

for (let i = 0; i < PARTICLE_COUNT; i++) {
  const i3 = i * 3;
  const x = (Math.random() - 0.5) * 11;
  const y = (Math.random() - 0.5) * 7 + 0.3;
  const z = Math.random() * 17 - 4;

  basePositions[i3] = x;
  basePositions[i3 + 1] = y;
  basePositions[i3 + 2] = z;

  currentPositions[i3] = x;
  currentPositions[i3 + 1] = y;
  currentPositions[i3 + 2] = z;

  dustSeeds[i3] = Math.random() * Math.PI * 2;
  dustSeeds[i3 + 1] = 0.25 + Math.random() * 0.55;
  dustSeeds[i3 + 2] = 0.4 + Math.random() * 0.9;
}

dustGeometry.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));

const dustPurpleColor = new THREE.Color(0xb87cff);
const dustRevealColor = new THREE.Color(0x6dffb3);

const dustMaterial = new THREE.PointsMaterial({
  size: 0.095,
  map: softParticleTexture,
  color: dustPurpleColor.clone(),
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  sizeAttenuation: true,
});

const dustParticles = new THREE.Points(dustGeometry, dustMaterial);
scene.add(dustParticles);

// Vast Space / Universe Starfield (Act 2 & 3 cosmic environment)
const starfieldGroup = new THREE.Group();
scene.add(starfieldGroup);

function createStarLayer(count, minRadius, maxRadius, pointSize, palette) {
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const radius = minRadius + Math.random() * (maxRadius - minRadius);

    positions[i3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i3 + 2] = radius * Math.cos(phi) - 10;

    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;
  }

  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: pointSize,
    map: softParticleTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geom, mat);
  return { points, mat };
}

const cosmicPalette = [
  new THREE.Color(0xffffff),
  new THREE.Color(0xb8d4ff),
  new THREE.Color(0xd7b8ff),
  new THREE.Color(0x9effd6),
  new THREE.Color(0xffe4a3),
];

const farStars = createStarLayer(1800, 32, 115, 0.36, cosmicPalette);
const midStars = createStarLayer(750, 14, 48, 0.24, cosmicPalette);
const nearCosmicDust = createStarLayer(260, 6, 22, 0.16, cosmicPalette);

starfieldGroup.add(farStars.points);
starfieldGroup.add(midStars.points);
starfieldGroup.add(nearCosmicDust.points);

// ---------------------------------------------------------------------------
// 6. Load and Normalize hero.glb + gauntlet.glb
// ---------------------------------------------------------------------------
const heroGroup = new THREE.Group();
scene.add(heroGroup);

const gauntletGroup = new THREE.Group();
gauntletGroup.visible = false;
scene.add(gauntletGroup);

const gltfLoader = new GLTFLoader();

function normalizeHeroModel(gltfScene) {
  gltfScene.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(gltfScene);
  const size = box.getSize(new THREE.Vector3());

  const targetHeight = 3.2;
  const scale = targetHeight / Math.max(size.y, 0.0001);
  gltfScene.scale.setScalar(scale);

  gltfScene.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(gltfScene);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

  gltfScene.position.x -= scaledCenter.x;
  gltfScene.position.y -= scaledCenter.y;
  gltfScene.position.z -= scaledCenter.z;

  gltfScene.traverse((child) => {
    if (child.isMesh && child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((mat) => {
        if (typeof mat.roughness === 'number' && mat.roughness < 0.18) {
          mat.roughness = 0.28;
        }
        mat.needsUpdate = true;
      });
    }
  });

  heroGroup.add(gltfScene);
}

function normalizeGauntletModel(gltfScene) {
  gltfScene.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(gltfScene);
  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.0001);

  const targetSize = 2.35;
  const scale = targetSize / maxDim;
  gltfScene.scale.setScalar(scale);

  gltfScene.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(gltfScene);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

  gltfScene.position.x -= scaledCenter.x;
  gltfScene.position.y -= scaledCenter.y;
  gltfScene.position.z -= scaledCenter.z;

  gltfScene.traverse((child) => {
    if (child.isMesh && child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((mat) => {
        mat.needsUpdate = true;
      });
    }
  });

  gauntletGroup.add(gltfScene);
}

// ---------------------------------------------------------------------------
// 7. Crystal Definitions (Exact Normalized Local Coords on gauntlet.glb)
//    sideShift: +1 shifts camera/lookAt right -> crystal sits on LEFT (card on right)
//               -1 shifts camera/lookAt left  -> crystal sits on RIGHT (card on left)
// ---------------------------------------------------------------------------
const CRYSTAL_STOPS = [
  {
    name: 'Soul (Amber)',
    localPos: new THREE.Vector3(-0.236, 0.602, 0.265),
    rot: { x: 0.12, y: 0.56, z: -0.04 },
    color: new THREE.Color(0xe09648),
    sideShift: 1,
    zoomDist: 1.66,
  },
  {
    name: 'Reality (Red)',
    localPos: new THREE.Vector3(-0.131, 0.607, 0.303),
    rot: { x: 0.14, y: 0.3, z: -0.02 },
    color: new THREE.Color(0xd94c57),
    sideShift: -1,
    zoomDist: 1.64,
  },
  {
    name: 'Space (Blue)',
    localPos: new THREE.Vector3(0.083, 0.575, 0.297),
    rot: { x: 0.14, y: -0.22, z: 0.02 },
    color: new THREE.Color(0x56a8e8),
    sideShift: 1,
    zoomDist: 1.64,
  },
  {
    name: 'Power (Purple)',
    localPos: new THREE.Vector3(0.236, 0.606, 0.252),
    rot: { x: 0.12, y: -0.62, z: 0.04 },
    color: new THREE.Color(0xa66ee0),
    sideShift: -1,
    zoomDist: 1.66,
  },
  {
    name: 'Mind (Gold)',
    localPos: new THREE.Vector3(-0.024, 0.261, 0.359),
    rot: { x: 0.08, y: 0.08, z: 0 },
    color: new THREE.Color(0xe0be53),
    sideShift: 1,
    zoomDist: 1.7,
  },
  {
    name: 'Time (Emerald)',
    localPos: new THREE.Vector3(-0.366, 0.04, -0.182),
    rot: { x: 0.08, y: 1.92, z: 0.04 },
    color: new THREE.Color(0x45c77e),
    sideShift: -1,
    zoomDist: 1.66,
  },
].map((stop) => {
  const euler = new THREE.Euler(stop.rot.x, stop.rot.y, stop.rot.z, 'XYZ');
  const worldPos = stop.localPos.clone().applyEuler(euler);
  return { ...stop, worldPos };
});

// ---------------------------------------------------------------------------
// 8. Scroll-Driven State & Three-Act Reversible Timeline
// ---------------------------------------------------------------------------
const scrollState = {
  // Camera
  cameraX: 0,
  cameraY: 0.1,
  cameraZ: 14.5,
  lookAtX: 0,
  lookAtY: 0.1,
  lookAtZ: 0,
  // Responsive card-avoidance offset during Act 3 crystal zooms
  crystalOffsetShift: 0,
  crystalHoverDamp: 0,
  // Crystal accent light
  crystalLightX: 0,
  crystalLightY: 0.4,
  crystalLightZ: 1.0,
  crystalLightIntensity: 0,
  crystalColorR: 1.0,
  crystalColorG: 0.62,
  crystalColorB: 0.23,
  // Hero figure
  heroScale: 1,
  heroPosY: 0,
  heroPosZ: 0,
  heroRotY: -0.14,
  // Act 1 Lights
  ambientIntensity: 0.03,
  purpleRimIntensity: 18,
  purpleHaloIntensity: 12,
  heroKeyIntensity: 0,
  heroFillIntensity: 0,
  heroUnderIntensity: 0,
  heroRimIntensity: 0,
  // Act 2 & 3 Cosmic Gauntlet Lights & Model
  gauntletScale: 0.001,
  gauntletPosY: -0.45,
  gauntletPosZ: -6.5,
  gauntletRotX: 0.28,
  gauntletRotY: -1.15,
  gauntletRotZ: -0.16,
  gauntletKeyIntensity: 0,
  gauntletFrontFillIntensity: 0,
  gauntletFillIntensity: 0,
  gauntletRimIntensity: 0,
  gauntletTopRimIntensity: 0,
  envIntensity: 0,
  // Dust & Space Universe
  dustColorMix: 0,
  dustOpacity: 0.5,
  dustScrollDrift: 0,
  starOpacity: 0,
  starScrollZ: 0,
  starScrollRotY: 0,
};

const lookTarget = new THREE.Vector3(0, scrollState.lookAtY, 0);

function updateActiveCrystalDot(timelineProgress) {
  if (timelineProgress < ACT3_START_PROGRESS) {
    crystalDots.forEach((dot) => dot.classList.remove('is-active'));
    return;
  }
  const idx = Math.min(
    5,
    Math.max(0, Math.floor((timelineProgress - ACT3_START_PROGRESS) / CRYSTAL_SLOT_DUR))
  );
  crystalDots.forEach((dot, i) => {
    dot.classList.toggle('is-active', i === idx);
  });
}

function applyScrollState(elapsedTime = 0) {
  const isCompact = window.innerWidth < 860;
  const xOffset = isCompact ? 0 : scrollState.crystalOffsetShift * 0.38;
  const yMobileLift = isCompact ? -0.14 * Math.abs(scrollState.crystalOffsetShift) : 0;

  camera.position.set(
    scrollState.cameraX + xOffset,
    scrollState.cameraY + yMobileLift,
    scrollState.cameraZ
  );
  lookTarget.set(
    scrollState.lookAtX + xOffset,
    scrollState.lookAtY + yMobileLift,
    scrollState.lookAtZ
  );
  camera.lookAt(lookTarget);

  // Hero visibility & transform
  if (scrollState.heroScale <= 0.005) {
    heroGroup.visible = false;
  } else {
    heroGroup.visible = true;
    heroGroup.scale.setScalar(scrollState.heroScale);
    heroGroup.position.set(0, scrollState.heroPosY, scrollState.heroPosZ);
    heroGroup.rotation.y = scrollState.heroRotY;
  }

  // Gauntlet visibility & transform (gentle float, damped when zoomed on a crystal)
  if (scrollState.gauntletScale <= 0.005) {
    gauntletGroup.visible = false;
  } else {
    gauntletGroup.visible = true;
    const floatWeight =
      Math.min(1, scrollState.gauntletScale) * (1 - scrollState.crystalHoverDamp * 0.85);
    const hoverY = Math.sin(elapsedTime * 1.15) * 0.055 * floatWeight;
    const hoverRotY = Math.sin(elapsedTime * 0.65) * 0.075 * floatWeight;
    gauntletGroup.scale.setScalar(scrollState.gauntletScale);
    gauntletGroup.position.set(0, scrollState.gauntletPosY + hoverY, scrollState.gauntletPosZ);
    gauntletGroup.rotation.set(
      scrollState.gauntletRotX,
      scrollState.gauntletRotY + hoverRotY,
      scrollState.gauntletRotZ
    );
  }

  // Lights
  ambientLight.intensity = scrollState.ambientIntensity;
  purpleRimLeft.intensity = scrollState.purpleRimIntensity;
  purpleRimRight.intensity = scrollState.purpleRimIntensity * 0.88;
  purpleBackHalo.intensity = scrollState.purpleHaloIntensity;

  heroKeyLight.intensity = scrollState.heroKeyIntensity;
  heroFillLight.intensity = scrollState.heroFillIntensity;
  heroUnderLight.intensity = scrollState.heroUnderIntensity;
  heroRimLight.intensity = scrollState.heroRimIntensity;

  gauntletKeyLight.intensity = scrollState.gauntletKeyIntensity;
  gauntletFrontFill.intensity = scrollState.gauntletFrontFillIntensity;
  gauntletFillLight.intensity = scrollState.gauntletFillIntensity;
  gauntletRimLight.intensity = scrollState.gauntletRimIntensity;
  gauntletTopRim.intensity = scrollState.gauntletTopRimIntensity;
  scene.environmentIntensity = scrollState.envIntensity;

  crystalAccentLight.position.set(
    scrollState.crystalLightX,
    scrollState.crystalLightY,
    scrollState.crystalLightZ
  );
  crystalAccentLight.color.setRGB(
    scrollState.crystalColorR,
    scrollState.crystalColorG,
    scrollState.crystalColorB
  );
  crystalAccentLight.intensity = scrollState.crystalLightIntensity;

  // Dust particles
  dustMaterial.color.copy(dustPurpleColor).lerp(dustRevealColor, scrollState.dustColorMix);
  dustMaterial.opacity = scrollState.dustOpacity;

  // Starfield universe
  const starVis = scrollState.starOpacity > 0.002;
  starfieldGroup.visible = starVis;
  if (starVis) {
    farStars.mat.opacity = scrollState.starOpacity * 0.92;
    midStars.mat.opacity = scrollState.starOpacity * 0.82;
    nearCosmicDust.mat.opacity = scrollState.starOpacity * 0.65;
    starfieldGroup.position.z = scrollState.starScrollZ;
    starfieldGroup.rotation.y = scrollState.starScrollRotY + elapsedTime * 0.012;
    starfieldGroup.rotation.x = Math.sin(elapsedTime * 0.08) * 0.025;
  }
}

applyScrollState(0);

let introTrigger = null;

function buildScrollTimeline() {
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: scrollTrack,
      start: 'top top',
      end: `+=${TOTAL_SCROLL_PX}`,
      pin: pinStage,
      scrub: true, // Instant binding: phase-locked audio sync + smooth Lenis wheel
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        updateActiveCrystalDot(self.progress);
        const showFinaleUi = self.progress >= 0.915;
        const isAtEnd = self.progress >= 0.985;
        throneNavEl.classList.toggle('is-visible', showFinaleUi);
        LaboratoryCtaEl.classList.toggle('is-visible', showFinaleUi);
        throneStageEl.classList.toggle('is-interactive', self.progress >= ACT3_END_PROGRESS);
        setHudMode(isAtEnd ? 'replay' : 'skip');

        if (self.progress < 0.785 && snapFinale.triggered) {
          resetSnapFinale();
        } else if (
          !autoIntro.active &&
          self.progress >= 0.796 &&
          !snapFinale.triggered
        ) {
          startSnapFinale();
        } else if (
          snapFinale.active &&
          self.progress > 0.82 &&
          snapFinale.elapsed < 4.55
        ) {
          // If user scrolls into throne.jpg immediately, reveal throne stage cleanly
          snapFinale.elapsed = 4.6;
          if (snapFinale.tl) {
            snapFinale.tl.time(4.6);
          }
        }
      },
    },
  });

  introTrigger = tl.scrollTrigger;

  // =========================================================================
  // ACT 1 (0.000 -> 0.192): Synced 1:1 with ~10s DOOM Audio
  // =========================================================================

  tl.to(
    scrollHintEl,
    {
      opacity: 0,
      y: 12,
      duration: 0.02,
      ease: 'power2.out',
    },
    0
  );

  // 0.000 -> 0.064 ("Hell answers to me"): Glide closer from distant silhouette
  tl.to(
    scrollState,
    {
      cameraZ: 7.4,
      cameraY: 0.24,
      lookAtY: 0.22,
      heroRotY: -0.05,
      dustScrollDrift: 0.7,
      duration: 0.064,
      ease: 'power1.inOut',
    },
    0
  );

  // 0.064 -> 0.144 ("for I am..."): Close push-in + neutral studio reveal (no green glow)
  tl.to(
    scrollState,
    {
      cameraZ: 4.18,
      cameraY: 0.48,
      lookAtY: 0.44,
      heroRotY: 0.04,
      dustScrollDrift: 1.8,
      duration: 0.08,
      ease: 'power2.out',
    },
    0.064
  );

  tl.to(
    scrollState,
    {
      ambientIntensity: 0.26,
      purpleRimIntensity: 9,
      purpleHaloIntensity: 5,
      heroKeyIntensity: 34,
      heroFillIntensity: 13,
      heroUnderIntensity: 7,
      heroRimIntensity: 2.0,
      dustColorMix: 1,
      dustOpacity: 0.76,
      duration: 0.088,
      ease: 'power2.inOut',
    },
    0.048
  );

  tl.to(
    purpleGlowEl,
    {
      opacity: 0.32,
      scale: 0.88,
      duration: 0.096,
      ease: 'power1.inOut',
    },
    0.044
  );

  tl.to(
    scrollBgImageEl,
    {
      opacity: 0.85,
      scale: 1.015,
      duration: 0.112,
      ease: 'power2.out',
    },
    0.04
  );

  // 0.136 -> 0.172 ("DOOM!"): Green surge + DOOM title fades in behind figure
  tl.to(
    scrollState,
    {
      heroKeyIntensity: 48,
      heroFillIntensity: 18,
      heroUnderIntensity: 10,
      heroRimIntensity: 2.8,
      duration: 0.02,
      ease: 'power2.out',
    },
    0.136
  );

  tl.to(
    titleWrapEl,
    {
      opacity: 1,
      scale: 1,
      y: 0,
      duration: 0.036,
      ease: 'power3.out',
    },
    0.134
  );

  // 0.156 -> 0.192 (sustain): Settle on glowing green DOOM reveal
  tl.to(
    scrollState,
    {
      cameraZ: 4.02,
      heroKeyIntensity: 38,
      heroFillIntensity: 14,
      heroUnderIntensity: 7.5,
      heroRimIntensity: 2.2,
      duration: 0.036,
      ease: 'power2.inOut',
    },
    0.156
  );

  // =========================================================================
  // ACT 2 (0.192 -> 0.336): DO Left, OM Right, Hero Shrinks, Space, Gauntlet Appears
  // =========================================================================

  tl.to(
    titleDoEl,
    {
      x: '-52vw',
      scale: 1.12,
      opacity: 0,
      duration: 0.08,
      ease: 'power2.inOut',
    },
    0.192
  );

  tl.to(
    titleOmEl,
    {
      x: '52vw',
      scale: 1.12,
      opacity: 0,
      duration: 0.08,
      ease: 'power2.inOut',
    },
    0.192
  );

  tl.to(
    scrollState,
    {
      heroScale: 0,
      heroPosY: 0.15,
      heroPosZ: -6.0,
      heroRotY: 0.42,
      duration: 0.088,
      ease: 'power2.in',
    },
    0.192
  );

  tl.to(
    purpleGlowEl,
    {
      opacity: 0,
      scale: 0.55,
      duration: 0.072,
      ease: 'power2.out',
    },
    0.2
  );

  tl.to(
    scrollBgImageEl,
    {
      opacity: 1,
      scale: 1.03,
      duration: 0.096,
      ease: 'power2.inOut',
    },
    0.204
  );

  tl.to(
    scrollState,
    {
      starOpacity: 1,
      starScrollZ: 12,
      starScrollRotY: 0.35,
      dustOpacity: 0,
      heroKeyIntensity: 0,
      heroFillIntensity: 0,
      heroUnderIntensity: 0,
      heroRimIntensity: 0,
      purpleRimIntensity: 0,
      purpleHaloIntensity: 0,
      ambientIntensity: 0.38,
      cameraZ: 4.55,
      cameraY: 0.12,
      lookAtY: 0.06,
      duration: 0.104,
      ease: 'power2.inOut',
    },
    0.204
  );

  // 0.256 -> 0.328: gauntlet.glb appears in vast space
  tl.to(
    scrollState,
    {
      gauntletScale: 1,
      gauntletPosY: 0.02,
      gauntletPosZ: 0,
      gauntletRotX: 0.12,
      gauntletRotY: 0.38,
      gauntletRotZ: -0.08,
      duration: 0.072,
      ease: 'power3.out',
    },
    0.256
  );

  tl.to(
    scrollState,
    {
      gauntletKeyIntensity: 4.2,
      gauntletFrontFillIntensity: 22,
      gauntletFillIntensity: 26,
      gauntletRimIntensity: 18,
      gauntletTopRimIntensity: 28,
      envIntensity: 0.95,
      duration: 0.072,
      ease: 'power2.out',
    },
    0.26
  );

  // 0.312 -> 0.336: Brief full-gauntlet establish beat + "Features" heading enters
  tl.to(
    scrollState,
    {
      cameraZ: 4.15,
      gauntletRotY: 0.56,
      starScrollZ: 14,
      duration: 0.024,
      ease: 'none',
    },
    0.312
  );

  tl.to(
    featuresHeadingEl,
    {
      opacity: 1,
      y: 0,
      duration: 0.036,
      ease: 'power2.out',
    },
    0.305
  );

  // =========================================================================
  // ACT 3 (0.336 -> 0.800): Zoom Into Each Crystal One-by-One + Feature Callouts
  // =========================================================================

  tl.to(
    crystalProgressEl,
    {
      opacity: 1,
      duration: 0.02,
      ease: 'power2.out',
    },
    ACT3_START_PROGRESS
  );

  CRYSTAL_STOPS.forEach((stop, index) => {
    const slotStart = ACT3_START_PROGRESS + index * CRYSTAL_SLOT_DUR;
    const isLast = index === CRYSTAL_STOPS.length - 1;
    const cardEl = featureCardEls[index];
    const wp = stop.worldPos;

    // 1. Sweep camera & rotate gauntlet smoothly to target this crystal
    tl.to(
      scrollBgImageEl,
      {
        scale: 1.03 + index * 0.004,
        xPercent: stop.sideShift * -0.7,
        yPercent: (index % 2 === 0 ? -1 : 1) * 0.6,
        duration: CRYSTAL_SLOT_DUR * 0.6,
        ease: 'power1.inOut',
      },
      slotStart
    );

    tl.to(
      scrollState,
      {
        cameraX: wp.x * 0.18,
        cameraY: wp.y + 0.02,
        cameraZ: wp.z + stop.zoomDist,
        lookAtX: wp.x * 0.18,
        lookAtY: wp.y,
        lookAtZ: wp.z,
        crystalOffsetShift: stop.sideShift,
        crystalHoverDamp: 1,
        gauntletPosY: 0,
        gauntletRotX: stop.rot.x,
        gauntletRotY: stop.rot.y,
        gauntletRotZ: stop.rot.z,
        crystalLightX: wp.x,
        crystalLightY: wp.y + 0.06,
        crystalLightZ: wp.z + 0.65,
        crystalLightIntensity: 8.5,
        crystalColorR: stop.color.r,
        crystalColorG: stop.color.g,
        crystalColorB: stop.color.b,
        starScrollZ: 15 + index * 2.2,
        starScrollRotY: 0.42 + index * 0.14,
        duration: CRYSTAL_SLOT_DUR * 0.34,
        ease: 'power2.inOut',
      },
      slotStart
    );

    // 2. Subtle slow push-in while reading the feature card
    tl.to(
      scrollState,
      {
        cameraZ: wp.z + stop.zoomDist - 0.1,
        duration: CRYSTAL_SLOT_DUR * 0.46,
        ease: 'none',
      },
      slotStart + CRYSTAL_SLOT_DUR * 0.34
    );

    // 3. Feature Callout In (subtle editorial rise, no scale pop)
    tl.to(
      cardEl,
      {
        opacity: 1,
        y: 0,
        duration: CRYSTAL_SLOT_DUR * 0.2,
        ease: 'power3.out',
      },
      slotStart + CRYSTAL_SLOT_DUR * 0.22
    );

    // 4. Feature Callout Out (keep final 6th item visible at end of Act 3)
    if (!isLast) {
      tl.to(
        cardEl,
        {
          opacity: 0,
          y: -16,
          duration: CRYSTAL_SLOT_DUR * 0.18,
          ease: 'power2.in',
        },
        slotStart + CRYSTAL_SLOT_DUR * 0.8
      );
    }
  });

  // =========================================================================
  // ACT 4 (0.800 -> 1.000): Auto-Scroll throne.jpg Top->Bottom + Nav + D.O.O.M. + CTA
  // =========================================================================

  tl.to(
    throneImageEl,
    {
      y: () => -Math.max(0, throneImageEl.offsetHeight - window.innerHeight),
      duration: 1 - ACT3_END_PROGRESS - 0.015,
      ease: 'none',
    },
    ACT3_END_PROGRESS + 0.002
  );

  tl.to(
    throneNavEl,
    {
      opacity: 1,
      y: 0,
      duration: 0.055,
      ease: 'power3.out',
    },
    0.915
  );

  tl.to(
    throneDoomTitleEl,
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.06,
      ease: 'power3.out',
    },
    0.918
  );

  tl.to(
    throneDoomSubtitleEl,
    {
      opacity: 1,
      y: 0,
      duration: 0.055,
      ease: 'power3.out',
    },
    0.925
  );

  tl.to(
    LaboratoryCtaEl,
    {
      opacity: 1,
      y: 0,
      duration: 0.055,
      ease: 'power3.out',
    },
    0.935
  );
}

// ---------------------------------------------------------------------------
// 9. Auto-Scroll & Audio Synchronization Controller (Full Auto Flow)
// ---------------------------------------------------------------------------
const autoIntro = {
  active: false,
  phase: 'act1', // 'act1' -> 'act2_3' -> 'snap_wait' -> 'act4_throne'
  elapsed: 0,
  postAudioElapsed: 0,
  throneElapsed: 0,
  duration: DEFAULT_INTRO_DURATION,
  progress: 0,
  audioBlocked: false,
};

function getMaxScroll() {
  if (introTrigger) {
    return Math.max(1, introTrigger.end - introTrigger.start);
  }
  return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

function setScrollProgressImmediate(progress) {
  const clamped = Math.max(0, Math.min(1, progress));
  autoIntro.progress = clamped;
  const targetY = clamped * getMaxScroll();
  lenis.scrollTo(targetY, { immediate: true, force: true });
  ScrollTrigger.update();
}

function setAnimatingScrollbar(hidden) {
  document.documentElement.classList.toggle('is-animating', hidden);
}

function setHudMode(mode) {
  // Never show Replay Intro once D.O.O.M. hero screen is reached
  replayBtn.classList.add('is-hidden');
  skipIntroBtn.classList.toggle('is-hidden', mode === 'replay');
}

const INTRO_SEEN_KEY = 'doom_intro_seen';
let heroLocked = false;
let heroLockY = 0;

function lockDoomHeroMode() {
  if (heroLocked) return;
  heroLocked = true;
  heroLockY = getMaxScroll();
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
  setAnimatingScrollbar(false);
  setHudMode('replay');
}

lenis.on('scroll', ({ scroll }) => {
  if (heroLocked && scroll < heroLockY) {
    window.scrollTo(0, heroLockY);
  }
});

// Prevent upward wheel/keyboard jitter when at the locked hero screen
window.addEventListener(
  'wheel',
  (event) => {
    if (heroLocked && event.deltaY < 0 && window.scrollY <= heroLockY + 2) {
      event.preventDefault();
      event.stopPropagation();
    }
  },
  { passive: false, capture: true }
);

window.addEventListener(
  'keydown',
  (event) => {
    if (
      heroLocked &&
      ['ArrowUp', 'PageUp', 'Home'].includes(event.key) &&
      window.scrollY <= heroLockY + 2
    ) {
      event.preventDefault();
      event.stopPropagation();
    }
  },
  { capture: true }
);

function stopAutoIntro({ pauseAudio = false } = {}) {
  if (!autoIntro.active) return;
  autoIntro.active = false;
  setAnimatingScrollbar(false);
  if (pauseAudio && !doomAudio.paused) {
    doomAudio.pause();
  }
  if (pauseAudio && !snapAudio.paused) {
    snapAudio.pause();
  }
  const atEnd = introTrigger ? introTrigger.progress >= 0.985 : false;
  setHudMode(atEnd ? 'replay' : 'skip');
}

// ---------------------------------------------------------------------------
// 9b. Snap Finale Controller (snap.mp3 -> Supernova Whiteout -> throne.jpg)
// ---------------------------------------------------------------------------
const snapFinale = {
  triggered: false,
  active: false,
  elapsed: 0,
  audioBlocked: false,
  tl: null,
};

function resetSnapFinale() {
  snapFinale.triggered = false;
  snapFinale.active = false;
  snapFinale.elapsed = 0;
  snapFinale.audioBlocked = false;

  if (snapFinale.tl) {
    snapFinale.tl.kill();
    snapFinale.tl = null;
  }

  if (!snapAudio.paused) {
    snapAudio.pause();
  }
  try {
    snapAudio.currentTime = 0;
  } catch {
    // Ignore if media isn't seekable
  }

  gsap.set(throneStageEl, { autoAlpha: 0, scale: 1.03 });
  gsap.set(throneNavEl, { opacity: 0, y: -14 });
  gsap.set(throneDoomTitleEl, { opacity: 0, y: 24, scale: 0.95 });
  gsap.set(throneDoomSubtitleEl, { opacity: 0, y: 20 });
  gsap.set(LaboratoryCtaEl, { opacity: 0, y: 24 });
  throneNavEl.classList.remove('is-visible');
  LaboratoryCtaEl.classList.remove('is-visible');
  throneStageEl.classList.remove('is-interactive');
  gsap.set(supernovaOverlayEl, { autoAlpha: 0 });
  gsap.set(supernovaCoreEl, { opacity: 0, scale: 0.05 });
  gsap.set(supernovaRingEl, { opacity: 0, scale: 0.05 });
  gsap.set(supernovaFlashEl, { opacity: 0 });

  // Restore exact main-timeline state for the current scroll position
  if (introTrigger && introTrigger.animation) {
    introTrigger.animation.progress(introTrigger.progress, true);
  }
}

function tryPlaySnapAudio() {
  try {
    snapAudio.currentTime = Math.min(snapFinale.elapsed, 4.9);
  } catch {
    // Ignore seek errors
  }
  const p = snapAudio.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      snapFinale.audioBlocked = false;
      audioToggleBtn.classList.add('is-hidden');
    }).catch(() => {
      snapFinale.audioBlocked = true;
      audioToggleBtn.textContent = 'Click anywhere to enable sound';
      audioToggleBtn.classList.remove('is-hidden');
    });
  }
}

function startSnapFinale() {
  if (snapFinale.triggered) return;
  snapFinale.triggered = true;
  snapFinale.active = true;
  snapFinale.elapsed = 0;

  if (snapFinale.tl) {
    snapFinale.tl.kill();
  }

  gsap.set(supernovaOverlayEl, { autoAlpha: 1 });
  gsap.set(supernovaCoreEl, { opacity: 0, scale: 0.05 });
  gsap.set(supernovaRingEl, { opacity: 0, scale: 0.05 });
  gsap.set(supernovaFlashEl, { opacity: 0 });
  gsap.set(throneStageEl, { autoAlpha: 0, scale: 1.03 });

  const tl = gsap.timeline({ paused: true });

  // 0.0s -> 3.4s ("I am... inevitable."): Crystals surge & supernova core ignites
  tl.to(
    [featureCardEls[5], crystalProgressEl, featuresHeadingEl],
    {
      opacity: 0,
      duration: 0.7,
      ease: 'power2.in',
    },
    0.35
  );

  tl.to(
    scrollState,
    {
      crystalLightIntensity: 26,
      gauntletKeyIntensity: 6.5,
      gauntletFrontFillIntensity: 34,
      envIntensity: 1.25,
      cameraZ: scrollState.cameraZ + 0.45,
      duration: 3.4,
      ease: 'power1.in',
    },
    0
  );

  tl.to(
    supernovaCoreEl,
    {
      opacity: 0.5,
      scale: 0.9,
      duration: 3.3,
      ease: 'power2.in',
    },
    0.2
  );

  // 3.4s -> 3.95s: Rapid core collapse / blinding swell before the snap
  tl.to(
    supernovaCoreEl,
    {
      opacity: 1,
      scale: 4.8,
      duration: 0.55,
      ease: 'power3.in',
    },
    3.4
  );

  // 3.95s (THE SNAP): Explosive supernova whiteout + shockwave ring
  tl.to(
    supernovaRingEl,
    {
      opacity: 1,
      scale: 1.2,
      duration: 0.08,
      ease: 'power2.out',
    },
    3.92
  );

  tl.to(
    supernovaRingEl,
    {
      opacity: 0,
      scale: 8.5,
      duration: 0.85,
      ease: 'power3.out',
    },
    4.0
  );

  tl.to(
    supernovaFlashEl,
    {
      opacity: 1,
      duration: 0.16,
      ease: 'power4.out',
    },
    3.96
  );

  // 4.25s (under pure white flash): Switch to throne.jpg from the top behind the whiteout
  tl.set(throneStageEl, { autoAlpha: 1 }, 4.28);
  tl.set(supernovaCoreEl, { opacity: 0 }, 4.35);

  // 4.55s -> 6.5s: White supernova fades away revealing top of throne.jpg
  tl.to(
    supernovaFlashEl,
    {
      opacity: 0,
      duration: 1.9,
      ease: 'power2.inOut',
    },
    4.55
  );

  tl.to(
    throneStageEl,
    {
      scale: 1,
      duration: 2.3,
      ease: 'power2.out',
    },
    4.35
  );

  tl.set(supernovaOverlayEl, { autoAlpha: 0 }, 6.5);

  snapFinale.tl = tl;
  tryPlaySnapAudio();
}

function tryPlayAudioFromTimelineProgress(timelineProgress) {
  if (timelineProgress >= ACT1_END_PROGRESS) {
    audioToggleBtn.classList.add('is-hidden');
    return;
  }
  const duration = getIntroDuration();
  const act1Fraction = Math.max(0, Math.min(1, timelineProgress / ACT1_END_PROGRESS));
  const targetTime = Math.max(0, Math.min(duration - 0.05, act1Fraction * duration));
  try {
    doomAudio.currentTime = targetTime;
  } catch {
    // Ignore if media isn't seekable yet
  }

  const playPromise = doomAudio.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        autoIntro.audioBlocked = false;
        audioToggleBtn.classList.add('is-hidden');
      })
      .catch(() => {
        autoIntro.audioBlocked = true;
        audioToggleBtn.textContent = autoIntro.active
          ? 'Click anywhere to enable sound'
          : 'Play with sound';
        audioToggleBtn.classList.remove('is-hidden');
      });
  }
}

doomAudio.addEventListener('loadedmetadata', () => {
  autoIntro.duration = getIntroDuration();
});

function startAutoIntro({ restart = false } = {}) {
  resetSnapFinale();
  autoIntro.duration = getIntroDuration();
  autoIntro.phase = 'act1';
  autoIntro.elapsed = 0;
  autoIntro.postAudioElapsed = 0;
  autoIntro.throneElapsed = 0;
  autoIntro.progress = 0;
  autoIntro.active = true;
  setAnimatingScrollbar(true);

  if (restart) {
    setScrollProgressImmediate(0);
  }

  setHudMode('skip');
  tryPlayAudioFromTimelineProgress(0);
}

function skipToEnd() {
  autoIntro.active = false;
  setAnimatingScrollbar(false);
  autoIntro.active = false;
  autoIntro.audioBlocked = false;
  snapFinale.triggered = true;
  snapFinale.active = false;
  snapFinale.audioBlocked = false;

  if (!doomAudio.paused) {
    doomAudio.pause();
  }
  if (!snapAudio.paused) {
    snapAudio.pause();
  }
  if (snapFinale.tl) {
    snapFinale.tl.kill();
    snapFinale.tl = null;
  }

  audioToggleBtn.classList.add('is-hidden');
  setHudMode('replay');

  gsap.set(supernovaOverlayEl, { autoAlpha: 0 });
  gsap.set(supernovaCoreEl, { opacity: 0, scale: 0.05 });
  gsap.set(supernovaRingEl, { opacity: 0, scale: 0.05 });
  gsap.set(supernovaFlashEl, { opacity: 0 });
  gsap.set([featureCardEls[5], crystalProgressEl, featuresHeadingEl], { opacity: 0 });
  gsap.set(throneStageEl, { autoAlpha: 1, scale: 1 });

  setScrollProgressImmediate(1);
  if (introTrigger && introTrigger.animation) {
    introTrigger.animation.progress(1, true);
  }
  throneNavEl.classList.add('is-visible');
  LaboratoryCtaEl.classList.add('is-visible');
  throneStageEl.classList.add('is-interactive');
  lockDoomHeroMode();
}

function unlockAudioOnGesture() {
  if (snapFinale.active && snapFinale.audioBlocked) {
    tryPlaySnapAudio();
    return;
  }
  if (!autoIntro.audioBlocked) return;
  if (autoIntro.active && autoIntro.phase === 'act1') {
    tryPlayAudioFromTimelineProgress(autoIntro.progress);
  } else {
    startAutoIntro({ restart: true });
  }
}

audioToggleBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  unlockAudioOnGesture();
});

replayBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  startAutoIntro({ restart: true });
});

skipIntroBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  skipToEnd();
});

const getFrontendBaseUrl = () => {
  if (import.meta.env.VITE_FRONTEND_URL) return import.meta.env.VITE_FRONTEND_URL.replace(/\/+$/, '');
  return import.meta.env.PROD ? '/app' : 'http://127.0.0.1:3000';
};

LaboratoryBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  window.location.assign(`${getFrontendBaseUrl()}/`);
});

const scrollFeaturesBtn = document.getElementById('scroll-features-btn');
const gauntletEnterBtn = document.getElementById('gauntlet-enter-btn');
const footerNavBtns = Array.from(document.querySelectorAll('[data-footer-nav]'));

if (scrollFeaturesBtn) {
  scrollFeaturesBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    lenis.scrollTo('#gauntlet-features', { duration: 1.1 });
  });
}

if (gauntletEnterBtn) {
  gauntletEnterBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    window.location.assign(`${getFrontendBaseUrl()}/`);
  });
}

const footerThemeToggleBtn = document.getElementById('footer-theme-toggle');
const applyDoomTheme = (theme) => {
  if (theme === 'doom-dark') {
    document.documentElement.setAttribute('data-theme', 'doom-dark');
    if (footerThemeToggleBtn) footerThemeToggleBtn.textContent = 'Cream Mode';
  } else {
    document.documentElement.removeAttribute('data-theme');
    if (footerThemeToggleBtn) footerThemeToggleBtn.textContent = 'Doom Dark';
  }
};
applyDoomTheme(localStorage.getItem('doom_theme') || 'cream');
if (footerThemeToggleBtn) {
  footerThemeToggleBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    const next = document.documentElement.getAttribute('data-theme') === 'doom-dark' ? 'cream' : 'doom-dark';
    localStorage.setItem('doom_theme', next);
    applyDoomTheme(next);
  });
}

footerNavBtns.forEach((btn) => {
  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    const target = btn.dataset.footerNav;
    if (target === 'top') {
      lenis.scrollTo(0, { duration: 1.2 });
    } else if (target === 'features') {
      lenis.scrollTo('#gauntlet-features', { duration: 1.0 });
    } else if (target === 'about') {
      window.location.assign('/about.html');
    } else if (target === 'dashboard') {
      window.location.assign(`${getFrontendBaseUrl()}/`);
    } else if (target === 'login') {
      window.location.assign(`${getFrontendBaseUrl()}/oauth`);
    }
  });
});

const isUserLoggedIn = () => {
  try {
    return Boolean(localStorage.getItem('voiceguardian_user'));
  } catch {
    return false;
  }
};

// Update LOG IN -> DASHBOARD when already authenticated
throneNavBtns.forEach((btn) => {
  if (btn.dataset.nav === 'login' && isUserLoggedIn()) {
    btn.textContent = 'DASHBOARD';
  }
});

throneNavBtns.forEach((btn) => {
  btn.addEventListener('click', (event) => {
    event.stopPropagation();
    const section = btn.dataset.nav;
    if (section === 'home') {
      if (heroLocked) {
        lenis.scrollTo(heroLockY, { duration: 0.6 });
      } else {
        window.location.assign('/?skipIntro=1');
      }
    } else if (section === 'login') {
      const targetPath = isUserLoggedIn() ? '/' : '/oauth';
      window.location.assign(`${getFrontendBaseUrl()}${targetPath}`);
    } else if (section === 'about') {
      window.location.assign('/about.html');
    }
  });
});

// Any pointer gesture unlocks blocked autoplay without cancelling auto-scroll
window.addEventListener(
  'pointerdown',
  (event) => {
    if (
      event.target === replayBtn ||
      event.target === audioToggleBtn ||
      event.target === skipIntroBtn
    ) {
      return;
    }
    if (autoIntro.audioBlocked || snapFinale.audioBlocked) {
      unlockAudioOnGesture();
    }
  },
  { passive: true }
);

// Manual scroll gestures cancel auto-scroll so user can scrub or reverse anytime
window.addEventListener(
  'wheel',
  () => {
    stopAutoIntro({ pauseAudio: true });
  },
  { passive: true }
);

window.addEventListener(
  'touchmove',
  () => {
    stopAutoIntro({ pauseAudio: true });
  },
  { passive: true }
);

window.addEventListener('keydown', (event) => {
  if (
    ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(
      event.key
    )
  ) {
    if (event.key === ' ' && autoIntro.audioBlocked) {
      unlockAudioOnGesture();
      return;
    }
    stopAutoIntro({ pauseAudio: true });
  }
});

// ---------------------------------------------------------------------------
// 10. Render Loop (Auto-Scroll Sync + Floating Dust + Space + Render)
// ---------------------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.1);
  const elapsed = clock.elapsedTime;

  if (autoIntro.active) {
    if (autoIntro.phase === 'act1') {
      const duration = getIntroDuration();
      autoIntro.duration = duration;

      let act1Fraction = 0;
      if (
        !doomAudio.paused &&
        Number.isFinite(doomAudio.currentTime) &&
        doomAudio.currentTime > 0
      ) {
        act1Fraction = Math.min(1, doomAudio.currentTime / duration);
        autoIntro.elapsed = doomAudio.currentTime;
      } else {
        autoIntro.elapsed += delta;
        act1Fraction = Math.min(1, autoIntro.elapsed / duration);
      }

      autoIntro.progress = act1Fraction * ACT1_END_PROGRESS;
      setScrollProgressImmediate(autoIntro.progress);

      if (act1Fraction >= 1 || doomAudio.ended) {
        autoIntro.phase = 'act2_3';
        autoIntro.postAudioElapsed = 0;
        audioToggleBtn.classList.add('is-hidden');
        setScrollProgressImmediate(ACT1_END_PROGRESS);
      }
    } else if (autoIntro.phase === 'act2_3') {
      autoIntro.postAudioElapsed += delta;
      const postFraction = Math.min(1, autoIntro.postAudioElapsed / POST_AUDIO_DURATION);
      autoIntro.progress =
        ACT1_END_PROGRESS + postFraction * (ACT3_END_PROGRESS - ACT1_END_PROGRESS);
      setScrollProgressImmediate(autoIntro.progress);

      if (postFraction >= 1) {
        setScrollProgressImmediate(ACT3_END_PROGRESS);
        autoIntro.phase = 'snap_wait';
        autoIntro.throneElapsed = 0;
        startSnapFinale();
      }
    } else if (autoIntro.phase === 'snap_wait') {
      // Wait for snap supernova whiteout to reveal top of throne.jpg, then auto-scroll down it
      if (!snapFinale.active || snapFinale.elapsed >= 5.25) {
        autoIntro.phase = 'act4_throne';
        autoIntro.throneElapsed = 0;
      }
    } else if (autoIntro.phase === 'act4_throne') {
      autoIntro.throneElapsed += delta;
      const rawT = Math.min(1, autoIntro.throneElapsed / ACT4_THRONE_DURATION);
      // Smooth sine-in-out ease for stately throne descent
      const easedT = 0.5 - 0.5 * Math.cos(Math.PI * rawT);
      autoIntro.progress =
        ACT3_END_PROGRESS + easedT * (1 - ACT3_END_PROGRESS);
      setScrollProgressImmediate(autoIntro.progress);

      if (rawT >= 1) {
        // Stop autoscrolling once throne.jpg covers the whole screen at its bottom edge
        setScrollProgressImmediate(1);
        autoIntro.active = false;
        lockDoomHeroMode();
      }
    }
  }

  if (snapFinale.active && snapFinale.tl) {
    if (
      !snapAudio.paused &&
      !snapAudio.ended &&
      Number.isFinite(snapAudio.currentTime) &&
      snapAudio.currentTime > 0
    ) {
      snapFinale.elapsed = snapAudio.currentTime;
    } else {
      snapFinale.elapsed += delta;
    }

    const totalFinaleDur = snapFinale.tl.duration();
    snapFinale.tl.time(Math.min(totalFinaleDur, snapFinale.elapsed));

    if (snapFinale.elapsed >= totalFinaleDur) {
      snapFinale.active = false;
      if (introTrigger && introTrigger.progress >= 0.985) {
        setHudMode('replay');
      }
    }
  }

  // Gentle continuous floating dust motion + reversible scroll Z drift
  const posAttr = dustGeometry.attributes.position;
  const arr = posAttr.array;

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    const phase = dustSeeds[i3];
    const speed = dustSeeds[i3 + 1];
    const amp = dustSeeds[i3 + 2];

    arr[i3] = basePositions[i3] + Math.sin(elapsed * speed + phase) * 0.22 * amp;
    arr[i3 + 1] =
      basePositions[i3 + 1] + Math.cos(elapsed * speed * 0.85 + phase) * 0.26 * amp;
    arr[i3 + 2] =
      basePositions[i3 + 2] +
      Math.sin(elapsed * speed * 0.5 + phase) * 0.14 +
      scrollState.dustScrollDrift;
  }
  posAttr.needsUpdate = true;

  applyScrollState(elapsed);
  renderer.render(scene, camera);
}

// ---------------------------------------------------------------------------
// 11. Resize Handling
// ---------------------------------------------------------------------------
function handleResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  ScrollTrigger.refresh();
  lenis.resize();
}

window.addEventListener('resize', handleResize);

// ---------------------------------------------------------------------------
// 12. Load Both hero.glb and gauntlet.glb -> Start Full Automatic Experience
// ---------------------------------------------------------------------------
const progressState = {
  hero: { loaded: 0, total: 44135568 },
  gauntlet: { loaded: 0, total: 4491784 },
};

function updateCombinedLoaderProgress() {
  const totalBytes = progressState.hero.total + progressState.gauntlet.total;
  const loadedBytes = progressState.hero.loaded + progressState.gauntlet.loaded;
  const pct = Math.min(100, Math.round((loadedBytes / Math.max(totalBytes, 1)) * 100));
  loaderBarEl.style.width = `${pct}%`;
  loaderPercentEl.textContent = `${pct}%`;
}

function loadGLTF(url, key) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        progressState[key].loaded = progressState[key].total;
        updateCombinedLoaderProgress();
        resolve(gltf);
      },
      (progress) => {
        if (progress.total > 0) {
          progressState[key].total = progress.total;
        }
        progressState[key].loaded = progress.loaded;
        updateCombinedLoaderProgress();
      },
      (err) => reject(err)
    );
  });
}

function loadThroneImage(url) {
  return new Promise((resolve, reject) => {
    throneImageEl.onload = () => resolve(throneImageEl);
    throneImageEl.onerror = (err) => reject(err);
    throneImageEl.src = url;
    if (throneImageEl.complete && throneImageEl.naturalWidth > 0) {
      resolve(throneImageEl);
    }
  });
}

function initGauntletShowcase(sourceScene) {
  const showcaseCanvas = document.getElementById('gauntlet-showcase-canvas');
  if (!showcaseCanvas) return;

  const showcaseScene = new THREE.Scene();
  if (scene.environment) {
    showcaseScene.environment = scene.environment;
  }

  const rect = showcaseCanvas.getBoundingClientRect();
  const width = Math.max(rect.width || 360, 1);
  const height = Math.max(rect.height || 440, 1);

  const showcaseCamera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
  showcaseCamera.position.set(0, 0.15, 4.4);

  const showcaseRenderer = new THREE.WebGLRenderer({
    canvas: showcaseCanvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  showcaseRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  showcaseRenderer.setSize(width, height, false);
  showcaseRenderer.outputColorSpace = THREE.SRGBColorSpace;
  showcaseRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  showcaseRenderer.toneMappingExposure = 2.45;

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0xfff3d6, 3.0);
  showcaseScene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 3.4);
  showcaseScene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfff8e8, 4.5);
  keyLight.position.set(2.8, 3.6, 5.2);
  showcaseScene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf0f9ff, 3.8);
  fillLight.position.set(-3.2, 1.8, 4.8);
  showcaseScene.add(fillLight);

  const bottomBounce = new THREE.DirectionalLight(0xffe8b5, 2.4);
  bottomBounce.position.set(0, -3.5, 3.8);
  showcaseScene.add(bottomBounce);

  const rimLight = new THREE.PointLight(0xffffff, 4.0, 22);
  rimLight.position.set(0, 2.2, 3.8);
  showcaseScene.add(rimLight);

  const modelClone = sourceScene.clone(true);
  const pivot = new THREE.Group();
  pivot.add(modelClone);
  showcaseScene.add(pivot);

  let targetRotY = -0.35;
  let targetRotX = 0.12;
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  showcaseCanvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    showcaseCanvas.setPointerCapture(e.pointerId);
  });

  showcaseCanvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    targetRotY += dx * 0.012;
    targetRotX = Math.max(-0.55, Math.min(0.55, targetRotX + dy * 0.008));
  });

  const endDrag = () => {
    isDragging = false;
  };
  showcaseCanvas.addEventListener('pointerup', endDrag);
  showcaseCanvas.addEventListener('pointercancel', endDrag);

  const cards = Array.from(document.querySelectorAll('.stone-callout[data-gem-color]'));
  cards.forEach((card) => {
    card.addEventListener('mouseenter', () => {
      const hex = card.getAttribute('data-gem-color');
      if (hex) rimLight.color.set(hex);
      rimLight.intensity = 3.8;
    });
    card.addEventListener('mouseleave', () => {
      rimLight.color.set(0xd4af37);
      rimLight.intensity = 2.2;
    });
  });

  const resizeObserver = new ResizeObserver(() => {
    const r = showcaseCanvas.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      showcaseCamera.aspect = r.width / r.height;
      showcaseCamera.updateProjectionMatrix();
      showcaseRenderer.setSize(r.width, r.height, false);
    }
  });
  resizeObserver.observe(showcaseCanvas);

  const leaderSvg = document.getElementById('gauntlet-leader-svg');
  const stageEl = showcaseCanvas.closest('.gauntlet-space-stage');
  const calloutEls = Array.from({ length: 6 }, (_, i) =>
    document.querySelector(`.stone-callout--${i + 1}`)
  );
  const svgNS = 'http://www.w3.org/2000/svg';
  const leaderItems = leaderSvg
    ? CRYSTAL_STOPS.map((stop, i) => {
        const hex = `#${stop.color.getHexString()}`;
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('stroke', hex);
        line.setAttribute('stroke-width', '1.5');
        line.setAttribute('stroke-opacity', '0.8');
        const dot = document.createElementNS(svgNS, 'circle');
        dot.setAttribute('r', '4');
        dot.setAttribute('fill', hex);
        leaderSvg.appendChild(line);
        leaderSvg.appendChild(dot);
        return { stop, line, dot, callout: calloutEls[i], isLeft: i < 3 };
      })
    : [];
  const tempVec = new THREE.Vector3();

  const showcaseClock = new THREE.Clock();
  function renderShowcase() {
    requestAnimationFrame(renderShowcase);
    const t = showcaseClock.getElapsedTime();
    if (!isDragging) {
      targetRotY += 0.0045;
    }
    pivot.rotation.y += (targetRotY - pivot.rotation.y) * 0.08;
    pivot.rotation.x += (targetRotX - pivot.rotation.x) * 0.08;
    pivot.position.y = Math.sin(t * 1.4) * 0.08;
    pivot.updateMatrixWorld(true);
    showcaseRenderer.render(showcaseScene, showcaseCamera);

    if (leaderSvg && stageEl && leaderItems.length) {
      const stageRect = stageEl.getBoundingClientRect();
      const canvasRect = showcaseCanvas.getBoundingClientRect();
      const offsetX = canvasRect.left - stageRect.left;
      const offsetY = canvasRect.top - stageRect.top;

      leaderItems.forEach(({ stop, line, dot, callout, isLeft }) => {
        if (!callout) return;
        tempVec.copy(stop.localPos).applyMatrix4(pivot.matrixWorld).project(showcaseCamera);
        const gx = offsetX + (tempVec.x * 0.5 + 0.5) * canvasRect.width;
        const gy = offsetY + (-tempVec.y * 0.5 + 0.5) * canvasRect.height;

        const cRect = callout.getBoundingClientRect();
        const bx = (isLeft ? cRect.right : cRect.left) - stageRect.left;
        const by = cRect.top + cRect.height / 2 - stageRect.top;

        line.setAttribute('x1', bx.toFixed(1));
        line.setAttribute('y1', by.toFixed(1));
        line.setAttribute('x2', gx.toFixed(1));
        line.setAttribute('y2', gy.toFixed(1));
        dot.setAttribute('cx', gx.toFixed(1));
        dot.setAttribute('cy', gy.toFixed(1));
      });
    }
  }
  renderShowcase();
}

Promise.all([
  loadGLTF(heroModelUrl, 'hero'),
  loadGLTF(gauntletModelUrl, 'gauntlet'),
  loadThroneImage(throneImageUrl),
])
  .then(([heroGltf, gauntletGltf]) => {
    normalizeHeroModel(heroGltf.scene);
    normalizeGauntletModel(gauntletGltf.scene);
    initGauntletShowcase(gauntletGltf.scene);

    buildScrollTimeline();
    ScrollTrigger.refresh();
    lenis.resize();

    const skipIntroParam = new URLSearchParams(window.location.search).get('skipIntro') === '1';

    loaderBarEl.style.width = '100%';
    loaderPercentEl.textContent = '100%';

    if (skipIntroParam) {
      skipToEnd();
      requestAnimationFrame(() => {
        loaderEl.classList.add('is-hidden');
      });
    } else {
      setScrollProgressImmediate(0);
      requestAnimationFrame(() => {
        loaderEl.classList.add('is-hidden');
        startAutoIntro({ restart: true });
      });
    }
  })
  .catch((error) => {
    console.error('Failed to load 3D assets:', error);
    loaderEl.querySelector('.loader__label').textContent = 'FAILED TO LOAD MODELS';
  });

animate();
