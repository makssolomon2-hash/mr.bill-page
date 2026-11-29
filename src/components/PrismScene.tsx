"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { SimplifyModifier } from "three/examples/jsm/modifiers/SimplifyModifier.js";
import { HorizontalBlurShader } from "three/examples/jsm/shaders/HorizontalBlurShader.js";
import { VerticalBlurShader } from "three/examples/jsm/shaders/VerticalBlurShader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import "./hero-model.css";

const letters = [
  ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  ["00", "00", "00", "00", "00", "11", "11"],
  ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  ["111", "010", "010", "010", "010", "010", "111"],
  ["1000", "1000", "1000", "1000", "1000", "1000", "1111"],
  ["1000", "1000", "1000", "1000", "1000", "1000", "1111"],
] as const;

const strokePoints: { x: number; y: number }[] = [];
let column = 0;
letters.forEach((letter, letterIndex) => {
  letter.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== "1") return;
      strokePoints.push({ x: column + x, y: 3 - y });
      if (row[x + 1] === "1") strokePoints.push({ x: column + x + 0.5, y: 3 - y });
      if (letter[y + 1]?.[x] === "1") strokePoints.push({ x: column + x, y: 2.5 - y });
      if (letter[y + 1]?.[x] !== "1") {
        if (row[x - 1] !== "1" && letter[y + 1]?.[x - 1] === "1") {
          strokePoints.push({ x: column + x - 0.5, y: 2.5 - y });
        }
        if (row[x + 1] !== "1" && letter[y + 1]?.[x + 1] === "1") {
          strokePoints.push({ x: column + x + 0.5, y: 2.5 - y });
        }
      }
    });
  });
  column += letter[0].length + (letterIndex === 2 ? 2 : 1);
});
const wordWidth = column - 1;
const strokeKeys = new Set(strokePoints.map(({ x, y }) => `${x},${y}`));
const facePoints = new Map<string, { x: number; y: number }>();
const addFacePoint = (x: number, y: number) => {
  facePoints.set(`${x.toFixed(2)},${y.toFixed(2)}`, { x, y });
};
strokePoints.forEach(({ x, y }) => {
  const horizontal = strokeKeys.has(`${x - 0.5},${y}`) || strokeKeys.has(`${x + 0.5},${y}`);
  const vertical = strokeKeys.has(`${x},${y - 0.5}`) || strokeKeys.has(`${x},${y + 0.5}`);
  addFacePoint(x, y);
  if (vertical) {
    addFacePoint(x - 0.5, y);
    addFacePoint(x + 0.5, y);
  }
  if (horizontal) {
    addFacePoint(x, y - 0.5);
    addFacePoint(x, y + 0.5);
  }
  if (!horizontal && !vertical) {
    const descending = strokeKeys.has(`${x - 0.5},${y + 0.5}`) || strokeKeys.has(`${x + 0.5},${y - 0.5}`);
    const offsetY = descending ? 0.35 : -0.35;
    addFacePoint(x - 0.35, y - offsetY);
    addFacePoint(x + 0.35, y + offsetY);
  }
});
const fraction = (value: number) => value - Math.floor(value);
const modelPaths = [
  "/assets/models/mrbill_logo.glb",
  "/assets/models/mrbill_hends_up.glb",
  "/assets/models/mrbill_meditate.glb",
  "/assets/models/mrbill_seating.glb",
] as const;
const meditationIndex = 2;
const pluckNotes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const pastelColors = [0xece2e2, 0xe2ecec, 0x7373e6, 0xe67ee6].map((color) => new THREE.Color(color));
const backgroundPastelColors = [0x9ebde8, 0xe8aeca, 0xb3a7e8].map((color) => new THREE.Color(color));
const noteFrequency = (note: number, octave: number) => 440 * 2 ** (((octave + 1) * 12 + note - 69) / 12);
const pastelTint = (color: number, strength: number, colors = pastelColors) =>
  new THREE.Color(1, 1, 1).lerp(colors[Math.floor(color * colors.length)], 0.05 + strength * 0.05);
const faces = [...facePoints.values()];
const wordPoints = faces.flatMap(({ x, y }) =>
  [-0.75, 0, 0.75].map((z) => ({ x, y, z })),
);
faces.forEach(({ x, y }, index) => {
  [-0.5625, -0.375, -0.1875, 0.1875, 0.375, 0.5625].forEach((z, layer) => {
    const random = (seed: number) => fraction(Math.sin(index * 127.1 + layer * 311.7 + seed * 74.7) * 43758.5453);
    if (random(1) < 0.7) {
      wordPoints.push({ x: x + (random(2) - 0.5) * 0.2, y: y + (random(3) - 0.5) * 0.2, z: z + (random(4) - 0.5) * 0.12 });
    }
  });
});
const backgroundCount = 2400;
const introDuration = 4.2;
const wordFormationEnd = 3.9 / introDuration;
const backgroundRevealStart = 1.5 / introDuration;
const backgroundRevealEnd = 3.95 / introDuration;
const backgroundPoints = Array.from({ length: backgroundCount }, (_, index) => {
  const random = (seed: number) => fraction(Math.sin(index * 127.1 + seed * 311.7) * 43758.5453);
  const y = 1 - 2 * (index + 0.1 + random(1) * 0.8) / backgroundCount;
  const ring = Math.sqrt(1 - y * y);
  const angle = index * Math.PI * (3 - Math.sqrt(5)) + (random(2) - 0.5) * 0.45;
  const distance = 0.8 + random(3) * 0.4;
  const size = 0.5 + random(4) ** 2 * 1.5;
  return {
    x: Math.cos(angle) * ring,
    y,
    z: Math.sin(angle) * ring,
    distance,
    size,
    phase: random(5) * Math.PI * 2,
    rotation: new THREE.Euler((random(6) - 0.5) * 0.3, (random(7) - 0.5) * 0.5, (random(8) - 0.5) * 0.3),
    poseIndex: Math.floor(random(9) * modelPaths.length),
    direction: index % 2 ? 1 : -1,
    tint: pastelTint(random(10), random(11), backgroundPastelColors)
      .multiplyScalar(1 - 0.12 * ((distance - 0.8) / 0.4) - 0.05 * ((2 - size) / 1.5)),
    turnDelay: random(12) * 0.16,
  };
});

function separateModels<T>(
  candidates: T[],
  positionOf: (candidate: T) => THREE.Vector3,
  radiusOf: (candidate: T) => number,
  maxRadius: number,
) {
  const cells = new Map<string, { position: THREE.Vector3; radius: number }[]>();
  const accepted: T[] = [];
  const cellSize = maxRadius * 2;
  for (const candidate of candidates) {
    const position = positionOf(candidate);
    const radius = radiusOf(candidate);
    const x = Math.floor(position.x / cellSize);
    const y = Math.floor(position.y / cellSize);
    const z = Math.floor(position.z / cellSize);
    let overlaps = false;
    for (let dx = -1; dx <= 1 && !overlaps; dx++) {
      for (let dy = -1; dy <= 1 && !overlaps; dy++) {
        for (let dz = -1; dz <= 1 && !overlaps; dz++) {
          const neighbors = cells.get(`${x + dx},${y + dy},${z + dz}`) ?? [];
          overlaps = neighbors.some((other) =>
            position.distanceToSquared(other.position) < (radius + other.radius) ** 2,
          );
        }
      }
    }
    if (overlaps) continue;
    const key = `${x},${y},${z}`;
    const cell = cells.get(key) ?? [];
    cell.push({ position, radius });
    cells.set(key, cell);
    accepted.push(candidate);
  }
  return accepted;
}

function separateWordModels<T extends { position: THREE.Vector3; bounds: THREE.Box3 }>(
  candidates: T[],
  cellSize: number,
) {
  const cells = new Map<string, T[]>();
  const accepted: T[] = [];
  for (const candidate of candidates) {
    const { position, bounds } = candidate;
    const x = Math.floor(position.x / cellSize);
    const y = Math.floor(position.y / cellSize);
    const z = Math.floor(position.z / cellSize);
    let overlaps = false;
    for (let dx = -1; dx <= 1 && !overlaps; dx++) {
      for (let dy = -1; dy <= 1 && !overlaps; dy++) {
        for (let dz = -1; dz <= 1 && !overlaps; dz++) {
          overlaps = (cells.get(`${x + dx},${y + dy},${z + dz}`) ?? [])
            .some((other) => bounds.intersectsBox(other.bounds));
        }
      }
    }
    if (overlaps) continue;
    const key = `${x},${y},${z}`;
    const cell = cells.get(key) ?? [];
    cell.push(candidate);
    cells.set(key, cell);
    accepted.push(candidate);
  }
  return accepted;
}

function disposeModel(model: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => {
      materials.add(material);
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) textures.add(value);
      });
    });
  });
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

export type PrismSceneProps = {
  variant?: "original" | "large";
  sceneSwitch?: ReactNode;
  controlsOpen: boolean;
  setControlsOpen: (open: boolean) => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
};

export default function PrismScene({
  variant = "original",
  sceneSwitch,
  controlsOpen,
  setControlsOpen,
  soundEnabled,
  setSoundEnabled,
}: PrismSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const zoomModeRef = useRef(true);
  const spinModeRef = useRef(true);
  const backgroundBlurRef = useRef(false);
  const changeViewRef = useRef<((spin: boolean, changed: boolean) => void) | null>(null);
  const startNoteRef = useRef<(() => void) | null>(null);
  const stopNoteRef = useRef<((release?: number) => void) | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const frequencyRef = useRef<number | null>(noteFrequency(0, 1));
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [zoomMode, setZoomMode] = useState(true);
  const [spinMode, setSpinMode] = useState(true);
  const [selectedNote, setSelectedNote] = useState(0);
  const [octave, setOctave] = useState(1);
  const [frequency, setFrequency] = useState(noteFrequency(0, 1).toFixed(2));
  const [soundError, setSoundError] = useState(false);
  const frequencyValue = Number(frequency);
  const frequencyInvalid = frequency.trim() === "" || !Number.isFinite(frequencyValue) || frequencyValue < 16 || frequencyValue > 250;

  const choosePitch = (note: number, nextOctave: number) => {
    const nextFrequency = noteFrequency(note, nextOctave);
    frequencyRef.current = nextFrequency;
    setSelectedNote(note);
    setOctave(nextOctave);
    setFrequency(nextFrequency.toFixed(2));
  };

  const changeZoomMode = (enabled: boolean) => {
    zoomModeRef.current = enabled;
    setZoomMode(enabled);
  };
  const changeViewMode = (spin: boolean, focusWord = true) => {
    const changed = spinModeRef.current !== spin;
    const blur = spin && focusWord;
    if (!changed && backgroundBlurRef.current === blur) return;
    backgroundBlurRef.current = blur;
    spinModeRef.current = spin;
    if (changed) setSpinMode(spin);
    changeViewRef.current?.(spin, changed);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch (error) {
      console.error("Could not initialize the 3D hero.", error);
      if (statusRef.current) statusRef.current.textContent = "3D preview is unavailable in this browser.";
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "group");
    canvas.setAttribute("aria-label", "Mr. Bill word made of 3D creatures");
    canvas.setAttribute("aria-describedby", "hero-spin-instructions");
    canvas.setAttribute("title", spinModeRef.current ? "Drag the word to spin it; click the background to look around" : "Drag to look around; click the word to spin it");
    container.prepend(canvas);

    const scene = new THREE.Scene();
    const backgroundScene = new THREE.Scene();
    const closeupScene = new THREE.Scene();
    const cameraDistance = 32;
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
    camera.position.z = cameraDistance;
    const backgroundComposer = variant === "original" ? new EffectComposer(renderer) : null;
    const horizontalBlur = backgroundComposer ? new ShaderPass(HorizontalBlurShader) : null;
    const verticalBlur = backgroundComposer ? new ShaderPass(VerticalBlurShader) : null;
    if (backgroundComposer && horizontalBlur && verticalBlur) {
      backgroundComposer.setPixelRatio(1);
      backgroundComposer.addPass(new RenderPass(backgroundScene, camera));
      backgroundComposer.addPass(horizontalBlur);
      backgroundComposer.addPass(verticalBlur);
      backgroundComposer.addPass(new OutputPass());
    }
    const spinDistance = 256;
    const spinCamera = new THREE.PerspectiveCamera(45, 1, 8, 600);
    spinCamera.position.z = spinDistance;
    const word = new THREE.Group();
    const initialWordScale = 0.7;
    word.scale.setScalar(initialWordScale);
    word.rotation.order = "YXZ";
    scene.add(word);
    scene.add(new THREE.AmbientLight(0xffffff, 2));
    backgroundScene.add(new THREE.AmbientLight(0xffffff, 2));
    closeupScene.add(new THREE.AmbientLight(0xf2eaff, 2));
    const frontFill = new THREE.DirectionalLight(0xffffff, 0.8);
    frontFill.position.set(0, -4, 8);
    scene.add(frontFill);
    const closeupFill = new THREE.DirectionalLight(0xffffff, 0.8);
    closeupFill.position.set(0, -4, -8);
    closeupScene.add(closeupFill);
    const closeupPivot = new THREE.Group();
    const closeupModel = new THREE.Group();
    const closeupDistance = 6.5;
    closeupPivot.position.z = cameraDistance + closeupDistance;
    closeupModel.rotation.set(-0.16, Math.PI, 0);
    closeupPivot.add(closeupModel);
    closeupScene.add(closeupPivot);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    camera.rotation.order = "YXZ";
    const savedLook = new THREE.Euler(0, 0, 0, "YXZ");
    const savedSpin = new THREE.Quaternion();
    const lookDirection = new THREE.Vector3();
    const localRay = new THREE.Ray();
    const inverseWord = new THREE.Matrix4();
    const hitMatrix = new THREE.Matrix4();
    const hitSphere = new THREE.Sphere();
    const wordFrustum = new THREE.Frustum();
    const wordProjection = new THREE.Matrix4();
    const wordBounds = new THREE.Sphere();

    let model: THREE.Object3D | null = null;
    let disposed = false;
    let failed = false;
    let visible = true;
    let frame = 0;
    let renderFrame = 0;
    let backgroundDirty = false;
    let previousTime = 0;
    let elapsed = 0;
    let introProgress = 1;
    let wordVisible = true;
    let baseLookFov = camera.fov;
    let baseSpinFov = spinCamera.fov;
    let viewHeight = 1;
    let viewAspect = 1;
    let updateFormation: ((progress: number, time: number, floatAmount: number) => void) | null = null;
    let updateBackground: ((time: number) => void) | null = null;
    let lastFormationTime = 0;
    let closeupHeight = 1;
    let closeupEyeX = 0;
    let hadMultipleTouches = false;
    let pressedCloseup = false;
    let pointerId: number | null = null;
    let previousX = 0;
    let previousY = 0;
    let startX = 0;
    let startY = 0;
    let touchGesture: "rotate" | "zoom" | null = null;
    const touches = new Map<number, { x: number; y: number }>();
    const instances: THREE.InstancedMesh[] = [];
    const backgroundInstances: THREE.InstancedMesh[] = [];
    const backgroundMaterials: THREE.Material[] = [];
    const modelColors = new Map<THREE.MeshStandardMaterial, THREE.Color>();
    const eyeMaterials = new Map<THREE.MeshStandardMaterial, THREE.MeshBasicMaterial>();
    const backgroundColorPairs: {
      source: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
      background: THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;
    }[] = [];
    const mergedGeometries: THREE.BufferGeometry[] = [];
    const loadedModels: THREE.Object3D[] = [];
    const hitGroups: { mesh: THREE.InstancedMesh; radius: number }[] = [];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let audioContext: AudioContext | null = null;
    let noteHeld = false;
    let noteGeneration = 0;
    let activeVoice: { oscillator: OscillatorNode; gain: GainNode } | null = null;

    const startNote = () => {
      const selectedFrequency = frequencyRef.current;
      if (selectedFrequency === null || !soundEnabledRef.current || noteHeld) return;
      noteHeld = true;
      const generation = ++noteGeneration;
      const startVoice = async () => {
        try {
          if (!audioContext) audioContext = new AudioContext();
          const context = audioContext;
          if (context.state === "suspended") await context.resume();
          if (disposed || generation !== noteGeneration || !noteHeld) return;
          if (context.state !== "running") throw new Error("Audio context is not running.");
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const now = context.currentTime;
          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(selectedFrequency, now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.2, now + 0.04);
          oscillator.connect(gain);
          gain.connect(context.destination);
          oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
          };
          oscillator.start(now);
          activeVoice = { oscillator, gain };
          setSoundError(false);
        } catch (error) {
          if (disposed || generation !== noteGeneration) return;
          noteHeld = false;
          console.error("Could not play the model's note.", error);
          setSoundError(true);
        }
      };
      void startVoice();
    };
    const stopNote = (release = 1) => {
      noteHeld = false;
      noteGeneration++;
      if (!activeVoice || !audioContext || audioContext.state === "closed") return;
      const { oscillator, gain } = activeVoice;
      activeVoice = null;
      const now = audioContext.currentTime;
      gain.gain.cancelAndHoldAtTime(now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + release);
      oscillator.stop(now + release);
    };
    startNoteRef.current = startNote;
    stopNoteRef.current = stopNote;

    const isWordVisible = () => {
      if (spinModeRef.current || introProgress < 1) return true;
      camera.updateMatrixWorld();
      word.updateWorldMatrix(true, false);
      word.getWorldPosition(wordBounds.center);
      const factor = variant === "large" ? 2 : 1;
      wordBounds.radius = Math.hypot(wordWidth * factor / 2 + 2, 4 * factor + 2, 2) * word.scale.x;
      wordFrustum.setFromProjectionMatrix(wordProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      return wordFrustum.intersectsSphere(wordBounds);
    };
    const render = () => {
      if (failed || renderFrame) return;
      renderFrame = requestAnimationFrame(() => {
        renderFrame = 0;
        if (failed) return;
        if (backgroundDirty && introProgress > backgroundRevealStart) {
          updateBackground?.(reducedMotion.matches ? 0 : elapsed);
          backgroundDirty = false;
        }
        renderer.clear();
        if (variant === "original" && introProgress > backgroundRevealStart) {
          if (backgroundBlurRef.current && backgroundComposer) backgroundComposer.render();
          else renderer.render(backgroundScene, camera);
          // Keep the word readable while retaining depth within the background field.
          renderer.clearDepth();
        }
        const nextWordVisible = isWordVisible();
        if (nextWordVisible && !wordVisible) updateFormation?.(introProgress, elapsed, reducedMotion.matches ? 0 : 1);
        wordVisible = nextWordVisible;
        if (wordVisible) renderer.render(scene, spinModeRef.current ? spinCamera : camera);
        camera.getWorldDirection(lookDirection);
        const showCloseup = !spinModeRef.current && !!model && lookDirection.z > 0.5;
        if (showCloseup) {
          renderer.clearDepth();
          renderer.render(closeupScene, camera);
        }
      });
    };
    const updateTheme = () => {
      const lightTheme = document.documentElement.dataset.theme === "light";
      const styles = getComputedStyle(container);
      const eyeColor = styles.getPropertyValue("--model-eye").trim();
      const bodyColor = styles.getPropertyValue("--model-body").trim();
      eyeMaterials.forEach((material) => material.color.set(eyeColor));
      modelColors.forEach((original, material) => {
        if (lightTheme) material.color.set(bodyColor);
        else material.color.copy(original);
      });
      backgroundColorPairs.forEach(({ source, background }) => {
        background.color.copy(source.color);
        if (!lightTheme && source.name !== "Double Sided Material") background.color.multiplyScalar(0.12);
      });
      render();
    };
    const themeObserver = new MutationObserver(updateTheme);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      const aspect = width / height;
      const wordSize = variant === "large" ? 2 : 1;
      viewAspect = aspect;
      viewHeight = Math.max(11 * wordSize, (wordWidth * wordSize + 3) / aspect);
      const desiredHeight = Math.min(viewHeight * closeupDistance / cameraDistance * 0.99, viewHeight * aspect * closeupDistance / cameraDistance * 1.1);
      if (model) {
        closeupModel.scale.setScalar(desiredHeight / closeupHeight);
        closeupModel.position.x = -closeupEyeX * closeupModel.scale.x;
      }
      camera.aspect = aspect;
      baseLookFov = THREE.MathUtils.radToDeg(2 * Math.atan(viewHeight / (2 * cameraDistance)));
      camera.fov = baseLookFov;
      camera.updateProjectionMatrix();
      spinCamera.aspect = aspect;
      baseSpinFov = THREE.MathUtils.radToDeg(2 * Math.atan(viewHeight / (2 * spinDistance)));
      spinCamera.fov = baseSpinFov;
      updateFormation?.(introProgress, elapsed, reducedMotion.matches ? 0 : 1);
      spinCamera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      backgroundComposer?.setSize(width, height);
      if (horizontalBlur && verticalBlur) {
        horizontalBlur.uniforms.h.value = 1 / width;
        verticalBlur.uniforms.v.value = 1 / height;
      }
      if (introProgress > backgroundRevealStart) updateBackground?.(reducedMotion.matches ? 0 : elapsed);
      render();
    };
    const animate = (time: number) => {
      frame = 0;
      if (!visible || reducedMotion.matches || failed) return;
      const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
      previousTime = time;
      elapsed += delta;
      closeupPivot.position.y = Math.sin(elapsed * 0.14) * 0.1;
      if (introProgress < 1) {
        const forming = introProgress < wordFormationEnd;
        introProgress = Math.min(1, introProgress + delta / introDuration);
        if (forming) updateFormation?.(introProgress, elapsed, 1);
      }
      if (time - lastFormationTime >= 1000 / 30) {
        if (introProgress >= wordFormationEnd && wordVisible) updateFormation?.(introProgress, elapsed, 1);
        if (introProgress > backgroundRevealStart) backgroundDirty = true;
        lastFormationTime = time;
      }
      render();
      frame = requestAnimationFrame(animate);
    };
    const start = () => {
      if (model && visible && !reducedMotion.matches && !failed && !frame) {
        previousTime = 0;
        frame = requestAnimationFrame(animate);
      }
    };
    const finishIntro = () => {
      if (introProgress === 1) return;
      introProgress = 1;
      updateFormation?.(1, elapsed, reducedMotion.matches ? 0 : 1);
      backgroundDirty = true;
      render();
    };
    const onMotionChange = () => {
      if (reducedMotion.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        finishIntro();
        closeupPivot.position.y = 0;
        updateFormation?.(1, elapsed, 0);
        updateBackground?.(0);
        render();
      } else {
        start();
      }
    };
    const rotate = (horizontal: number, vertical = 0) => {
      if (spinModeRef.current) {
        word.rotation.y = THREE.MathUtils.clamp(word.rotation.y + horizontal, -Math.PI * 4 / 9, Math.PI * 4 / 9);
        word.rotation.x = THREE.MathUtils.clamp(word.rotation.x + vertical, -Math.PI / 5, Math.PI / 5);
      } else {
        camera.rotation.y -= horizontal;
        camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - vertical, -Math.PI / 2, Math.PI / 2);
        backgroundDirty = true;
      }
      render();
    };
    const rotateByDrag = (dx: number, dy: number) => {
      rotate(dx / window.innerWidth * Math.PI * 2, dy / window.innerHeight * Math.PI * 2);
    };
    const rotateLeft = () => rotate(-Math.PI / 12);
    const rotateRight = () => rotate(Math.PI / 12);
    const rotateUp = () => rotate(0, -Math.PI / 12);
    const rotateDown = () => rotate(0, Math.PI / 12);
    const adjustZoom = (amount: number) => {
      word.scale.setScalar(THREE.MathUtils.clamp(word.scale.x * Math.exp(amount), initialWordScale * 0.75, 8));
      render();
    };
    const zoomInModel = () => adjustZoom(0.2);
    const zoomOutModel = () => adjustZoom(-0.2);
    const resetView = (scale = initialWordScale) => {
      camera.rotation.set(0, 0, 0, "YXZ");
      savedLook.set(0, 0, 0, "YXZ");
      word.quaternion.identity();
      savedSpin.identity();
      word.scale.setScalar(scale);
      backgroundDirty = true;
      render();
    };
    changeViewRef.current = (spin, changed) => {
      finishIntro();
      if (changed && spin) {
        stopNote();
        savedLook.copy(camera.rotation);
        camera.rotation.set(0, 0, 0, "YXZ");
        word.quaternion.copy(savedSpin);
      } else if (changed) {
        savedSpin.copy(word.quaternion);
        word.quaternion.identity();
        camera.rotation.copy(savedLook);
      }
      if (changed) {
        const pixelRatio = Math.min(window.devicePixelRatio, spin ? 1.25 : 1);
        if (renderer.getPixelRatio() !== pixelRatio) {
          renderer.setPixelRatio(pixelRatio);
          resize();
        }
      }
      canvas.setAttribute("title", spin ? "Drag the word to spin it; click the background to look around" : "Drag to look around; click the word to spin it");
      backgroundDirty = true;
      render();
    };
    const hitsWord = (x: number, y: number) => {
      if (!instances.length) return false;
      const bounds = canvas.getBoundingClientRect();
      pointer.set((x - bounds.left) / bounds.width * 2 - 1, -(y - bounds.top) / bounds.height * 2 + 1);
      const activeCamera = spinModeRef.current ? spinCamera : camera;
      activeCamera.updateMatrixWorld();
      word.updateMatrixWorld(true);
      raycaster.setFromCamera(pointer, activeCamera);
      inverseWord.copy(word.matrixWorld).invert();
      localRay.copy(raycaster.ray).applyMatrix4(inverseWord);
      for (const { mesh, radius } of hitGroups) {
        for (let index = 0; index < mesh.count; index++) {
          mesh.getMatrixAt(index, hitMatrix);
          hitSphere.center.setFromMatrixPosition(hitMatrix);
          hitSphere.radius = radius * hitMatrix.getMaxScaleOnAxis();
          if (localRay.intersectsSphere(hitSphere)) return true;
        }
      }
      return false;
    };
    const hitsCloseup = (x: number, y: number) => {
      if (spinModeRef.current || !model) return false;
      camera.getWorldDirection(lookDirection);
      if (lookDirection.z <= 0.5) return false;
      const bounds = canvas.getBoundingClientRect();
      pointer.set((x - bounds.left) / bounds.width * 2 - 1, -(y - bounds.top) / bounds.height * 2 + 1);
      camera.updateMatrixWorld();
      closeupModel.updateWorldMatrix(true, true);
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObject(closeupModel, true).length > 0;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!model || failed) return;
      if (event.pointerType === "mouse" ? event.button !== 0 && event.button !== 2 : event.button !== 0) {
        return;
      }
      finishIntro();
      if (pointerId !== null) {
        if (event.pointerType === "touch" && zoomModeRef.current && touches.size === 1) {
          hadMultipleTouches = true;
          if (pressedCloseup) stopNote();
          pressedCloseup = false;
          touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
          const [first, second] = [...touches.values()];
          previousX = (first.x + second.x) / 2;
          previousY = (first.y + second.y) / 2;
          canvas.setPointerCapture(event.pointerId);
        }
        return;
      }
      pressedCloseup = event.button === 0 && hitsCloseup(event.clientX, event.clientY);
      if (pressedCloseup) {
        canvas.focus({ preventScroll: true });
        startNote();
      }
      if (event.pointerType === "mouse" && event.button === 0 && !pressedCloseup) {
        changeViewMode(hitsWord(event.clientX, event.clientY));
      }
      pointerId = event.pointerId;
      hadMultipleTouches = false;
      startX = previousX = event.clientX;
      startY = previousY = event.clientY;
      touchGesture = null;
      if (event.pointerType === "touch" && zoomModeRef.current) {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add("is-dragging");
    };
    const onPointerMove = (event: PointerEvent) => {
      if (touches.has(event.pointerId)) {
        touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (touches.size === 2) {
          const [first, second] = [...touches.values()];
          const x = (first.x + second.x) / 2;
          const y = (first.y + second.y) / 2;
          rotateByDrag(x - previousX, y - previousY);
          previousX = x;
          previousY = y;
          return;
        }
      }
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - previousX;
      const dy = event.clientY - previousY;
      if (pressedCloseup) {
        if (Math.hypot(event.clientX - startX, event.clientY - startY) <= 8) {
          previousX = event.clientX;
          previousY = event.clientY;
          return;
        }
        stopNote();
        pressedCloseup = false;
      }
      if (event.pointerType === "touch" && zoomModeRef.current) {
        if (!touchGesture && Math.hypot(event.clientX - startX, event.clientY - startY) > 8) {
          touchGesture = Math.abs(event.clientY - startY) > Math.abs(event.clientX - startX) ? "zoom" : "rotate";
        }
        if (touchGesture === "zoom") adjustZoom(-dy * 0.01);
        if (touchGesture === "rotate") rotateByDrag(dx, dy);
      } else {
        rotateByDrag(dx, dy);
      }
      previousX = event.clientX;
      previousY = event.clientY;
    };
    const endDrag = (event: PointerEvent) => {
      if (event.pointerId === pointerId && pressedCloseup) stopNote();
      if (event.type === "pointerup" && event.pointerId === pointerId &&
          !hadMultipleTouches && Math.hypot(event.clientX - startX, event.clientY - startY) < 8) {
        if (event.pointerType === "touch" && !pressedCloseup) changeViewMode(hitsWord(event.clientX, event.clientY));
      }
      if (event.pointerId === pointerId) pressedCloseup = false;
      if (touches.has(event.pointerId)) {
        touches.delete(event.pointerId);
        const remaining = touches.entries().next().value;
        if (remaining) {
          pointerId = remaining[0];
          startX = previousX = remaining[1].x;
          startY = previousY = remaining[1].y;
          touchGesture = null;
        } else {
          pointerId = null;
          canvas.classList.remove("is-dragging");
        }
        if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
        return;
      }
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      touchGesture = null;
      canvas.classList.remove("is-dragging");
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!model) return;
      if (["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "=", "-", "Home"].includes(event.key)) finishIntro();
      if (event.key === "Enter" || event.key === " ") changeViewMode(!spinModeRef.current);
      else if (event.key === "ArrowLeft") rotateLeft();
      else if (event.key === "ArrowRight") rotateRight();
      else if (event.key === "ArrowUp") rotateUp();
      else if (event.key === "ArrowDown") rotateDown();
      else if (event.key === "+" || event.key === "=") zoomInModel();
      else if (event.key === "-") zoomOutModel();
      else if (event.key === "Home") resetView();
      else if (event.key.toLowerCase() === "p") {
        if (!event.repeat) startNote();
      }
      else if (event.key === "Escape" && zoomModeRef.current) changeZoomMode(false);
      else return;
      event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "p") stopNote();
    };
    const onBlur = () => stopNote();
    const onVisibilityChange = () => {
      if (document.hidden) stopNote();
    };
    const onWheel = (event: WheelEvent) => {
      if (!zoomModeRef.current || !model || failed || event.ctrlKey || event.metaKey) return;
      finishIntro();
      event.preventDefault();
      event.stopPropagation();
      const delta = event.deltaY * (event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? container.clientHeight : 1);
      adjustZoom(-delta * 0.002);
    };
    const onContextMenu = (event: MouseEvent) => {
      if (model && !failed) event.preventDefault();
    };
    const replayFormation = () => {
      if (failed) return;
      stopNote();
      changeViewMode(true, false);
      changeZoomMode(true);
      elapsed = 0;
      previousTime = 0;
      lastFormationTime = 0;
      resetView(initialWordScale);
      introProgress = reducedMotion.matches ? 1 : 0;
      updateFormation?.(introProgress, elapsed, reducedMotion.matches ? 0 : 1);
      render();
      start();
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
      stopNote(0.05);
      failed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(renderFrame);
      frame = 0;
      renderFrame = 0;
      console.error("The 3D hero lost its WebGL context.");
      changeZoomMode(false);
      setStatus("error");
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    });
    intersectionObserver.observe(container);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
    canvas.addEventListener("lostpointercapture", endDrag);
    canvas.addEventListener("keydown", onKeyDown);
    canvas.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("blur", onBlur);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", onContextMenu);
    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("mr-bill:replay-intro", replayFormation);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVisibilityChange);
    reducedMotion.addEventListener("change", onMotionChange);

    const loader = new GLTFLoader();
    Promise.all(modelPaths.map((path) => loader.loadAsync(path).then((gltf) => {
      if (disposed || failed) disposeModel(gltf.scene);
      else loadedModels.push(gltf.scene);
      return gltf.scene;
    }))).then(async (models) => {
      if (disposed || failed) return;
      const poses = models.map((poseModel) => {
        poseModel.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(poseModel);
        const modelSize = bounds.getSize(new THREE.Vector3());
        const height = modelSize.y;
        if (height <= 0) throw new Error("A 3D hero model has no height.");
        const size = modelSize.multiplyScalar(1 / height);
        poseModel.position.sub(bounds.getCenter(new THREE.Vector3()));
        poseModel.updateMatrixWorld(true);
        const geometriesByMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
        poseModel.traverse((object) => {
          if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.Material)) return;
          if (object.material instanceof THREE.MeshStandardMaterial) {
            const material = object.material;
            if (material.name === "Double Sided Material") {
              let eyeMaterial = eyeMaterials.get(material);
              if (!eyeMaterial) {
                // Keep the requested eye color independent of the scene lighting.
                eyeMaterial = new THREE.MeshBasicMaterial({ side: material.side, toneMapped: false });
                eyeMaterial.name = material.name;
                eyeMaterials.set(material, eyeMaterial);
              }
              object.material = eyeMaterial;
            } else if (!modelColors.has(material)) {
              modelColors.set(material, material.color.clone());
            }
          }
          const geometries = geometriesByMaterial.get(object.material) ?? [];
          geometries.push(object.geometry.clone().applyMatrix4(object.matrixWorld).scale(1 / height, 1 / height, 1 / height));
          geometriesByMaterial.set(object.material, geometries);
        });
        const parts: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
        try {
          for (const [material, geometries] of geometriesByMaterial) {
            const geometry = mergeGeometries(geometries);
            if (!geometry) throw new Error("Could not combine a 3D hero model's meshes.");
            mergedGeometries.push(geometry);
            parts.push({ geometry, material });
          }
        } finally {
          geometriesByMaterial.forEach((geometries) => geometries.forEach((geometry) => geometry.dispose()));
        }
        if (!parts.length) throw new Error("A 3D hero model contains no supported meshes.");
        return { model: poseModel, height, size, radius: size.length() / 2, parts };
      });

      const backgroundGeometries = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
      if (variant === "original") {
        try {
          const simplifier = new SimplifyModifier();
          for (const pose of poses) {
            for (const { geometry, material } of pose.parts) {
              if (material.name === "Double Sided Material") continue;
              const simplified = await simplifier.modify(geometry, Math.floor(geometry.getAttribute("position").count * 0.55));
              if (disposed || failed) {
                simplified.dispose();
                return;
              }
              mergedGeometries.push(simplified);
              backgroundGeometries.set(geometry, simplified);
            }
          }
        } catch (error) {
          if (disposed || failed) return;
          console.error("Could not simplify background models; using full-detail geometry where necessary.", error);
        }
      }

      const meditation = poses[meditationIndex];
      closeupHeight = meditation.height;
      const eyes: { mesh: THREE.Mesh; center: THREE.Vector3 }[] = [];
      meditation.model.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.Material) ||
            object.material.name !== "Double Sided Material") return;
        eyes.push({ mesh: object, center: new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3()) });
      });
      if (eyes.length) {
        const center = eyes.reduce((sum, eye) => sum.add(eye.center), new THREE.Vector3()).divideScalar(eyes.length);
        eyes.forEach((eye) => {
          eye.mesh.position.x -= THREE.MathUtils.clamp(center.x, -meditation.height * 0.01, meditation.height * 0.01)
            + Math.sign(eye.center.x - center.x) * meditation.height * 0.009;
          eye.mesh.position.y -= meditation.height * 0.018;
          eye.mesh.position.z += meditation.height * 0.01;
        });
        meditation.model.updateMatrixWorld(true);
        const centers = eyes.map(({ mesh }) => new THREE.Box3().setFromObject(mesh).getCenter(new THREE.Vector3()));
        centers.sort((a, b) => a.x - b.x);
        if (centers.length > 1) {
          const first = centers[0];
          const last = centers[centers.length - 1];
          closeupModel.rotation.z = -Math.atan2(last.y - first.y, last.x - first.x);
        }
        const eyeCenter = centers.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(centers.length);
        closeupEyeX = eyeCenter.applyEuler(closeupModel.rotation).x;
      }
      closeupModel.add(meditation.model);
      model = models[0];
      const points = variant === "large"
        ? faces.map(({ x, y }) => ({ x: (x - (wordWidth - 1) / 2) * 2 + (wordWidth - 1) / 2, y: y * 2, z: 0 }))
        : wordPoints;
      const modelHeight = variant === "large" ? 0.84 : 0.42;
      const boundsMatrix = new THREE.Matrix4();
      const boundsScale = new THREE.Vector3();
      const candidates = points.map(({ x, y, z }, index) => {
        const random = (seed: number) => fraction(Math.sin(index * 127.1 + seed * 311.7) * 43758.5453);
        const poseIndex = Math.floor(random(11) * poses.length);
        const pose = poses[poseIndex];
        const position = new THREE.Vector3(
          x - (wordWidth - 1) / 2 + (random(1) - 0.5) * 0.22,
          y + (random(2) - 0.5) * 0.22,
          z + (random(3) - 0.5) * 0.22,
        );
        const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(
          (random(4) - 0.5) * 0.36,
          (random(5) - 0.5) * 0.56,
          (random(6) - 0.5) * 0.4,
        ));
        const scale = modelHeight * (0.9 + random(7) * 0.2);
        const radius = pose.radius * scale;
        const margin = 0.009 + radius * 0.045 + 0.003;
        const localBounds = new THREE.Box3(pose.size.clone().multiplyScalar(-0.5), pose.size.clone().multiplyScalar(0.5));
        const box = localBounds.clone().applyMatrix4(boundsMatrix.compose(position, rotation, boundsScale.setScalar(scale))).expandByScalar(margin);
        return {
          position, rotation, scale, poseIndex, bounds: box,
          flightDirection: new THREE.Vector2(
            Math.cos(random(12) * Math.PI * 2),
            Math.sin(random(12) * Math.PI * 2),
          ),
          flightDepth: 105 + random(13) * 55,
          flightDelay: random(14) * 0.08,
          flightEnd: 0.74 + random(17) * 0.26,
          flightAxis: new THREE.Vector3(random(18) - 0.5, random(19) - 0.5, random(20) - 0.5).normalize(),
          flightTurns: (random(21) < 0.5 ? -1 : 1) * Math.PI * (2 + random(22)),
          flightCurve: (random(23) - 0.5) * 2,
          flightDistance: 1.7 + random(24) * 1.0,
          tint: pastelTint(random(15), random(16)),
        };
      });
      // The padded bounds cover idle translation and rotation without requiring collision physics.
      const maxRadius = Math.max(...poses.map((pose) => pose.radius)) * modelHeight * 1.1;
      const formation = separateWordModels(candidates, (maxRadius + 0.009 + maxRadius * 0.045 + 0.003) * 2);
      const floatDistance = 0.65;
      const floatPadding = Math.sqrt(3) * floatDistance + 0.02;
      const backgroundRadius = (point: typeof backgroundPoints[number]) => point.size * poses[point.poseIndex].radius + floatPadding;
      const activeBackgroundPoints = variant === "original"
        ? separateModels(backgroundPoints, (point) => new THREE.Vector3(
          point.x * 48 * point.distance,
          point.y * 48 * point.distance,
          cameraDistance + point.z * 48 * point.distance,
        ), backgroundRadius, 2 * Math.max(...poses.map((pose) => pose.radius)) + floatPadding)
        : [];
      const introMeshes: { mesh: THREE.InstancedMesh; full: THREE.BufferGeometry; simplified: THREE.BufferGeometry }[] = [];
      const groups = poses.map((pose, poseIndex) => {
        const wordCount = formation.filter((point) => point.poseIndex === poseIndex).length;
        const backgroundCount = activeBackgroundPoints.filter((point) => point.poseIndex === poseIndex).length;
        const wordMatrix = new THREE.InstancedBufferAttribute(new Float32Array(wordCount * 16), 16);
        wordMatrix.setUsage(THREE.DynamicDrawUsage);
        const wordColors = new THREE.InstancedBufferAttribute(new Float32Array(wordCount * 3), 3);
        const backgroundMatrix = variant === "original"
          ? new THREE.InstancedBufferAttribute(new Float32Array(backgroundCount * 16), 16)
          : null;
        const backgroundEyeMatrix = variant === "original"
          ? new THREE.InstancedBufferAttribute(new Float32Array(backgroundCount * 16), 16)
          : null;
        const backgroundColors = variant === "original"
          ? new THREE.InstancedBufferAttribute(new Float32Array(backgroundCount * 3), 3)
          : null;
        backgroundMatrix?.setUsage(THREE.DynamicDrawUsage);
        backgroundEyeMatrix?.setUsage(THREE.DynamicDrawUsage);
        backgroundColors?.setUsage(THREE.DynamicDrawUsage);
        const wordMeshes: THREE.InstancedMesh[] = [];
        const backgroundBodies: THREE.InstancedMesh[] = [];
        const backgroundEyes: THREE.InstancedMesh[] = [];
        pose.parts.forEach(({ geometry, material }) => {
          const mesh = new THREE.InstancedMesh(geometry, material, wordCount);
          mesh.instanceMatrix = wordMatrix;
          if (material.name !== "Double Sided Material") mesh.instanceColor = wordColors;
          mesh.frustumCulled = false;
          word.add(mesh);
          instances.push(mesh);
          wordMeshes.push(mesh);
          const simplified = backgroundGeometries.get(geometry);
          if (simplified) introMeshes.push({ mesh, full: geometry, simplified });
          if (backgroundMatrix && backgroundEyeMatrix) {
            const dimmed = material.clone();
            dimmed.transparent = false;
            dimmed.opacity = 1;
            dimmed.depthWrite = true;
            if ((material instanceof THREE.MeshStandardMaterial && dimmed instanceof THREE.MeshStandardMaterial) ||
                (material instanceof THREE.MeshBasicMaterial && dimmed instanceof THREE.MeshBasicMaterial)) {
              backgroundColorPairs.push({ source: material, background: dimmed });
            }
            if ("emissive" in dimmed && dimmed.emissive instanceof THREE.Color) dimmed.emissive.multiplyScalar(0.12);
            const backgroundMesh = new THREE.InstancedMesh(backgroundGeometries.get(geometry) ?? geometry, dimmed, backgroundCount);
            const isEye = material.name === "Double Sided Material";
            backgroundMesh.instanceMatrix = isEye ? backgroundEyeMatrix : backgroundMatrix;
            if (!isEye) backgroundMesh.instanceColor = backgroundColors;
            backgroundMesh.count = 0;
            backgroundMesh.frustumCulled = false;
            backgroundScene.add(backgroundMesh);
            backgroundInstances.push(backgroundMesh);
            (isEye ? backgroundEyes : backgroundBodies).push(backgroundMesh);
            backgroundMaterials.push(dimmed);
          }
        });
        hitGroups.push({ mesh: wordMeshes[0], radius: pose.radius });
        return { wordMatrix, wordColors, wordMeshes, backgroundMatrix, backgroundEyeMatrix, backgroundColors, backgroundBodies, backgroundEyes };
      });
      const colorIndices = poses.map(() => 0);
      formation.forEach((point) => {
        groups[point.poseIndex].wordColors.setXYZ(colorIndices[point.poseIndex]++, point.tint.r, point.tint.g, point.tint.b);
      });
      const position = new THREE.Vector3();
      const rotation = new THREE.Quaternion();
      const spin = new THREE.Quaternion();
      const angles = new THREE.Euler();
      const size = new THREE.Vector3();
      const transform = new THREE.Matrix4();
      const facing = new THREE.Matrix4();
      const up = new THREE.Vector3(0, 1, 0);
      const frustum = new THREE.Frustum();
      const projection = new THREE.Matrix4();
      const backgroundBounds = new THREE.Sphere();
      const indices = poses.map(() => 0);
      let simplifiedWord = false;
      if (variant === "original") updateBackground = (time) => {
        const reveal = THREE.MathUtils.clamp((introProgress - backgroundRevealStart) / (backgroundRevealEnd - backgroundRevealStart), 0, 1);
        const tunnel = THREE.MathUtils.smoothstep(reveal, 0, 1);
        const radius = 48 * (0.82 + 0.18 * tunnel);
        camera.fov = baseLookFov * (1.18 - 0.18 * tunnel);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        const visibleCounts = poses.map(() => 0);
        const visibleEyeCounts = poses.map(() => 0);
        activeBackgroundPoints.forEach((point) => {
          const delay = point.turnDelay * 2.5;
          const entrance = THREE.MathUtils.clamp((reveal - delay) / (1 - delay), 0, 1);
          if (entrance === 0) return;
          position.set(
            point.x * radius * point.distance,
            point.y * radius * point.distance,
            cameraDistance + point.z * radius * point.distance,
          );
          backgroundBounds.center.copy(position);
          backgroundBounds.radius = point.size * 2 + 1;
          if (!frustum.intersectsSphere(backgroundBounds)) return;
          position.x += Math.sin(time * 0.08 + point.phase) * floatDistance;
          position.y += Math.cos(time * 0.065 + point.phase * 1.3) * floatDistance;
          position.z += Math.sin(time * 0.07 + point.phase * 0.7) * floatDistance;
          angles.set(
            point.rotation.x + Math.sin(time * 0.08 + point.phase) * 0.05,
            point.rotation.y + Math.sin(time * 0.1 + point.phase) * 0.08 * point.direction,
            point.rotation.z + Math.sin(time * 0.06 + point.phase) * 0.05,
          );
          size.setScalar(point.size * THREE.MathUtils.smoothstep(entrance, 0, 0.35));
          rotation.setFromRotationMatrix(facing.lookAt(camera.position, position, up)).multiply(spin.setFromEuler(angles));
          const turn = THREE.MathUtils.smoothstep(entrance, 0.1, 0.92);
          if (turn < 1) {
            rotation.multiply(spin.setFromAxisAngle(up, point.direction * Math.PI * (1 - turn)));
          }
          transform.compose(position, rotation, size);
          const group = groups[point.poseIndex];
          const index = visibleCounts[point.poseIndex]++;
          group.backgroundBodies[0].setMatrixAt(index, transform);
          group.backgroundColors?.setXYZ(index, point.tint.r, point.tint.g, point.tint.b);
          if (turn === 1) {
            group.backgroundEyes[0].setMatrixAt(visibleEyeCounts[point.poseIndex]++, transform);
          }
        });
        groups.forEach((group, index) => {
          group.backgroundBodies.forEach((mesh) => { mesh.count = visibleCounts[index]; });
          group.backgroundEyes.forEach((mesh) => { mesh.count = visibleEyeCounts[index]; });
          if (group.backgroundMatrix) group.backgroundMatrix.needsUpdate = true;
          if (group.backgroundEyeMatrix) group.backgroundEyeMatrix.needsUpdate = true;
          if (group.backgroundColors) group.backgroundColors.needsUpdate = true;
        });
      };
      updateFormation = (progress, time, floatAmount) => {
        const formationProgress = Math.min(progress / wordFormationEnd, 1);
        const useSimplifiedWord = formationProgress < 1;
        if (useSimplifiedWord !== simplifiedWord) {
          simplifiedWord = useSimplifiedWord;
          introMeshes.forEach(({ mesh, full, simplified }) => { mesh.geometry = simplifiedWord ? simplified : full; });
        }
        const floating = floatAmount * THREE.MathUtils.smoothstep(formationProgress, 0.85, 1);
        const halfHeight = viewHeight / (2 * initialWordScale);
        const halfWidth = halfHeight * viewAspect;
        indices.fill(0);
        formation.forEach((point, index) => {
          const directionX = point.flightDirection.x;
          const directionY = point.flightDirection.y;
          const flight = THREE.MathUtils.smoothstep(formationProgress, point.flightDelay, point.flightEnd);
          const curve = Math.sin(Math.PI * flight) * (1 - flight) * point.flightCurve;
          const startDistance = point.flightDistance * 0.82 * (1 - point.flightDepth * initialWordScale / spinDistance);
          position.set(
            (directionX * startDistance - directionY * curve * 0.2) * halfWidth,
            (directionY * startDistance + directionX * curve * 0.2) * halfHeight,
            point.flightDepth,
          ).lerp(point.position, flight);
          rotation.copy(point.rotation).multiply(spin.setFromAxisAngle(point.flightAxis, point.flightTurns * (1 - flight)));
          if (floating) {
            position.x += Math.sin(time * 0.7 + index * 2.31) * 0.009 * floating;
            position.y += Math.sin(time * 0.9 + index * 1.73) * 0.009 * floating;
            position.z += Math.sin(time * 0.8 + index * 3.17) * 0.009 * floating;
            angles.set(
              Math.sin(time * 0.6 + index * 1.13) * 0.015 * floating,
              Math.sin(time * 0.7 + index * 2.47) * 0.015 * floating,
              Math.sin(time * 0.8 + index * 3.83) * 0.015 * floating,
            );
            rotation.multiply(spin.setFromEuler(angles));
          }
          transform.compose(position, rotation, size.setScalar(point.scale));
          groups[point.poseIndex].wordMeshes[0].setMatrixAt(indices[point.poseIndex]++, transform);
        });
        groups.forEach((group) => { group.wordMatrix.needsUpdate = true; });
        spinCamera.fov = baseSpinFov * (0.82 + 0.18 * THREE.MathUtils.smoothstep(formationProgress, 0, 1));
        spinCamera.updateProjectionMatrix();
      };
      introProgress = reducedMotion.matches ? 1 : 0;
      updateFormation(introProgress, elapsed, reducedMotion.matches ? 0 : 1);
      updateTheme();
      resize();
      setStatus("ready");
      start();
    }).catch((error: unknown) => {
      if (disposed || failed) return;
      console.error("Could not initialize the 3D hero models.", error);
      failed = true;
      setStatus("error");
    });

    return () => {
      disposed = true;
      stopNote(0.05);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(renderFrame);
      changeViewRef.current = null;
      startNoteRef.current = null;
      stopNoteRef.current = null;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("lostpointercapture", endDrag);
      canvas.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("blur", onBlur);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("contextmenu", onContextMenu);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("mr-bill:replay-intro", replayFormation);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change", onMotionChange);
      backgroundInstances.forEach((mesh) => mesh.dispose());
      backgroundMaterials.forEach((material) => material.dispose());
      instances.forEach((mesh) => mesh.dispose());
      mergedGeometries.forEach((geometry) => geometry.dispose());
      loadedModels.forEach(disposeModel);
      eyeMaterials.forEach((_, original) => original.dispose());
      backgroundComposer?.passes.forEach((pass) => pass.dispose());
      backgroundComposer?.dispose();
      if (audioContext && audioContext.state !== "closed") {
        void audioContext.close().catch((error: unknown) => console.error("Could not close the audio context.", error));
      }
      renderer.dispose();
      canvas.remove();
    };
  }, [variant]);

  return (
    <div className="hero-model" ref={containerRef} data-zoom-mode={zoomMode && status === "ready"}>
      {status !== "ready" && (
        <p className="hero-model-status" role="status" ref={statusRef}>
          {status === "loading" ? "Loading 3D preview..." : "3D preview is unavailable in this browser."}
        </p>
      )}
      <p className="sr-only" id="hero-spin-instructions">
        Click or tap the word to spin it, or the background to look around.
        Drag, right-drag, or use arrow keys to rotate the selected view.
        In zoom mode, use the wheel or swipe vertically to zoom. Drag with two fingers to change the view.
        Look behind you and hold the large model to play the selected note. Hold P to play it with the keyboard.
        Choose a note and octave, or enter a frequency in hertz. The note and octave show the nearest pitch for a custom frequency.
        Very low frequencies need speakers or headphones capable of reproducing bass.
        Press Enter to switch views.
        Use plus and minus to zoom, Home to reset, or Escape to return to page scrolling.
      </p>
      <div className="hero-model-controls">
        <button
          type="button"
          aria-expanded={controlsOpen}
          aria-controls="hero-control-panel"
          onClick={() => {
            if (controlsOpen) stopNoteRef.current?.();
            setControlsOpen(!controlsOpen);
          }}
        >
          {controlsOpen ? "Hide controls" : "Show controls"}
        </button>
        <div className="hero-model-control-panel" id="hero-control-panel" hidden={!controlsOpen}>
        <button
          className="hero-scroll-toggle"
          type="button"
          aria-label="Zoom mode"
          aria-pressed={zoomMode}
          disabled={status !== "ready"}
          title={zoomMode ? "Switch to page scrolling" : "Switch to model zoom"}
          onClick={() => changeZoomMode(!zoomMode)}
        >
          {zoomMode ? "Scroll: zoom" : "Scroll: page"}
        </button>
        <button
          className="hero-view-toggle"
          type="button"
          aria-label="Spin mode"
          aria-pressed={spinMode}
          disabled={status !== "ready"}
          title={spinMode ? "Switch to looking around" : "Switch to spinning the word"}
          onClick={() => changeViewMode(!spinMode)}
        >
          {spinMode ? "View: spin" : "View: look"}
        </button>
        {sceneSwitch}
        <button
          type="button"
          aria-label="Sound"
          aria-pressed={soundEnabled}
          disabled={status !== "ready"}
          onClick={() => {
            const enabled = !soundEnabled;
            soundEnabledRef.current = enabled;
            if (!enabled) stopNoteRef.current?.(0.05);
            setSoundEnabled(enabled);
          }}
        >
          {soundEnabled ? "Sound: on" : "Sound: off"}
        </button>
        <label className="hero-note-selector">
          Note
          <select
            aria-label="Bass note"
            value={selectedNote}
            disabled={status !== "ready"}
            onChange={(event) => choosePitch(Number(event.target.value), octave)}
          >
            {pluckNotes.map((note, index) => <option key={note} value={index}>{note}</option>)}
          </select>
        </label>
        <label className="hero-note-selector">
          Octave
          <select
            aria-label="Bass octave"
            value={octave}
            disabled={status !== "ready"}
            onChange={(event) => choosePitch(selectedNote, Number(event.target.value))}
          >
            {[0, 1, 2, 3].map((value) => <option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label className="hero-note-selector">
          Hz
          <input
            aria-label="Bass frequency in hertz"
            type="number"
            min="16"
            max="250"
            step="0.01"
            value={frequency}
            disabled={status !== "ready"}
            aria-invalid={frequencyInvalid}
            onChange={(event) => {
              const value = event.target.value;
              const number = Number(value);
              const valid = value.trim() !== "" && Number.isFinite(number) && number >= 16 && number <= 250;
              setFrequency(value);
              frequencyRef.current = valid ? number : null;
              if (valid) {
                const midi = THREE.MathUtils.clamp(Math.round(69 + 12 * Math.log2(number / 440)), 12, 59);
                setSelectedNote(midi % 12);
                setOctave(Math.floor(midi / 12) - 1);
              }
            }}
          />
        </label>
        <button
          type="button"
          disabled={status !== "ready" || frequencyInvalid || !soundEnabled}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.currentTarget.focus({ preventScroll: true });
            event.currentTarget.setPointerCapture(event.pointerId);
            startNoteRef.current?.();
          }}
          onPointerUp={() => stopNoteRef.current?.()}
          onPointerCancel={() => stopNoteRef.current?.()}
          onLostPointerCapture={() => stopNoteRef.current?.()}
          onKeyDown={(event) => {
            if (event.key !== " " && event.key !== "Enter") return;
            event.preventDefault();
            if (!event.repeat) startNoteRef.current?.();
          }}
          onKeyUp={(event) => {
            if (event.key !== " " && event.key !== "Enter") return;
            event.preventDefault();
            stopNoteRef.current?.();
          }}
          onBlur={() => stopNoteRef.current?.()}
        >
          Hold to play
        </button>
        </div>
        {frequencyInvalid && <span className="hero-sound-status" role="status">Enter a frequency from 16 to 250 Hz.</span>}
        {soundError && <span className="hero-sound-status" role="status">Sound is unavailable in this browser.</span>}
      </div>
    </div>
  );
}
