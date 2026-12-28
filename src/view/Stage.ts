import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { type Turn, parseMove, turnToMove } from '../cube/notation';
import { ALL_PIECES } from '../cube/pieces';
import { CubeState, type Face } from '../cube/state';
import { CubeView } from './CubeView';
import { REACH, type Skin, VIEWS, type ViewName } from './mirror';

export type { ViewName };
export type OrbitMode = 'guided' | 'free';

const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const TARGET = new THREE.Vector3(4, 6, 1.5);
const FOV = 30;
const MARKER = 0xff3d6e;
const rad = THREE.MathUtils.degToRad;
const ease = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Tick = (now: number) => boolean; // returns true when finished

/** While only the glow or the arrow moves, 30 frames a second are plenty, and a phone's battery lasts longer. */
const IDLE_FRAME_MS = 30;

/**
 * What the mirror stickers reflect: a pale studio, brighter above than below,
 * with a few light panels and dark flags. Without something to reflect, a
 * mirror is just a flat color.
 */
function makeStudio(renderer: THREE.WebGLRenderer): THREE.Texture {
  const studio = new THREE.Scene();
  const shell = new THREE.SphereGeometry(100, 48, 24);
  const colors: number[] = [];
  const low = new THREE.Color(0xbfb6a3);
  const mid = new THREE.Color(0xe6e1d6);
  const high = new THREE.Color(0xffffff);
  const c = new THREE.Color();
  const p = shell.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 100;
    if (t < 0) c.copy(mid).lerp(low, Math.min(1, -t * 1.4));
    else c.copy(mid).lerp(high, Math.pow(t, 0.7));
    colors.push(c.r, c.g, c.b);
  }
  shell.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  studio.add(new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));

  const panel = (w: number, h: number, color: number, power: number, x: number, y: number, z: number): void => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  // Bright soft boxes...
  panel(80, 80, 0xffffff, 2.6, 10, 88, 10);
  panel(36, 100, 0xffffff, 2.4, 86, 10, 30);
  panel(34, 90, 0xfff3dc, 2.2, -78, 5, 52);
  panel(60, 40, 0xffffff, 2, 5, 30, 90);
  panel(120, 40, 0xffffff, 1.5, 20, -62, 60);
  panel(40, 70, 0xffffff, 2.2, -40, 30, -84);
  // ...and a few dark flags, so the mirrors have edges to show.
  panel(16, 120, 0x1c1710, 1, 55, 0, 78);
  panel(14, 120, 0x1c1710, 1, -30, -10, 92);
  panel(120, 12, 0x1c1710, 1, 30, -38, 84);
  panel(18, 120, 0x1c1710, 1, 92, 0, -25);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(studio, 0.015).texture;
  pmrem.dispose();
  studio.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return texture;
}

export interface StageOptions {
  skin?: Skin;
  orbit?: OrbitMode;
  view?: ViewName;
  /** Let the cube bob gently, for the home page. */
  float?: boolean;
}

/**
 * One 3D scene with one cube in it: camera, lights, animated turns,
 * swipe-to-turn, a hint arrow and names for the six sides.
 */
export class Stage {
  /** The position being shown. Only changes through setState and turn. */
  state = CubeState.solved();
  /** Called with a move when the learner swipes a layer. The owner decides what happens. */
  onSwipe: ((move: string) => void) | null = null;

  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 10, 2000);
  private readonly controls: OrbitControls;
  private readonly view = new CubeView();
  private readonly spinner = new THREE.Group();
  private readonly labels = new THREE.Group();
  private readonly arrow = new THREE.Group();
  private readonly arrowTurner = new THREE.Group();
  private arrowTurn: Turn | null = null;
  private arrowMove: string | null = null;
  private readonly ticks = new Set<Tick>();
  private readonly resizer: ResizeObserver;
  private readonly watcher: IntersectionObserver;
  private looks: [readonly number[], readonly number[]] = [[], []];
  private queue: Promise<unknown> = Promise.resolve();
  private generation = 0;
  private dirty = true;
  private visible = true;
  private frame = 0;
  private float: boolean;
  private swiping = false;
  private orbit: OrbitMode = 'guided';
  private drawn = 0;
  private distance = 260;
  private disposed = false;
  private drag: { x: number; y: number; cubie: number; point: THREE.Vector3; normal: THREE.Vector3; done: boolean } | null = null;

  constructor(container: HTMLElement, options: StageOptions = {}) {
    this.container = container;
    this.float = options.float ?? false;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.setClearColor(0x000000, 0);
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    this.scene.environment = makeStudio(this.renderer);
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(60, 140, 110);
    this.scene.add(sun, new THREE.AmbientLight(0xffffff, 0.2));

    this.spinner.add(this.view.root);
    this.scene.add(this.spinner, this.labels, this.arrow, this.makeShadow());
    this.arrow.add(this.arrowTurner);
    this.arrow.visible = false;
    this.labels.visible = false;

    // Listen before OrbitControls so a swipe on the cube can claim the gesture.
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(TARGET);
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.rotateSpeed = 0.85;
    this.controls.autoRotateSpeed = 1.1;
    this.setOrbit(options.orbit ?? 'guided'); // also takes back the touch setting OrbitControls made
    this.placeCamera(VIEWS[options.view ?? 'home']);

    if (options.skin) this.view.setSkin(options.skin);
    this.view.sync(this.state);

    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(container);
    this.watcher = new IntersectionObserver((entries) => {
      this.visible = entries[0]?.isIntersecting ?? true;
      this.dirty = true;
    });
    this.watcher.observe(container);
    this.resize();
    this.frame = requestAnimationFrame(this.loop);
  }

  /** May the learner swipe layers? */
  get interactive(): boolean {
    return this.swiping;
  }

  set interactive(on: boolean) {
    this.swiping = on;
    this.setTouch();
  }

  /**
   * What a finger on the cube does. To turn layers or look all around, every move belongs to the cube.
   * Otherwise up and down scrolls the page: on a phone the board is half the screen, and it would be a trap.
   */
  private setTouch(): void {
    this.renderer.domElement.style.touchAction = this.swiping || this.orbit === 'free' ? 'none' : 'pan-y';
  }

  // -- position and looks ---------------------------------------------------

  /** Jump straight to a position. Stops any turn in flight. */
  setState(state: CubeState): void {
    this.cancel();
    this.state = state.clone();
    this.view.sync(this.state);
    this.dirty = true;
  }

  setSkin(skin: Skin): void {
    this.view.setSkin(skin);
    this.dirty = true;
  }

  /** Light up some pieces (cubie indexes) and gray out others. */
  setLooks(glow: readonly number[], dim: readonly number[] = []): void {
    this.looks = [glow, dim];
    this.view.setLooks(glow, dim);
    this.dirty = true;
  }

  /** Write a name next to each side, in any language, or take the names away with null. */
  setLabels(names: Record<Face, string> | null): void {
    this.clearLabels();
    if (names) this.buildLabels(names);
    this.labels.visible = !!names;
    this.dirty = true;
  }

  /**
   * Draw a small still picture of a position into a canvas of its own, with this stage's cube and lights.
   * It borrows the big canvas for a moment and puts everything back before the next frame is shown.
   */
  still(target: HTMLCanvasElement, state: CubeState, looks: { glow?: readonly number[]; dim?: readonly number[]; view?: ViewName }): void {
    const g = target.getContext('2d');
    if (!g || this.disposed) return;
    const ratio = this.renderer.getPixelRatio();
    const canvas = this.renderer.domElement;
    const w = Math.min(target.clientWidth || 120, canvas.width / ratio);
    const h = Math.min(target.clientHeight || 100, canvas.height / ratio);
    target.width = Math.round(w * ratio);
    target.height = Math.round(h * ratio);

    const poses = ALL_PIECES.map((i) => this.view.group(i).quaternion.clone());
    const kept = { looks: this.looks, arrow: this.arrow.visible, labels: this.labels.visible, y: this.spinner.position.y };
    this.view.sync(state);
    this.view.setLooks(looks.glow ?? [], looks.dim ?? []);
    this.view.blush(1);
    this.arrow.visible = this.labels.visible = false;
    this.spinner.position.y = 0;

    const [around, tilt] = VIEWS[looks.view ?? 'home'];
    const lens = new THREE.PerspectiveCamera(FOV, w / h, 10, 2000);
    lens.position.setFromSpherical(new THREE.Spherical(this.reach(w / h), rad(tilt), rad(around))).add(TARGET);
    lens.lookAt(TARGET);
    this.fill(lens, w, h);
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.render(this.scene, lens);
    g.drawImage(canvas, 0, canvas.height - target.height, target.width, target.height, 0, 0, target.width, target.height);

    ALL_PIECES.forEach((i, n) => this.view.group(i).quaternion.copy(poses[n]));
    this.view.setLooks(...kept.looks);
    this.view.pulse(performance.now() / 1000);
    this.arrow.visible = kept.arrow;
    this.labels.visible = kept.labels;
    this.spinner.position.y = kept.y;
    this.renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
    this.renderer.render(this.scene, this.camera);
  }

  /** Cut away the empty space around the cube, so that a small picture shows it as big as it can. */
  private fill(lens: THREE.PerspectiveCamera, w: number, h: number): void {
    lens.updateMatrixWorld();
    this.view.root.updateMatrixWorld();
    const seen = new THREE.Box2();
    const corner = new THREE.Vector3();
    for (const box of this.view.boxes()) {
      for (let k = 0; k < 8; k++) {
        corner.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(lens);
        seen.expandByPoint(new THREE.Vector2(((corner.x + 1) / 2) * w, ((1 - corner.y) / 2) * h));
      }
    }
    const size = seen.getSize(new THREE.Vector2());
    const middle = seen.getCenter(new THREE.Vector2());
    const part = Math.max(size.x / w, size.y / h) * 1.08;
    lens.setViewOffset(w, h, middle.x - (part * w) / 2, middle.y - (part * h) / 2, part * w, part * h);
  }

  setFloat(on: boolean): void {
    this.float = on;
    if (!on) this.spinner.position.y = 0;
    this.dirty = true;
  }

  // -- camera -----------------------------------------------------------------

  setOrbit(mode: OrbitMode): void {
    this.orbit = mode;
    this.setTouch();
    const c = this.controls;
    if (mode === 'free') {
      c.minAzimuthAngle = -Infinity;
      c.maxAzimuthAngle = Infinity;
      c.minPolarAngle = rad(8);
      c.maxPolarAngle = rad(172);
    } else {
      // Keep "front" facing the learner, so front, right and top stay where the words say.
      c.minAzimuthAngle = rad(-50);
      c.maxAzimuthAngle = rad(75);
      c.minPolarAngle = rad(14);
      c.maxPolarAngle = rad(160);
    }
  }

  setAutoRotate(on: boolean): void {
    this.controls.autoRotate = on;
    this.dirty = true;
  }

  private placeCamera([around, tilt]: [number, number]): void {
    const s = new THREE.Spherical(this.distance, rad(tilt), rad(around));
    this.camera.position.setFromSpherical(s).add(TARGET);
    this.camera.lookAt(TARGET);
    this.controls?.update();
    this.dirty = true;
  }

  /** Glide the camera to a named angle. */
  setView(name: ViewName, animate = true): void {
    const [around, tilt] = VIEWS[name];
    if (!animate) {
      this.placeCamera([around, tilt]);
      return;
    }
    const from = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(TARGET));
    const to = { theta: rad(around), phi: rad(tilt) };
    const start = performance.now();
    this.addTick((now) => {
      const t = Math.min(1, (now - start) / 550);
      const e = ease(t);
      const s = new THREE.Spherical(this.distance, from.phi + (to.phi - from.phi) * e, from.theta + (to.theta - from.theta) * e);
      this.camera.position.setFromSpherical(s).add(TARGET);
      this.camera.lookAt(TARGET);
      return t >= 1;
    });
  }

  /** How far away the camera has to be so that the wildest scramble still fits, in both directions. */
  private reach(aspect: number): number {
    const vertical = rad(FOV) / 2;
    const horizontal = Math.atan(Math.tan(vertical) * aspect);
    return (REACH * 1.04) / Math.sin(Math.min(vertical, horizontal));
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.distance = this.reach(this.camera.aspect);
    const offset = this.camera.position.clone().sub(TARGET).setLength(this.distance);
    this.camera.position.copy(TARGET).add(offset);
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  // -- turns ------------------------------------------------------------------

  get busy(): boolean {
    return this.ticks.size > 0;
  }

  /** Animate one move, then record it. Resolves false if it was canceled. */
  turn(move: string, ms = 320): Promise<boolean> {
    const generation = this.generation;
    const run = (): Promise<boolean> => (generation === this.generation ? this.animate(parseMove(move), ms, generation) : Promise.resolve(false));
    const result = this.queue.then(run, run);
    this.queue = result;
    return result;
  }

  private layerOf(turn: Turn): number[] {
    return ALL_PIECES.filter((i) => turn.mask & (1 << (this.state.pos(i)[turn.axis] + 1)));
  }

  private animate(turn: Turn, ms: number, generation: number): Promise<boolean> {
    return new Promise((resolve) => {
      const groups = this.layerOf(turn).map((i) => this.view.group(i));
      const base = groups.map((g) => g.quaternion.clone());
      const angle = (turn.q * Math.PI) / 2;
      const q = new THREE.Quaternion();
      const start = performance.now();
      this.addTick((now) => {
        if (generation !== this.generation) {
          resolve(false);
          return true;
        }
        const t = ms <= 0 ? 1 : Math.min(1, (now - start) / ms);
        if (t >= 1) {
          this.state.applyTurn(turn);
          this.view.sync(this.state);
          resolve(true);
          return true;
        }
        q.setFromAxisAngle(AXES[turn.axis], angle * ease(t));
        groups.forEach((g, k) => g.quaternion.copy(q).multiply(base[k]));
        return false;
      });
    });
  }

  /** A little "no" wiggle of a layer, for a move that is not allowed. */
  nudge(move: string): void {
    if (this.busy) return;
    const turn = parseMove(move);
    const groups = this.layerOf(turn).map((i) => this.view.group(i));
    const base = groups.map((g) => g.quaternion.clone());
    const q = new THREE.Quaternion();
    const generation = this.generation;
    const start = performance.now();
    this.addTick((now) => {
      const t = Math.min(1, (now - start) / 300);
      if (generation !== this.generation || t >= 1) {
        if (generation === this.generation) this.view.sync(this.state);
        return true;
      }
      q.setFromAxisAngle(AXES[turn.axis], Math.sign(turn.q) * 0.2 * Math.sin(t * Math.PI));
      groups.forEach((g, k) => g.quaternion.copy(q).multiply(base[k]));
      return false;
    });
  }

  /** Stop every turn in flight and show the recorded position. */
  cancel(): void {
    this.generation++;
    const now = performance.now();
    for (const tick of [...this.ticks]) if (tick(now)) this.ticks.delete(tick);
    this.queue = Promise.resolve();
    this.view.sync(this.state);
    this.dirty = true;
  }

  /** One happy spin. */
  celebrate(): void {
    const start = performance.now();
    this.addTick((now) => {
      const t = Math.min(1, (now - start) / 1100);
      const e = ease(t);
      this.spinner.rotation.y = e * Math.PI * 2;
      this.spinner.scale.setScalar(1 + 0.08 * Math.sin(e * Math.PI));
      if (t >= 1) {
        this.spinner.rotation.y = 0;
        this.spinner.scale.setScalar(1);
      }
      return t >= 1;
    });
  }

  private addTick(tick: Tick): void {
    this.ticks.add(tick);
    this.dirty = true;
  }

  // -- hint arrow -------------------------------------------------------------

  /** Show a curved arrow for a move, or hide it with null. */
  setArrow(move: string | null): void {
    if (move === this.arrowMove) return;
    this.arrowMove = move;
    this.arrowTurn = move ? parseMove(move) : null;
    this.arrow.visible = !!move;
    for (const child of [...this.arrowTurner.children]) {
      const mesh = child as THREE.Mesh;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    this.arrowTurner.clear();
    this.dirty = true;
    if (!this.arrowTurn) return;

    const turn = this.arrowTurn;
    const layers = [-1, 0, 1].filter((l) => turn.mask & (1 << (l + 1)));
    const whole = layers.length === 3;
    const radius = whole ? 64 : 53;
    const half = Math.abs(turn.q) === 2;
    // Half turns are drawn the way the letter reads: clockwise for that face.
    const sign = half ? (turn.mask === 0b001 ? 1 : -1) : Math.sign(turn.q);
    const span = rad(half ? 150 : 82);

    const material = new THREE.MeshBasicMaterial({ color: MARKER, toneMapped: false });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(radius, 1.7, 10, 48, span), material);
    arc.rotation.z = -span / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(5, 11, 20), material);
    const end = (sign * span) / 2;
    head.position.set(Math.cos(end) * radius, Math.sin(end) * radius, 0);
    head.rotation.z = end + (sign > 0 ? 0 : Math.PI);
    this.arrowTurner.add(arc, head);

    // Local frame: z is the turning axis, x × y = z.
    const a = AXES[turn.axis];
    const u = AXES[(turn.axis + 1) % 3];
    const v = AXES[(turn.axis + 2) % 3];
    this.arrow.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, v, a));
    const along = (layers.reduce((sum, l) => sum + l, 0) / layers.length) * 21;
    this.arrow.position.copy(a).multiplyScalar(along);
  }

  private aimArrow(seconds: number): void {
    const turn = this.arrowTurn;
    if (!turn) return;
    // Keep the arrow on the side of the cube the camera is looking at.
    const u = AXES[(turn.axis + 1) % 3];
    const v = AXES[(turn.axis + 2) % 3];
    const eye = this.camera.position;
    const facing = Math.atan2(eye.dot(v), eye.dot(u));
    const sign = Math.abs(turn.q) === 2 ? (turn.mask === 0b001 ? 1 : -1) : Math.sign(turn.q);
    const beat = (seconds * 0.9) % 1;
    this.arrowTurner.rotation.z = facing + sign * rad(12) * (ease(Math.min(1, beat * 1.6)) - 0.5);
  }

  // -- names of the sides ------------------------------------------------------

  private clearLabels(): void {
    for (const child of [...this.labels.children]) {
      const { material } = child as THREE.Sprite;
      material.map?.dispose();
      material.dispose();
    }
    this.labels.clear();
  }

  private buildLabels(names: Record<Face, string>): void {
    const spots: [Face, number, number, number][] = [
      ['U', 4, 57, 2],
      ['D', 4, -43, 2],
      ['R', 57, 6, 2],
      ['L', -47, 6, 2],
      ['F', 4, 6, 52],
      ['B', 4, 6, -48],
    ];
    const high = 128;
    for (const [face, x, y, z] of spots) {
      const canvas = document.createElement('canvas');
      const g = canvas.getContext('2d')!;
      const font = '800 70px "Rubik Variable", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif';
      g.font = font;
      const wide = Math.max(high, Math.ceil(g.measureText(names[face]).width) + 64);
      canvas.width = wide;
      canvas.height = high;
      g.fillStyle = '#ffffff';
      g.strokeStyle = '#101a3a';
      g.lineWidth = 9;
      g.beginPath();
      g.roundRect(8, 8, wide - 16, high - 16, 36);
      g.fill();
      g.stroke();
      g.fillStyle = '#101a3a';
      g.font = font; // a new size resets the canvas
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(names[face], wide / 2, high / 2 + 5);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, toneMapped: false }));
      sprite.position.set(x, y, z);
      sprite.scale.set((15 * wide) / high, 15, 1);
      this.labels.add(sprite);
    }
  }

  private makeShadow(): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const g = canvas.getContext('2d')!;
    const fade = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    fade.addColorStop(0, 'rgba(4, 10, 40, 0.5)');
    fade.addColorStop(1, 'rgba(4, 10, 40, 0)');
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(190, 190),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, toneMapped: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(TARGET.x, -46, TARGET.z);
    return mesh;
  }

  // -- swipe to turn ----------------------------------------------------------

  private pick(event: PointerEvent): { cubie: number; point: THREE.Vector3; normal: THREE.Vector3 } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = ray.intersectObjects(this.view.pickables, false)[0];
    if (!hit?.face) return null;
    const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    // Snap to the nearest axis: every cube surface faces straight along one.
    const abs = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const axis = abs.indexOf(Math.max(...abs));
    const normal = AXES[axis].clone().multiplyScalar(Math.sign(n.getComponent(axis)) || 1);
    return { cubie: hit.object.userData.cubie as number, point: hit.point.clone(), normal };
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (!this.swiping || !event.isPrimary) return;
    const hit = this.pick(event);
    if (!hit) return;
    // Swiping the cube turns a layer; dragging the background looks around.
    this.controls.enabled = false;
    this.drag = { x: event.clientX, y: event.clientY, done: false, ...hit };
  };

  private onPointerMove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || drag.done) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 14) return;
    drag.done = true;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const toScreen = (p: THREE.Vector3): THREE.Vector2 => {
      const q = p.clone().project(this.camera);
      return new THREE.Vector2((q.x * rect.width) / 2, (-q.y * rect.height) / 2);
    };
    const origin = toScreen(drag.point);
    const swipe = new THREE.Vector2(dx, dy).normalize();
    let best: { dir: THREE.Vector3; score: number } | null = null;
    for (const axis of AXES) {
      if (Math.abs(axis.dot(drag.normal)) > 0.5) continue;
      const along = toScreen(drag.point.clone().addScaledVector(axis, 10)).sub(origin);
      if (along.length() < 0.001) continue;
      const score = along.normalize().dot(swipe);
      if (!best || Math.abs(score) > Math.abs(best.score)) best = { dir: axis.clone().multiplyScalar(Math.sign(score) || 1), score };
    }
    if (!best) return;
    // Pushing a surface along `dir` turns its layer about normal × dir.
    const spin = drag.normal.clone().cross(best.dir);
    const axis = [Math.abs(spin.x), Math.abs(spin.y), Math.abs(spin.z)].findIndex((n) => n > 0.5) as 0 | 1 | 2;
    const layer = this.state.pos(drag.cubie)[axis];
    const move = turnToMove({ axis, mask: 1 << (layer + 1), q: Math.sign(spin.getComponent(axis)) });
    this.onSwipe?.(move);
  };

  private onPointerUp = (): void => {
    if (!this.drag) return;
    this.drag = null;
    this.controls.enabled = true;
  };

  // -- frame loop -------------------------------------------------------------

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    if (!this.visible || document.hidden) return;
    const seconds = now / 1000;

    for (const tick of [...this.ticks]) if (tick(now)) this.ticks.delete(tick);
    const moved = this.controls.update();
    const pulsing = this.view.pulse(seconds);
    if (this.float) this.spinner.position.y = Math.sin(seconds * 1.3) * 1.6;
    if (this.arrow.visible) this.aimArrow(seconds);

    const turning = this.dirty || moved || this.ticks.size > 0;
    const idling = pulsing || this.float || this.arrow.visible;
    if (turning || (idling && now - this.drawn > IDLE_FRAME_MS)) {
      this.dirty = false;
      this.drawn = now;
      this.renderer.render(this.scene, this.camera);
    }
  };

  dispose(): void {
    this.disposed = true;
    this.generation++;
    cancelAnimationFrame(this.frame);
    this.resizer.disconnect();
    this.watcher.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.controls.dispose();
    this.clearLabels();
    this.view.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }
}
