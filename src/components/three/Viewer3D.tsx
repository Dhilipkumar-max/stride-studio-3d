"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { ModelPart } from "@/data/products";

export interface Viewer3DProps {
  /** Public path to the synced GLB, e.g. `/products/kix-circuit-trainer/model.glb`. */
  modelPath: string;
  /** Mesh name → zone map read from product.json. */
  modelParts: ModelPart[];
  /** Zone id → hex colour map (or `{ whole: hex }` for whole-model fallback). */
  colors: Record<string, string>;
  selectedPart: string;
  onSelectPart: (part: string) => void;
  autoRotate: boolean;
  resetSignal: number;
  /** Reports whether the loaded GLB actually contained named, mappable sub-meshes. */
  onPartsDetected?: (hasNamedParts: boolean) => void;
  onReady?: () => void;
  /** Increment to gently orbit/focus the camera toward the selected part. */
  focusSignal?: number;
  /** Increment to run a brief rim-highlight pulse on the updated part/material. */
  pulseSignal?: number;
}

const CAMERA_POSITION: [number, number, number] = [3.1, 1.55, 4.7];
const CAMERA_TARGET: [number, number, number] = [0, 0.62, 0];
const MODEL_TARGET_SIZE = 2.65;

interface OrbitHandle {
  reset: () => unknown;
  update: () => unknown;
  target: THREE.Vector3;
}

const FOCUS_DURATION_MS = 750;

interface FocusAnimation {
  start: number;
  fromPosition: THREE.Vector3;
  toPosition: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
}

/**
 * Keeps the camera framing consistent, lets the toolbar reset the orbit, and gently
 * swings toward the selected part when a customization action fires.
 */
function CameraRig({
  autoRotate,
  resetSignal,
  focusPoint,
  focusSignal = 0,
}: {
  autoRotate: boolean;
  resetSignal: number;
  focusPoint: THREE.Vector3 | null;
  focusSignal?: number;
}) {
  const controls = useRef<OrbitHandle | null>(null);
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const skipInitialReset = useRef(true);
  const lastFocusSignal = useRef(0);
  const focusAnimation = useRef<FocusAnimation | null>(null);
  const focusSignalRef = useRef(focusSignal);

  useEffect(() => {
    focusSignalRef.current = focusSignal;
  }, [focusSignal]);

  useEffect(() => {
    if (skipInitialReset.current) {
      skipInitialReset.current = false;
      return;
    }
    focusAnimation.current = null;
    lastFocusSignal.current = focusSignalRef.current;
    const handle = controls.current;
    if (!handle) return;
    camera.position.set(...CAMERA_POSITION);
    handle.target.set(...CAMERA_TARGET);
    handle.update();
  }, [resetSignal, camera]);

  useEffect(() => {
    const element = gl.domElement;
    const cancelFocus = () => {
      focusAnimation.current = null;
    };
    element.addEventListener("pointerdown", cancelFocus);
    element.addEventListener("wheel", cancelFocus, { passive: true });
    return () => {
      element.removeEventListener("pointerdown", cancelFocus);
      element.removeEventListener("wheel", cancelFocus);
    };
  }, [gl]);

  useFrame(() => {
    const handle = controls.current;
    if (!handle) return;

    if (focusSignal > lastFocusSignal.current) {
      // Wait until the GLB has reported a focus point for the selected zone.
      if (!focusPoint) return;
      lastFocusSignal.current = focusSignal;

      const offset = camera.position.clone().sub(handle.target);
      if (offset.lengthSq() < 1e-6) offset.set(0, 0.9, 5);
      const current = new THREE.Spherical().setFromVector3(offset);
      const next = new THREE.Spherical(
        THREE.MathUtils.clamp(current.radius * 0.92, 3.2, 5.2),
        THREE.MathUtils.clamp(current.phi, 0.85, 1.35),
        current.theta + 0.32,
      );
      const target = focusPoint.clone();
      focusAnimation.current = {
        start: performance.now(),
        fromPosition: camera.position.clone(),
        toPosition: target.clone().add(new THREE.Vector3().setFromSpherical(next)),
        fromTarget: handle.target.clone(),
        toTarget: target,
      };
    }

    const animation = focusAnimation.current;
    if (!animation) return;
    const progress = Math.min(1, (performance.now() - animation.start) / FOCUS_DURATION_MS);
    const eased = 1 - Math.pow(1 - progress, 3);
    camera.position.lerpVectors(animation.fromPosition, animation.toPosition, eased);
    handle.target.lerpVectors(animation.fromTarget, animation.toTarget, eased);
    handle.update();
    if (progress >= 1) focusAnimation.current = null;
  });

  return (
    <OrbitControls
      ref={(node) => {
        controls.current = node;
      }}
      makeDefault
      target={CAMERA_TARGET}
      enableDamping
      dampingFactor={0.08}
      enablePan={false}
      autoRotate={autoRotate}
      autoRotateSpeed={1.5}
      rotateSpeed={0.85}
      zoomSpeed={0.8}
      minDistance={2.4}
      maxDistance={9.5}
      minPolarAngle={0.25}
      maxPolarAngle={Math.PI / 2 - 0.03}
    />
  );
}

interface PreparedEntry {
  mesh: THREE.Mesh;
  zone: string | null;
  materials: THREE.MeshStandardMaterial[];
}

interface PreparedScene {
  root: THREE.Group;
  entries: PreparedEntry[];
  hasNamedParts: boolean;
  /** Score centre of each named zone in world/root space, used for camera nudges. */
  zoneFocus: Record<string, THREE.Vector3>;
}

function readHex(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const raw = value.trim().replace(/^#/, "");
  return /^[0-9a-f]{6}$/i.test(raw) ? `#${raw}` : fallback;
}

/** Resolves a GLB mesh/material/parent name to a product.json zone. */
function resolveZone(mesh: THREE.Mesh, partMap: Map<string, string>, meshNames: string[]): string | null {
  const meshMaterial = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const candidates = [
    mesh.name,
    mesh.parent?.name,
    meshMaterial?.name,
    mesh.userData?.name,
    ...meshNames.filter((name) => mesh.name?.toLowerCase().includes(name.toLowerCase())),
  ].filter((value): value is string => typeof value === "string" && value.length > 0);

  for (const candidate of candidates) {
    const direct = partMap.get(candidate.toLowerCase());
    if (direct) return direct;
  }
  for (const candidate of candidates) {
    const lower = candidate.toLowerCase();
    for (const [meshName, zone] of partMap) {
      if (lower.includes(meshName)) return zone;
    }
  }
  return null;
}

/**
 * Clones the cached GLTF scene, clones every material (so the cached original is never mutated),
 * drops baked base-colour textures so per-zone colours stay accurate, and auto-fits the model.
 */
function prepareScene(scene: THREE.Object3D, modelParts: ModelPart[]): PreparedScene {
  const partMap = new Map(modelParts.map((part) => [part.mesh.toLowerCase(), part.zone]));
  const meshNames = modelParts.map((part) => part.mesh.toLowerCase());
  const source = scene.clone(true);

  source.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(source);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDimension = Math.max(size.x, size.y, size.z);

  const safeSize = Number.isFinite(maxDimension) && maxDimension > 0.0001 ? size : new THREE.Vector3(1, 1, 1);
  const safeCenter = Number.isFinite(center.x) && Number.isFinite(center.y) && Number.isFinite(center.z)
    ? center
    : new THREE.Vector3(0, 0, 0);
  const safeMinY = Number.isFinite(box.min.y) ? box.min.y : -safeSize.y / 2;
  const maxDim = Math.max(safeSize.x, safeSize.y, safeSize.z, 0.0001);
  const scale = MODEL_TARGET_SIZE / maxDim;

  const entries: PreparedEntry[] = [];
  const detectedZones = new Set<string>();

  source.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const mesh = object as THREE.Mesh;
    const originalMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const clonedMaterials = originalMaterials.map((material) => {
      const clone = material.clone() as THREE.MeshStandardMaterial;
      if (clone.map) {
        // The GLB textures are baked for the "made from" colour; remove the base-colour map
        // so material.color produces the exact zone colour chosen in the customizer.
        clone.map = null;
      }
      clone.needsUpdate = true;
      return clone;
    });
    mesh.material = Array.isArray(mesh.material) ? clonedMaterials : clonedMaterials[0];

    const zone = partMap.size > 0 ? resolveZone(mesh, partMap, meshNames) : null;
    if (zone) {
      mesh.userData.zone = zone;
      detectedZones.add(zone);
    }
    entries.push({ mesh, zone, materials: clonedMaterials });
  });

  // Centre on X/Z and rest the lowest point on the floor at y = 0.
  source.position.set(-safeCenter.x, -safeMinY, -safeCenter.z);
  const root = new THREE.Group();
  root.add(source);
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);

  // Average bounding-box centre per zone so the camera can gently aim at a named part.
  const zoneBoxes = new Map<string, THREE.Box3>();
  for (const entry of entries) {
    if (!entry.zone) continue;
    const box = new THREE.Box3().setFromObject(entry.mesh);
    if (box.isEmpty()) continue;
    const existing = zoneBoxes.get(entry.zone);
    if (existing) existing.union(box);
    else zoneBoxes.set(entry.zone, box.clone());
  }
  const zoneFocus: Record<string, THREE.Vector3> = {};
  for (const [zone, box] of zoneBoxes) {
    zoneFocus[zone] = box.getCenter(new THREE.Vector3());
  }

  return {
    root,
    entries,
    hasNamedParts: modelParts.length > 0 && detectedZones.size > 0,
    zoneFocus,
  };
}

function applyPartColors(prepared: PreparedScene, colors: Record<string, string>, selectedPart: string) {
  const firstColor = Object.values(colors)[0];
  const wholeFallback = readHex(colors.whole ?? firstColor, "#F4F4F1");

  for (const entry of prepared.entries) {
    const zoneHex = entry.zone ? readHex(colors[entry.zone], wholeFallback) : wholeFallback;
    const targetHex = prepared.hasNamedParts && entry.zone ? zoneHex : wholeFallback;
    const target = new THREE.Color(targetHex);
    const highlight = Boolean(entry.zone && entry.zone === selectedPart);

    for (const material of entry.materials) {
      material.color.copy(target);
      if ("emissive" in material) {
        // Keep emissive colour synced to the material so the pulse/rim highlight is colour-matched.
        material.emissive.copy(target);
        material.emissiveIntensity = highlight ? 0.18 : 0;
      }
    }
  }
}

function objectZone(object: THREE.Object3D): string | null {
  let current: THREE.Object3D | null = object;
  while (current) {
    const zone = current.userData?.zone;
    if (typeof zone === "string" && zone.length > 0) return zone;
    current = current.parent;
  }
  return null;
}

const PULSE_DURATION_MS = 900;
const HIGHLIGHT_INTENSITY = 0.18;

/**
 * Drives the emissive rim/pulse intensity on the prepared materials. Passing `null`
 * restores the resting highlight for the selected zone.
 */
function applyPulseIntensity(prepared: PreparedScene, selectedPart: string, pulseAmount: number | null) {
  if (pulseAmount === null) {
    for (const entry of prepared.entries) {
      const base = entry.zone && entry.zone === selectedPart ? HIGHLIGHT_INTENSITY : 0;
      for (const material of entry.materials) material.emissiveIntensity = base;
    }
    return;
  }

  const pulseZone = selectedPart && prepared.zoneFocus[selectedPart] ? selectedPart : null;
  for (const entry of prepared.entries) {
    const base = entry.zone && entry.zone === selectedPart ? HIGHLIGHT_INTENSITY : 0;
    const shouldPulse = pulseZone ? entry.zone === pulseZone : true;
    const intensity = shouldPulse ? base + pulseAmount : base;
    for (const material of entry.materials) material.emissiveIntensity = intensity;
  }
}

function GltfModel({
  modelPath,
  modelParts,
  colors,
  selectedPart,
  onSelectPart,
  onPartsDetected,
  onReady,
  pulseSignal = 0,
  onZoneFocus,
}: Omit<Viewer3DProps, "autoRotate" | "resetSignal" | "focusSignal"> & {
  onZoneFocus?: (zones: Record<string, THREE.Vector3>) => void;
}) {
  const gltf = useGLTF(modelPath, false, true);
  const prepared = useMemo(() => prepareScene(gltf.scene, modelParts), [gltf.scene, modelParts]);
  const pulse = useRef({ active: false, start: 0 });
  const lastPulseSignal = useRef(0);

  useEffect(() => {
    applyPartColors(prepared, colors, selectedPart);
  }, [prepared, colors, selectedPart]);

  useEffect(() => {
    onPartsDetected?.(prepared.hasNamedParts);
    onReady?.();
  }, [prepared, onPartsDetected, onReady]);

  useEffect(() => {
    onZoneFocus?.(prepared.zoneFocus);
  }, [prepared, onZoneFocus]);

  useEffect(() => {
    if (pulseSignal === lastPulseSignal.current) return;
    lastPulseSignal.current = pulseSignal;
    if (pulseSignal > 0) pulse.current = { active: true, start: performance.now() };
  }, [pulseSignal]);

  // Brief colour-matched rim/emissive pulse so a freshly updated part is immediately obvious.
  useFrame(() => {
    const current = pulse.current;
    if (!current.active) return;

    const progress = (performance.now() - current.start) / PULSE_DURATION_MS;
    if (progress >= 1) {
      current.active = false;
      applyPulseIntensity(prepared, selectedPart, null);
      return;
    }

    applyPulseIntensity(prepared, selectedPart, Math.sin(Math.PI * progress) * 0.85);
  });

  useEffect(
    () => () => {
      document.body.style.cursor = "";
    },
    [],
  );

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    const zone = objectZone(event.object);
    if (!zone) return;
    event.stopPropagation();
    onSelectPart(zone);
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    if (!objectZone(event.object)) return;
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = () => {
    document.body.style.cursor = "";
  };

  return (
    <primitive
      object={prepared.root}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    />
  );
}

/** Client-only R3F canvas. Loaded through next/dynamic so it never runs during SSR. */
export function Viewer3D({
  modelPath,
  modelParts,
  colors,
  selectedPart,
  onSelectPart,
  autoRotate,
  resetSignal,
  onPartsDetected,
  onReady,
  focusSignal,
  pulseSignal,
}: Viewer3DProps) {
  const [zoneFocus, setZoneFocus] = useState<Record<string, THREE.Vector3>>({});
  const handleZoneFocus = useCallback((zones: Record<string, THREE.Vector3>) => {
    setZoneFocus(zones);
  }, []);
  const focusPoint = selectedPart ? (zoneFocus[selectedPart] ?? null) : null;

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: CAMERA_POSITION, fov: 32, near: 0.05, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[4.5, 6, 5]} intensity={2.15} color="#fff7ea" />
      <directionalLight position={[-5, 2.5, 3]} intensity={0.65} color="#dfe9ff" />
      <directionalLight position={[0, 3.5, -6]} intensity={1.1} color="#ffffff" />

      {/* Offline studio environment built from light panels (no network requests). */}
      <Environment resolution={256} frames={1}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="circle" intensity={3.4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2.6} />
          <Lightformer
            form="rect"
            intensity={2.2}
            rotation-y={Math.PI / 2}
            position={[-5, 1, -1]}
            scale={[8, 2.4, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.2}
            rotation-y={-Math.PI / 2}
            position={[5, 1, -1]}
            scale={[8, 2.4, 1]}
          />
          <Lightformer form="rect" intensity={1.3} rotation-x={-Math.PI / 2} position={[0, -4, 2]} scale={[7, 7, 1]} />
        </group>
      </Environment>

      <Suspense fallback={null}>
        <GltfModel
          modelPath={modelPath}
          modelParts={modelParts}
          colors={colors}
          selectedPart={selectedPart}
          onSelectPart={onSelectPart}
          onPartsDetected={onPartsDetected}
          onReady={onReady}
          pulseSignal={pulseSignal}
          onZoneFocus={handleZoneFocus}
        />
      </Suspense>

      <ContactShadows
        position={[0, -0.008, 0]}
        opacity={0.42}
        scale={8}
        blur={2.8}
        far={2.8}
        resolution={512}
        frames={1}
        color="#111111"
      />

      <CameraRig
        autoRotate={autoRotate}
        resetSignal={resetSignal}
        focusPoint={focusPoint}
        focusSignal={focusSignal}
      />
    </Canvas>
  );
}
