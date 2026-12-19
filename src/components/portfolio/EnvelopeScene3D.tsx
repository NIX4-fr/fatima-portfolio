import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { criteria, toArabicDigits } from "@/data/portfolio";

/**
 * The envelopes and the teacher as one real 3D scene drawn behind the DOM buttons.
 * One world unit is one CSS pixel on the z = 0 plane, so each model sits exactly on its button.
 */
type Slot = { x: number; y: number; w: number; h: number };
type Shared = { active: number; opening: number | null; openStart: number; motion: boolean; pointer: { x: number; y: number } };
export type EnvelopeSceneProps = {
  gridRef: RefObject<HTMLDivElement | null>;
  layerRef: RefObject<HTMLDivElement | null>;
  active: number;
  opening: number | null;
  motion: boolean;
  live: boolean;
  pointer: RefObject<{ x: number; y: number }>;
};

const FOV = 22;
/** Same hues as the .book-tone-N tokens in styles.css. */
const HUES = [350, 18, 50, 85, 128, 165, 200, 235, 268, 298, 325] as const;
const GOLD = "#d8b062";
const smooth = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const now = () => performance.now() / 1000;

function oklch(l: number, c: number, h: number) {
  const hr = (h * Math.PI) / 180, a = c * Math.cos(hr), b = c * Math.sin(hr);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3, M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3, S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return new THREE.Color().setRGB(clamp(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S), clamp(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S), clamp(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S), THREE.LinearSRGBColorSpace);
}
const css = (color: THREE.Color) => `#${color.getHexString()}`;

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Extruded shapes carry raw coordinates as UVs; stretch them over the shape's own box. */
function boxUv(geometry: THREE.BufferGeometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const position = geometry.getAttribute("position"), uv = geometry.getAttribute("uv");
  if (!box || !uv) return geometry;
  for (let i = 0; i < position.count; i++) uv.setXY(i, (position.getX(i) - box.min.x) / (box.max.x - box.min.x), (position.getY(i) - box.min.y) / (box.max.y - box.min.y));
  uv.needsUpdate = true;
  return geometry;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function starShape(outer: number, inner: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? inner : outer, a = (i / 10) * Math.PI * 2 + Math.PI / 2; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.closePath();
  return s;
}

const glowTexture = () => canvasTexture(128, 128, ctx => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.35, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
});

function PixelCamera() {
  const camera = useThree(state => state.camera), size = useThree(state => state.size);
  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const distance = size.height / 2 / Math.tan((FOV * Math.PI) / 360);
    camera.fov = FOV; camera.position.set(0, 0, distance); camera.near = Math.max(10, distance - 500); camera.far = distance + 500;
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function Envelope({ slot, index, shared, tick }: { slot: Slot; index: number; shared: RefObject<Shared>; tick: number }) {
  const { w, h } = slot;
  const cover = useRef<THREE.Group>(null), root = useRef<THREE.Group>(null);
  const tone = useMemo(() => oklch(.87, .045, index % 2 ? 295 : 240), [index]);
  const assets = useMemo(() => {
    const map = canvasTexture(256, 256, ctx => {
      const g = ctx.createLinearGradient(0, 0, 256, 256);
      g.addColorStop(0, "#fff8ff"); g.addColorStop(.5, css(tone)); g.addColorStop(1, "#b8aad5");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(18, 18, 220, 220);
      ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2; ctx.strokeRect(24, 24, 208, 208);
      ctx.fillStyle = "#645079"; ctx.textAlign = "center"; ctx.font = '700 54px Changa, sans-serif';
      ctx.fillText(toArabicDigits(index + 1), 128, 100);
      ctx.fillStyle = GOLD; ctx.font = '48px serif'; ctx.fillText("✦", 128, 168);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.ellipse(46 + i * 4, 180 - i * 19, 5, 13, -.5, 0, Math.PI * 2); ctx.fill();
      }
    });
    const pages = canvasTexture(128, 128, ctx => {
      ctx.fillStyle = "#fffaf2"; ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = "#dfd2be"; ctx.lineWidth = 1;
      for (let i = 3; i < 128; i += 5) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke(); }
    });
    const geo = boxUv(new THREE.ExtrudeGeometry(roundedRect(w, h, 8), { depth: 2, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 2, curveSegments: 8 }));
    return { map, pages, geo, glow: glowTexture() };
  }, [w, h, index, tone, tick]);
  useEffect(() => () => { assets.map.dispose(); assets.pages.dispose(); assets.geo.dispose(); assets.glow.dispose(); }, [assets]);
  useFrame(() => {
    const s = shared.current;
    const progress = s.opening === index ? smooth((now() - s.openStart - .65) / .7) : 0;
    if (cover.current) cover.current.rotation.y = -progress * Math.PI * .86;
    if (root.current) root.current.rotation.set(-.08, s.active === index ? -.12 : .05, (index % 2 ? -1 : 1) * .025);
  });
  return <group ref={root} position={[slot.x, slot.y, 0]}>
    <mesh position={[4, -4, -18]}><planeGeometry args={[w * 1.25, h * 1.3]} /><meshBasicMaterial map={assets.glow} color="#85709e" transparent opacity={.35} depthWrite={false} /></mesh>
    <mesh position={[0, -h / 2 - 8, -8]}><boxGeometry args={[w + 24, 5, 20]} /><meshStandardMaterial color="#f1e6f5" metalness={.25} roughness={.4} /></mesh>
    <mesh geometry={assets.geo} position={[0, 0, -9]}><meshPhysicalMaterial color={tone} roughness={.45} clearcoat={.5} /></mesh>
    <mesh position={[0, 0, -2]}><boxGeometry args={[w - 6, h - 6, 9]} /><meshStandardMaterial map={assets.pages} roughness={.8} /></mesh>
    <group ref={cover} position={[-w / 2, 0, 5]}>
      <mesh geometry={assets.geo} position={[w / 2, 0, 0]}><meshPhysicalMaterial map={assets.map} roughness={.45} clearcoat={.55} side={THREE.DoubleSide} /></mesh>
    </group>
    <mesh position={[-w / 2 + 2, 0, -1]}><boxGeometry args={[5, h - 3, 13]} /><meshStandardMaterial color={tone} roughness={.6} /></mesh>
    <mesh position={[w * .25, -h / 2 - 8, 3]}><boxGeometry args={[12, 22, 1]} /><meshStandardMaterial color="#c8b3e4" roughness={.7} /></mesh>
  </group>;
}

const SKIN = "#f8d6c2", HIJAB = "#c6b1e0", DRESS = "#fff9ff", INK = "#3d2a36";
const FACE_Z = .08, FACE_R = .86;
/** Position and orientation of a feature lying on the face sphere. */
function onFace(x: number, y: number, lift = .006) {
  const z = Math.sqrt(Math.max(0, FACE_R * FACE_R - x * x - y * y));
  const normal = new THREE.Vector3(x, y, z).normalize();
  return { position: new THREE.Vector3(x, y, FACE_Z + z).addScaledVector(normal, lift), quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal) };
}
const CHEST = 2.25;
const DOWN = new THREE.Vector3(0, -1, 0);
const BURST = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + .3; return [Math.cos(a), Math.sin(a), .6 + (i % 3) * .25] as const; });

function Teacher({ slots, shared }: { slots: Slot[]; shared: RefObject<Shared> }) {
  const root = useRef<THREE.Group>(null), head = useRef<THREE.Group>(null), torso = useRef<THREE.Mesh>(null), shoulder = useRef<THREE.Group>(null), elbow = useRef<THREE.Group>(null), wand = useRef<THREE.Group>(null), star = useRef<THREE.Group>(null), tip = useRef<THREE.Object3D>(null);
  const eyes = useRef<THREE.Group>(null), spark = useRef<THREE.Group>(null), burst = useRef<THREE.Group>(null), rays = useRef<THREE.Group>(null);
  const state = useRef({ shown: -1, y: 0, v: 0, hidden: true });
  const geo = useMemo(() => {
    const hijab = new THREE.SphereGeometry(1, 48, 32, 0, Math.PI * 2, .74, Math.PI - .74); hijab.rotateX(Math.PI / 2);
    const lathe = (points: number[][]) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r ?? 0, y ?? 0)), 40);
    return {
      hijab,
      drape: lathe([[.02, -.3], [.52, -.5], [.62, -.9], [.9, -1.3], [1.1, -1.72], [1.06, -2.02], [.9, -2.1], [.02, -2.1]]),
      torso: lathe([[.02, -1.3], [.74, -1.4], [.8, -2], [.63, -3], [.6, -3.6], [.8, -4.7], [.02, -4.7]]),
      star: new THREE.ExtrudeGeometry(starShape(.3, .13), { depth: .08, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }).center(),
      glow: glowTexture(),
      ray: canvasTexture(8, 128, ctx => { const g = ctx.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.12, "rgba(255,255,255,1)"); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 8, 128); }),
      rayPlane: new THREE.PlaneGeometry(1, 1).translate(0, .5, 0),
    };
  }, []);
  useEffect(() => () => { geo.hijab.dispose(); geo.drape.dispose(); geo.torso.dispose(); geo.star.dispose(); geo.glow.dispose(); geo.ray.dispose(); geo.rayPlane.dispose(); }, [geo]);
  const face = useMemo(() => ({ eyeL: onFace(-.3, .03), eyeR: onFace(.3, .03), browL: onFace(-.31, .29), browR: onFace(.31, .29), blushL: onFace(-.47, -.2), blushR: onFace(.47, -.2), mouth: onFace(0, -.34), nose: onFace(0, -.1) }), []);
  const q = useMemo(() => ({ idle: new THREE.Quaternion(), cast: new THREE.Quaternion(), wandIdle: new THREE.Quaternion(), wandCast: new THREE.Quaternion(), d: new THREE.Vector3(), euler: new THREE.Euler(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3() }), []);

  useFrame((_, delta) => {
    const s = shared.current, st = state.current, group = root.current, dt = Math.min(Math.max(delta, 0), 1 / 30), t = now();
    const target = slots[s.active];
    if (!group || !target) return;
    const scaleOf = (slot: Slot) => Math.min(30, Math.max(22, slot.w * .17));
    if (!s.motion || st.shown < 0) { st.shown = s.active; st.y = 0; st.v = 0; }
    const slot = slots[st.shown] ?? target, S = scaleOf(slot), hiddenY = -(CHEST + 1.4) * S;
    if (s.motion) {
      const goal = st.shown === s.active ? 0 : hiddenY;
      st.v += (-210 * (st.y - goal) - 15 * st.v) * dt; st.y += st.v * dt;
      if (st.shown !== s.active && st.y < hiddenY * .82) { st.shown = s.active; st.y = hiddenY; st.v = 0; }
    }
    const here = slots[st.shown] ?? target, scale = scaleOf(here);
    group.scale.setScalar(scale);
    group.position.set(here.x + here.w / 2 - 1.5 * scale, here.y + here.h / 2 + CHEST * scale + st.y, -14);
    group.visible = st.y > hiddenY * .8;

    const opening = s.opening === st.shown && s.opening !== null, since = opening ? t - s.openStart : 0;
    const cast = opening && s.motion ? smooth((since - .28) / .25) * (1 - smooth((since - 1.05) / .3)) : 0;
    const life = s.motion ? 1 : 0;
    if (head.current) head.current.rotation.set(.3 * cast, -.4 * cast + life * Math.sin(t * .55) * .09, life * Math.sin(t * .8) * .03);
    if (torso.current) torso.current.scale.set(1, 1 + life * Math.sin(t * 1.5) * .008, .66);
    if (eyes.current) { const phase = t % 4.3; eyes.current.scale.y = life && phase < .16 ? Math.max(.1, Math.abs(Math.cos((phase / .16) * Math.PI))) : 1; }
    const seal = q.c.set(here.x, here.y + here.h * .12, 22);
    if (shoulder.current && elbow.current && wand.current) {
      q.idle.setFromEuler(q.euler.set(-.3 + life * Math.sin(t * 1.3) * .03, 0, -.9 + life * Math.sin(t * 1.6) * .05));
      // Casting: the straight arm reaches over the envelope's top edge, then the wand tips down onto the seal.
      shoulder.current.getWorldPosition(q.a);
      const top = here.y + here.h / 2, reach = q.b.set(here.x + here.w / 2 - 2.6 * scale, top + .2 * scale, 30).sub(q.a).normalize();
      q.cast.setFromUnitVectors(DOWN, reach);
      shoulder.current.quaternion.slerpQuaternions(q.idle, q.cast, cast);
      elbow.current.rotation.set(-.25 * (1 - cast), 0, -1.9 * (1 - cast));
      q.d.copy(q.a).addScaledVector(reach, 1.82 * scale);
      q.wandCast.setFromUnitVectors(DOWN, q.b.copy(seal).setZ(30).sub(q.d).normalize()).premultiply(q.idle.copy(q.cast).invert());
      q.wandIdle.setFromEuler(q.euler.set(0, 0, -.3 + life * Math.sin(t * 1.9) * .06));
      wand.current.quaternion.slerpQuaternions(q.wandIdle, q.wandCast, cast);
      // Keep the star in exact contact with the cover when the arm finishes its gesture.
      if (cast > .98) {
        group.updateMatrixWorld(true); wand.current.getWorldPosition(q.d);
        const length = q.d.distanceTo(seal) / scale; wand.current.scale.y = length / 1.8;
      } else wand.current.scale.y = 1;
    }
    // The star's white light splits into the eleven criteria colours, like light leaving a prism.
    if (rays.current) {
      const p = opening && s.motion ? (since - .58) / .75 : -1;
      rays.current.visible = p > 0 && p < 1;
      if (rays.current.visible) {
        rays.current.position.copy(seal).setZ(30);
        const grow = 1 - (1 - Math.min(1, p * 1.6)) ** 3, fade = 1 - smooth((p - .55) / .45);
        rays.current.children.forEach((child, i) => {
          child.rotation.z = (i - 5) * .19 * grow;
          child.scale.set(Math.max(5, here.w * .05), here.h * 1.5 * grow, 1);
          const material = (child as THREE.Mesh).material; if (material instanceof THREE.MeshBasicMaterial) material.opacity = .85 * fade;
        });
      }
    }
    if (star.current) { star.current.rotation.z = life * t * .9; star.current.scale.setScalar(1 + life * Math.sin(t * 3.1) * .1 + cast * .35); }
    if (spark.current && burst.current && tip.current) {
      const fly = opening && s.motion ? (since - .42) / .2 : -1;
      spark.current.visible = fly > 0 && fly < 1;
      if (spark.current.visible) { tip.current.getWorldPosition(q.a); spark.current.position.lerpVectors(q.a, seal, smooth(fly)); spark.current.position.z += Math.sin(fly * Math.PI) * 20; spark.current.rotation.z = t * 9; }
      const pop = opening && s.motion ? (since - .6) / .6 : -1;
      burst.current.visible = pop > 0 && pop < 1;
      if (burst.current.visible) {
        burst.current.position.copy(seal);
        const out = 1 - (1 - pop) ** 3;
        burst.current.children.forEach((child, i) => { const dir = BURST[i]; if (!dir) return; child.position.set(dir[0] * out * 62 * dir[2], dir[1] * out * 62 * dir[2], 8); child.scale.setScalar((1 - pop) * 26 * dir[2]); child.rotation.z = t * 5 + i; });
      }
    }
  });

  const fabric = (color: string) => <meshPhysicalMaterial color={color} roughness={.72} sheen={1} sheenRoughness={.5} sheenColor="#ffffff" />;
  return <>
    <group ref={root} visible={false}>
      <mesh ref={torso} geometry={geo.torso} scale={[1, 1, .66]}>{fabric(DRESS)}</mesh>
      <mesh geometry={geo.drape} scale={[1, 1, .74]}>{fabric(HIJAB)}</mesh>
      <group ref={head}>
        <mesh position={[0, 0, FACE_Z]}><sphereGeometry args={[FACE_R, 48, 36]} /><meshStandardMaterial color={SKIN} roughness={.62} /></mesh>
        <mesh geometry={geo.hijab} scale={[1, 1.06, 1]}><meshPhysicalMaterial color={HIJAB} roughness={.72} sheen={1} sheenRoughness={.5} sheenColor="#ffffff" side={THREE.DoubleSide} /></mesh>
        <group ref={eyes}>
          {[face.eyeL, face.eyeR].map((eye, i) => <group key={i} position={eye.position} quaternion={eye.quaternion}>
            <mesh scale={[.13, .175, .04]}><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color={INK} roughness={.25} /></mesh>
            <mesh position={[.04, .07, .04]} scale={.042}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#ffffff" /></mesh>
            <mesh position={[i ? .13 : -.13, .14, .01]} rotation={[0, 0, i ? -.9 : .9]} scale={[.016, .07, .012]}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color={INK} /></mesh>
          </group>)}
        </group>
        {[face.browL, face.browR].map((brow, i) => <group key={i} position={brow.position} quaternion={brow.quaternion}><mesh scale={[.1, .016, .012]} rotation={[0, 0, i ? .14 : -.14]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#7a5560" /></mesh></group>)}
        {[face.blushL, face.blushR].map((blush, i) => <mesh key={i} position={blush.position} quaternion={blush.quaternion}><circleGeometry args={[.13, 24]} /><meshBasicMaterial color="#f58fa8" transparent opacity={.42} depthWrite={false} /></mesh>)}
        <group position={face.mouth.position} quaternion={face.mouth.quaternion}><mesh rotation={[0, 0, -Math.PI / 2 - Math.PI * .34]}><torusGeometry args={[.12, .02, 8, 24, Math.PI * .68]} /><meshBasicMaterial color="#d2587a" /></mesh></group>
        <mesh position={face.nose.position} scale={.035}><sphereGeometry args={[1, 12, 8]} /><meshStandardMaterial color="#efbfa8" roughness={.7} /></mesh>
      </group>
      <mesh position={[.8, -2.2, 0]} rotation={[0, 0, .12]}><capsuleGeometry args={[.19, 1.4, 6, 14]} />{fabric(DRESS)}</mesh>
      <group ref={shoulder} position={[-.8, -1.4, .05]}>
        <mesh position={[0, -.45, 0]}><capsuleGeometry args={[.2, .7, 6, 14]} />{fabric(DRESS)}</mesh>
        <group ref={elbow} position={[0, -.9, 0]}>
          <mesh position={[0, -.42, 0]}><capsuleGeometry args={[.17, .62, 6, 14]} />{fabric(DRESS)}</mesh>
          <mesh position={[0, -.92, 0]}><sphereGeometry args={[.19, 20, 14]} /><meshStandardMaterial color={SKIN} roughness={.62} /></mesh>
          <group ref={wand} position={[0, -.92, 0]}>
            <mesh position={[0, -.75, 0]}><cylinderGeometry args={[.055, .06, 1.9, 10]} /><meshStandardMaterial color={GOLD} metalness={.8} roughness={.3} /></mesh>
            <group ref={star} position={[0, -1.8, 0]}>
              <mesh geometry={geo.star}><meshStandardMaterial color="#ffe08a" emissive="#ffd35e" emissiveIntensity={.7} roughness={.3} /></mesh>
              <mesh position={[0, 0, -.05]}><planeGeometry args={[1.5, 1.5]} /><meshBasicMaterial map={geo.glow} color="#ffe9a8" transparent opacity={.75} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
            </group>
            <object3D ref={tip} position={[0, -1.8, 0]} />
          </group>
        </group>
      </group>
    </group>
    <group ref={spark} visible={false}>
      <mesh geometry={geo.star} scale={30}><meshBasicMaterial color="#fff2b8" /></mesh>
      <mesh><planeGeometry args={[70, 70]} /><meshBasicMaterial map={geo.glow} color="#ffe9a8" transparent depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
    </group>
    <group ref={rays} visible={false}>{HUES.map(hue => <mesh key={hue} geometry={geo.rayPlane}><meshBasicMaterial map={geo.ray} color={oklch(.8, .14, hue)} transparent depthWrite={false} depthTest={false} /></mesh>)}</group>
    <group ref={burst} visible={false}>{BURST.map((_, i) => <mesh key={i} geometry={geo.star}><meshBasicMaterial color={i % 2 ? "#fff2b8" : "#f7b6d2"} /></mesh>)}</group>
  </>;
}

/** Dev only: `window.__sceneCast = { index, since }` holds the opening at a chosen moment for screenshots. */
function DevHook({ shared }: { shared: RefObject<Shared> }) {
  useFrame(() => {
    const hook = (window as { __sceneCast?: { index: number; since: number } }).__sceneCast;
    if (hook) { shared.current.opening = hook.index; shared.current.active = hook.index; shared.current.openStart = now() - hook.since; }
  });
  return null;
}

function Stage({ slots, shared, tick, deps, onReady }: { slots: Slot[]; shared: RefObject<Shared>; tick: number; deps: readonly unknown[]; onReady: () => void }) {
  const invalidate = useThree(state => state.invalidate), ready = useRef(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- redraw a paused scene whenever what it shows changes.
  useEffect(() => { invalidate(); const again = window.setTimeout(() => invalidate(), 60); return () => window.clearTimeout(again); }, [invalidate, slots, tick, ...deps]);
  useFrame(() => { if (!ready.current && slots.length) { ready.current = true; onReady(); } });
  return <>
    <PixelCamera />
    <Environment resolution={64} environmentIntensity={.72}>
      <color attach="background" args={["#efe6f1"]} />
      <Lightformer form="rect" intensity={2.4} position={[0, 6, 7]} scale={[12, 4, 1]} color="#ffffff" />
      <Lightformer form="circle" intensity={1.6} position={[-7, 1, 4]} scale={4} color="#ffdbee" />
      <Lightformer form="circle" intensity={1.6} position={[7, -1, 4]} scale={4} color="#e6dcff" />
    </Environment>
    <directionalLight position={[-300, 500, 900]} intensity={.75} />
    {import.meta.env.DEV && <DevHook shared={shared} />}
    {slots.map((slot, index) => <Envelope key={index} slot={slot} index={index} shared={shared} tick={tick} />)}
    <Teacher slots={slots} shared={shared} />
  </>;
}

export default function EnvelopeScene3D({ gridRef, layerRef, active, opening, motion, live, pointer }: EnvelopeSceneProps) {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [tick, setTick] = useState(0);
  const shared = useRef<Shared>({ active, opening, openStart: 0, motion, pointer: pointer.current });
  const lastOpening = useRef<number | null>(null);
  if (opening !== lastOpening.current) { lastOpening.current = opening; shared.current.openStart = now(); }
  shared.current.active = active; shared.current.opening = opening; shared.current.motion = motion; shared.current.pointer = pointer.current;

  useLayoutEffect(() => {
    const grid = gridRef.current, layer = layerRef.current;
    if (!grid || !layer) return;
    const measure = () => {
      const box = layer.getBoundingClientRect();
      setSlots(Array.from(grid.querySelectorAll<HTMLElement>(".envelope-shape"), element => {
        const rect = element.getBoundingClientRect();
        return { x: rect.left - box.left + rect.width / 2 - box.width / 2, y: box.height / 2 - (rect.top - box.top + rect.height / 2), w: rect.width, h: rect.height };
      }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, [gridRef, layerRef]);
  useEffect(() => { let alive = true; void document.fonts.ready.then(() => { if (alive) setTick(1); }); return () => { alive = false; }; }, []);

  return <Canvas flat dpr={[1, 2]} frameloop={motion && live ? "always" : "demand"} gl={{ alpha: true, antialias: true }} camera={{ fov: FOV, position: [0, 0, 1500] }} style={{ pointerEvents: "none" }} aria-hidden="true">
    <Stage slots={slots} shared={shared} tick={tick} deps={[active, opening, motion, live]} onReady={() => { layerRef.current?.setAttribute("data-scene-ready", ""); }} />
  </Canvas>;
}
