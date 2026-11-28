"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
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
const largeWordPoints: { x: number; y: number; z: number }[] = [];
let column = 0;
letters.forEach((letter, letterIndex) => {
  letter.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell !== "1") return;
      largeWordPoints.push({ x: column + x, y: 3 - y, z: 0 });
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
    addFacePoint(x - 0.22, y);
    addFacePoint(x + 0.22, y);
  }
  if (horizontal) {
    addFacePoint(x, y - 0.22);
    addFacePoint(x, y + 0.22);
  }
  if (!horizontal && !vertical) {
    const descending = strokeKeys.has(`${x - 0.5},${y + 0.5}`) || strokeKeys.has(`${x + 0.5},${y - 0.5}`);
    const offsetY = descending ? 0.16 : -0.16;
    addFacePoint(x - 0.16, y - offsetY);
    addFacePoint(x + 0.16, y + offsetY);
  }
});
const fraction = (value: number) => value - Math.floor(value);
const faces = [...facePoints.values()];
const wordPoints = faces.flatMap(({ x, y }) =>
  [-0.75, 0, 0.75].map((z) => ({ x, y, z })),
);
faces.forEach(({ x, y }, index) => {
  [-0.5625, -0.375, -0.1875, 0.1875, 0.375, 0.5625].forEach((z, layer) => {
    const random = (seed: number) => fraction(Math.sin(index * 127.1 + layer * 311.7 + seed * 74.7) * 43758.5453);
    if (random(1) < 0.35) {
      wordPoints.push({ x: x + (random(2) - 0.5) * 0.2, y: y + (random(3) - 0.5) * 0.2, z: z + (random(4) - 0.5) * 0.12 });
    }
  });
});
const backgroundCount = 2400;
const backgroundPoints = Array.from({ length: backgroundCount }, (_, index) => {
  const random = (seed: number) => fraction(Math.sin(index * 127.1 + seed * 311.7) * 43758.5453);
  const y = 1 - 2 * (index + 0.5) / backgroundCount;
  const ring = Math.sqrt(1 - y * y);
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  return {
    x: Math.cos(angle) * ring,
    y,
    z: Math.sin(angle) * ring,
    distance: 0.8 + random(3) * 0.4,
    size: 0.5 + random(4) ** 2 * 1.5,
    phase: random(5) * Math.PI * 2,
    rotation: new THREE.Euler(random(6) * Math.PI * 2, random(7) * Math.PI * 2, random(8) * Math.PI * 2),
    direction: index % 2 ? 1 : -1,
  };
});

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

export default function PrismScene({
  variant = "original",
  sceneSwitch,
}: {
  variant?: "original" | "large";
  sceneSwitch?: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const zoomModeRef = useRef(true);
  const spinModeRef = useRef(true);
  const changeViewRef = useRef<((spin: boolean) => void) | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [zoomMode, setZoomMode] = useState(true);
  const [spinMode, setSpinMode] = useState(true);

  const changeZoomMode = (enabled: boolean) => {
    zoomModeRef.current = enabled;
    setZoomMode(enabled);
  };
  const changeViewMode = (spin: boolean) => {
    spinModeRef.current = spin;
    setSpinMode(spin);
    changeViewRef.current?.(spin);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch (error) {
      console.error("Could not initialize the 3D hero.", error);
      if (statusRef.current) statusRef.current.textContent = "3D preview is unavailable in this browser.";
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute("role", "group");
    canvas.setAttribute("aria-label", "Mr. Bill word made of 3D creatures");
    canvas.setAttribute("aria-describedby", "hero-spin-instructions");
    canvas.setAttribute("title", spinModeRef.current ? "Right-drag to spin the word" : "Right-drag to look around");
    container.prepend(canvas);

    const scene = new THREE.Scene();
    const backgroundScene = new THREE.Scene();
    const cameraDistance = 32;
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 600);
    camera.position.z = cameraDistance;
    const spinDistance = 256;
    const spinCamera = new THREE.PerspectiveCamera(45, 1, 8, 600);
    spinCamera.position.z = spinDistance;
    const word = new THREE.Group();
    const initialWordScale = 0.7;
    word.scale.setScalar(initialWordScale);
    scene.add(word);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x44525e, 2));
    const light = new THREE.DirectionalLight(0xffffff, 2.5);
    light.position.set(-3, 5, 6);
    scene.add(light);
    backgroundScene.add(new THREE.HemisphereLight(0xffffff, 0x44525e, 2), light.clone());
    camera.rotation.order = "YXZ";
    const savedLook = new THREE.Euler(0, 0, 0, "YXZ");
    const savedSpin = new THREE.Quaternion();
    const rotationStep = new THREE.Quaternion();
    const horizontalAxis = new THREE.Vector3(0, 1, 0);
    const verticalAxis = new THREE.Vector3(1, 0, 0);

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
    let updateFormation: ((progress: number, time: number, floatAmount: number) => void) | null = null;
    let updateBackground: ((time: number) => void) | null = null;
    let lastFormationTime = 0;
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
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const render = () => {
      if (failed || renderFrame) return;
      renderFrame = requestAnimationFrame(() => {
        renderFrame = 0;
        if (failed) return;
        if (backgroundDirty) {
          updateBackground?.(reducedMotion.matches ? 0 : elapsed);
          backgroundDirty = false;
        }
        renderer.clear();
        if (variant === "original") {
          renderer.render(backgroundScene, camera);
          // Keep the word readable while retaining depth within the background field.
          renderer.clearDepth();
        }
        renderer.render(scene, spinModeRef.current ? spinCamera : camera);
      });
    };
    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      const aspect = width / height;
      const viewHeight = Math.max(11, (wordWidth + 3) / aspect);
      camera.aspect = aspect;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(viewHeight / (2 * cameraDistance)));
      camera.updateProjectionMatrix();
      spinCamera.aspect = aspect;
      spinCamera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(viewHeight / (2 * spinDistance)));
      spinCamera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      updateBackground?.(reducedMotion.matches ? 0 : elapsed);
      render();
    };
    const animate = (time: number) => {
      frame = 0;
      if (!visible || reducedMotion.matches || failed) return;
      const delta = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
      previousTime = time;
      elapsed += delta;
      if (introProgress < 1) {
        introProgress = Math.min(1, introProgress + delta / 2.4);
      }
      if (time - lastFormationTime >= 1000 / 30) {
        updateFormation?.(introProgress, elapsed, 1);
        updateBackground?.(elapsed);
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
    const onMotionChange = () => {
      if (reducedMotion.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        introProgress = 1;
        updateFormation?.(1, elapsed, 0);
        updateBackground?.(0);
        render();
      } else {
        start();
      }
    };
    const rotate = (horizontal: number, vertical = 0) => {
      if (spinModeRef.current) {
        word.quaternion.premultiply(rotationStep.setFromAxisAngle(horizontalAxis, horizontal));
        word.quaternion.premultiply(rotationStep.setFromAxisAngle(verticalAxis, vertical));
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
    changeViewRef.current = (spin) => {
      if (spin) {
        savedLook.copy(camera.rotation);
        camera.rotation.set(0, 0, 0, "YXZ");
        word.quaternion.copy(savedSpin);
      } else {
        savedSpin.copy(word.quaternion);
        word.quaternion.identity();
        camera.rotation.copy(savedLook);
      }
      canvas.setAttribute("title", spin ? "Right-drag to spin the word" : "Right-drag to look around");
      backgroundDirty = true;
      render();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!model || failed || (event.pointerType === "mouse" ? event.button !== 2 : event.button !== 0)) return;
      if (pointerId !== null) {
        if (event.pointerType === "touch" && zoomModeRef.current && touches.size === 1) {
          touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
          const [first, second] = [...touches.values()];
          previousX = (first.x + second.x) / 2;
          previousY = (first.y + second.y) / 2;
          canvas.setPointerCapture(event.pointerId);
        }
        return;
      }
      pointerId = event.pointerId;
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
      if (event.key === "ArrowLeft") rotateLeft();
      else if (event.key === "ArrowRight") rotateRight();
      else if (event.key === "ArrowUp") rotateUp();
      else if (event.key === "ArrowDown") rotateDown();
      else if (event.key === "+" || event.key === "=") zoomInModel();
      else if (event.key === "-") zoomOutModel();
      else if (event.key === "Home") resetView();
      else if (event.key === "Escape" && zoomModeRef.current) changeZoomMode(false);
      else return;
      event.preventDefault();
    };
    const onWheel = (event: WheelEvent) => {
      if (!zoomModeRef.current || !model || failed || event.ctrlKey || event.metaKey) return;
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
      changeViewMode(true);
      changeZoomMode(true);
      elapsed = 0;
      previousTime = 0;
      lastFormationTime = 0;
      resetView(initialWordScale * 0.9);
      introProgress = reducedMotion.matches ? 1 : 0;
      updateFormation?.(introProgress, elapsed, reducedMotion.matches ? 0 : 1);
      render();
      start();
    };
    const onContextLost = (event: Event) => {
      event.preventDefault();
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
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("contextmenu", onContextMenu);
    canvas.addEventListener("webglcontextlost", onContextLost);
    window.addEventListener("mr-bill:replay-intro", replayFormation);
    reducedMotion.addEventListener("change", onMotionChange);

    new GLTFLoader().load("/assets/models/slmn_creature_optimized.glb", (gltf) => {
      if (disposed || failed) {
        disposeModel(gltf.scene);
        return;
      }
      model = gltf.scene;
      model.rotation.x = -Math.PI / 2;
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const height = bounds.getSize(new THREE.Vector3()).y;
      model.position.sub(bounds.getCenter(new THREE.Vector3()));
      model.updateMatrixWorld(true);
      const points = variant === "large" ? largeWordPoints : wordPoints;
      const scale = (variant === "large" ? 1.8 : 0.35) / height;
      const jitter = variant === "large" ? 0.04 : 0.12;
      const formation = points.map(({ x, y, z }, index) => ({
        position: new THREE.Vector3(
          x - (wordWidth - 1) / 2 + Math.sin(index * 2.31) * jitter,
          y + Math.sin(index * 1.73) * (variant === "large" ? 0.04 : 0.13),
          z + Math.sin(index * 3.17) * (variant === "large" ? 0.04 : 0.15),
        ),
        rotation: new THREE.Quaternion().setFromEuler(new THREE.Euler(
          Math.sin(index * 1.13) * 0.18,
          Math.sin(index * 2.47) * 0.28,
          Math.sin(index * 3.83) * 0.2,
        )),
        offset: new THREE.Vector3(
          Math.sin(index * 1.71) * 8,
          Math.sin(index * 2.19) * 8,
          Math.cos(index * 1.37) * 12,
        ),
        spin: new THREE.Vector3(
          Math.sin(index * 2.51) * Math.PI * 3,
          Math.cos(index * 1.87) * Math.PI * 3,
          Math.sin(index * 3.11) * Math.PI * 3,
        ),
      }));
      const geometriesByMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
      model.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || !(object.material instanceof THREE.Material)) return;
        const geometries = geometriesByMaterial.get(object.material) ?? [];
        geometries.push(object.geometry.clone().applyMatrix4(object.matrixWorld));
        geometriesByMaterial.set(object.material, geometries);
      });
      const merged: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
      for (const [material, geometries] of geometriesByMaterial) {
        const geometry = mergeGeometries(geometries);
        if (!geometry) {
          geometriesByMaterial.forEach((parts) => parts.forEach((part) => part.dispose()));
          merged.forEach((part) => part.geometry.dispose());
          console.error("Could not combine the 3D hero model meshes.");
          failed = true;
          setStatus("error");
          return;
        }
        merged.push({ geometry, material });
      }
      geometriesByMaterial.forEach((parts) => parts.forEach((part) => part.dispose()));
      if (!merged.length) {
        console.error("The 3D hero model contains no supported meshes.");
        failed = true;
        setStatus("error");
        return;
      }
      const instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(points.length * 16), 16);
      instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const backgroundMatrix = variant === "original"
        ? new THREE.InstancedBufferAttribute(new Float32Array(backgroundPoints.length * 16), 16)
        : null;
      backgroundMatrix?.setUsage(THREE.DynamicDrawUsage);
      merged.forEach(({ geometry, material }) => {
        const mesh = new THREE.InstancedMesh(geometry, material, points.length);
        mesh.instanceMatrix = instanceMatrix;
        mesh.frustumCulled = false;
        word.add(mesh);
        instances.push(mesh);

        if (backgroundMatrix) {
          const dimmed = material.clone();
          if ("color" in dimmed && dimmed.color instanceof THREE.Color) dimmed.color.multiplyScalar(0.12);
          if ("emissive" in dimmed && dimmed.emissive instanceof THREE.Color) dimmed.emissive.multiplyScalar(0.12);
          const backgroundMesh = new THREE.InstancedMesh(geometry, dimmed, backgroundPoints.length);
          backgroundMesh.instanceMatrix = backgroundMatrix;
          backgroundMesh.frustumCulled = false;
          backgroundScene.add(backgroundMesh);
          backgroundInstances.push(backgroundMesh);
          backgroundMaterials.push(dimmed);
        }
      });
      const position = new THREE.Vector3();
      const rotation = new THREE.Quaternion();
      const spin = new THREE.Quaternion();
      const angles = new THREE.Euler();
      const size = new THREE.Vector3(scale, scale, scale);
      const transform = new THREE.Matrix4();
      const frustum = new THREE.Frustum();
      const projection = new THREE.Matrix4();
      const backgroundBounds = new THREE.Sphere();
      if (backgroundMatrix) updateBackground = (time) => {
        const radius = 48;
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
        let visibleCount = 0;
        backgroundPoints.forEach((point) => {
          position.set(
            point.x * radius * point.distance,
            point.y * radius * point.distance,
            cameraDistance + point.z * radius * point.distance,
          );
          backgroundBounds.center.copy(position);
          backgroundBounds.radius = point.size * 2 + 1;
          if (!frustum.intersectsSphere(backgroundBounds)) return;
          position.x += Math.sin(time * 0.17 + point.phase);
          position.y += Math.cos(time * 0.13 + point.phase);
          position.z += Math.sin(time * 0.15 + point.phase) * 0.8;
          angles.set(
            point.rotation.x + time * 0.08 * point.direction,
            point.rotation.y + time * 0.1,
            point.rotation.z + time * 0.06 * point.direction,
          );
          size.setScalar(point.size / height);
          transform.compose(position, rotation.setFromEuler(angles), size);
          backgroundInstances[0].setMatrixAt(visibleCount, transform);
          visibleCount++;
        });
        backgroundInstances.forEach((mesh) => { mesh.count = visibleCount; });
        backgroundMatrix.needsUpdate = true;
      };
      updateFormation = (progress, time, floatAmount) => {
        const remaining = 1 - progress;
        const distance = remaining * remaining * remaining;
        const floating = floatAmount * THREE.MathUtils.smoothstep(progress, 0.7, 1);
        size.setScalar(scale);
        formation.forEach((point, index) => {
          position.copy(point.position).addScaledVector(point.offset, distance);
          position.x += Math.sin(time * 0.7 + index * 2.31) * 0.04 * floating;
          position.y += Math.sin(time * 0.9 + index * 1.73) * 0.05 * floating;
          position.z += Math.sin(time * 0.8 + index * 3.17) * 0.05 * floating;
          angles.set(
            point.spin.x * remaining + Math.sin(time * 0.6 + index * 1.13) * 0.04 * floating,
            point.spin.y * remaining + Math.sin(time * 0.7 + index * 2.47) * 0.04 * floating,
            point.spin.z * remaining + Math.sin(time * 0.8 + index * 3.83) * 0.04 * floating,
          );
          rotation.copy(point.rotation).multiply(spin.setFromEuler(angles));
          transform.compose(position, rotation, size);
          instances[0].setMatrixAt(index, transform);
        });
        instanceMatrix.needsUpdate = true;
      };
      introProgress = reducedMotion.matches ? 1 : 0;
      updateFormation(introProgress, elapsed, reducedMotion.matches ? 0 : 1);
      resize();
      setStatus("ready");
      start();
    }, undefined, (error) => {
      if (disposed) return;
      console.error("Could not load the 3D hero model.", error);
      failed = true;
      setStatus("error");
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      cancelAnimationFrame(renderFrame);
      changeViewRef.current = null;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("lostpointercapture", endDrag);
      canvas.removeEventListener("keydown", onKeyDown);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("contextmenu", onContextMenu);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("mr-bill:replay-intro", replayFormation);
      reducedMotion.removeEventListener("change", onMotionChange);
      backgroundInstances.forEach((mesh) => mesh.dispose());
      backgroundMaterials.forEach((material) => material.dispose());
      instances.forEach((mesh) => {
        mesh.geometry.dispose();
        mesh.dispose();
      });
      if (model) disposeModel(model);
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
        Right-drag or use arrow keys to look around or spin the word, depending on the selected view.
        In zoom mode, use the wheel or swipe vertically to zoom. Drag with two fingers to change the view.
        Use plus and minus to zoom, Home to reset, or Escape to return to page scrolling.
      </p>
      <div className="hero-model-controls">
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
      </div>
    </div>
  );
}
