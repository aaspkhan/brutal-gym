import {
  ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Texture, Vector2, WebGLRenderer, type IUniform,
} from 'three';
import { clamp, damp, inOutCubic } from './ease';

const vert = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

/**
 * Each photo is a window with real depth behind it: the shader walks through the
 * depth map, so near machines slide over far ones as the window moves past you.
 * A laser line "scans" the room in the first time it is seen.
 */
const frag = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uMap, uDepth;
uniform vec2 uLook, uLight, uSize, uCover;
uniform float uScan, uLit, uTime, uZoom;

float depthAt(vec2 p){ return texture2D(uDepth, clamp(p, .002, .998)).r; }

void main(){
  vec2 uv = (vUv - .5) * uCover / uZoom + .5;
  vec2 shift = uLook * vec2(.075, .05);
  const float FOCUS = .35;
  float step_ = 1. / float(STEPS), layer = 1.;
  vec2 p = uv + shift * (layer - FOCUS), q = p;
  float h = depthAt(p), hq = h;
  for (int i = 0; i < STEPS; i++) {
    if (h >= layer) break;
    q = p; hq = h;
    layer -= step_;
    p = uv + shift * (layer - FOCUS);
    h = depthAt(p);
  }
  float over = h - layer, under = (layer + step_) - hq;
  p = mix(p, q, clamp(over / max(over + under, 1e-4), 0., 1.));
  float d = depthAt(p);
  vec3 col = texture2D(uMap, clamp(p, .001, .999)).rgb;

  // torch that follows the pointer, stronger on what is close
  vec2 e = vec2(2.5) / uSize;
  vec2 n = vec2(depthAt(p + vec2(e.x, 0.)) - depthAt(p - vec2(e.x, 0.)), depthAt(p + vec2(0., e.y)) - depthAt(p - vec2(0., e.y)));
  vec2 to = (uLight - vUv) * vec2(uSize.x / uSize.y, 1.);
  float r = length(to);
  float torch = uLit * smoothstep(.75, 0., r);
  col *= mix(1., .62 + torch * .95, uLit);
  col += vec3(.10, .45, 1.) * max(0., dot(normalize(to + 1e-4), -n * 9.)) * torch * .55;
  col = mix(col, vec3(.03, .07, .13), (1. - d) * .16);

  // the scan
  float x = vUv.x + (d - .5) * .10;
  float edge = uScan * 1.3 - .15;
  float ahead = smoothstep(edge - .004, edge + .004, x);
  float band = fract(d * 26. - uTime * .35);
  float line = smoothstep(.0, .10, band) * smoothstep(.26, .10, band);
  float grid = max(smoothstep(.93, .97, fract(vUv.x * uSize.x / 26.)), smoothstep(.93, .97, fract(vUv.y * uSize.y / 26.)));
  vec3 ghost = vec3(.012, .02, .032) + vec3(.03, .42, 1.) * (line * (.16 + d * .75) + grid * .05);
  col = mix(col, ghost, ahead);
  float beam = exp(-abs(x - edge) * 95.) + exp(-abs(x - edge) * 16.) * .32;
  col += vec3(.25, .68, 1.) * beam * step(.001, uScan) * step(uScan, .999);

  gl_FragColor = vec4(col, 1.);
}`;

interface Pane {
  el: HTMLElement; img: HTMLImageElement; mesh: Mesh; u: Record<string, IUniform>;
  x: number; w: number; h: number; ready: boolean; asked: boolean; scan: number; lit: number; hover: boolean; look: Vector2;
}

/** One canvas drawn over a sideways scroller; every photo inside gets its own depth window. */
export class FloorView {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private cam = new OrthographicCamera(0, 1, 0, -1, -10, 10);
  private panes: Pane[] = [];
  private raf = 0; private last = 0; private time = 0;
  private w = 1; private h = 1; private top = 0;
  private pointer = new Vector2(0.5, 0.5);
  private ro: ResizeObserver;
  private running = false;

  constructor(private canvas: HTMLCanvasElement, private scroller: HTMLElement, private o: { lite: boolean; reduced: boolean }) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    const geo = new PlaneGeometry(1, 1);
    for (const el of scroller.querySelectorAll<HTMLElement>('[data-depth]')) {
      const img = el.querySelector('img')!;
      const u = {
        uMap: { value: null }, uDepth: { value: null }, uLook: { value: new Vector2() }, uLight: { value: new Vector2(0.5, 0.6) },
        uSize: { value: new Vector2(1, 1) }, uCover: { value: new Vector2(1, 1) }, uScan: { value: 0 }, uLit: { value: 0 }, uTime: { value: 0 }, uZoom: { value: 1.09 },
      };
      const mesh = new Mesh(geo, new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: u, defines: { STEPS: o.lite ? 14 : 26 } }));
      mesh.visible = false;
      this.scene.add(mesh);
      const p: Pane = { el, img, mesh, u, x: 0, w: 1, h: 1, ready: false, asked: false, scan: o.reduced ? 1 : 0, lit: 0, hover: false, look: new Vector2() };
      el.addEventListener('pointermove', this.move);
      el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') p.hover = true; });
      el.addEventListener('pointerleave', () => { p.hover = false; });
      this.panes.push(p);
    }
    this.ro = new ResizeObserver(() => this.measure());
    this.ro.observe(scroller);
    this.measure();
  }

  private move = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.pointer.set((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height);
  };

  private measure() {
    const s = this.scroller, base = s.getBoundingClientRect();
    this.w = s.clientWidth;
    const first = this.panes[0]?.el.getBoundingClientRect();
    this.top = first ? first.top - base.top : 0;
    this.h = first ? first.height : 1;
    for (const p of this.panes) {
      const r = p.el.getBoundingClientRect();
      p.x = r.left - base.left + s.scrollLeft;
      p.w = r.width;
      p.h = r.height;
      p.u.uSize.value.set(p.w, p.h);
      const img = p.img.width && p.img.height ? Number(p.img.getAttribute('width')) / Number(p.img.getAttribute('height')) : 1, box = p.w / p.h;
      p.u.uCover.value.set(Math.min(1, box / img), Math.min(1, img / box));
    }
    this.canvas.style.top = `${s.offsetTop + this.top}px`;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.o.lite ? 1.5 : 1.75));
    this.renderer.setSize(this.w, this.h, true);
    this.cam.right = this.w;
    this.cam.bottom = -this.h;
    this.cam.updateProjectionMatrix();
    if (!this.running) this.draw(0);
  }

  private async fetch(p: Pane) {
    p.asked = true;
    try {
      p.img.loading = 'eager';
      const depth = new Image();
      depth.src = p.el.dataset.depth!;
      await Promise.all([p.img.decode(), depth.decode()]);
      const make = (i: HTMLImageElement, mip: boolean) => {
        const t = new Texture(i);
        t.colorSpace = NoColorSpace;
        t.wrapS = t.wrapT = ClampToEdgeWrapping;
        t.generateMipmaps = mip;
        t.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter;
        t.needsUpdate = true;
        this.renderer.initTexture(t);
        return t;
      };
      p.u.uMap.value = make(p.img, true);
      p.u.uDepth.value = make(depth, false);
      p.ready = true;
      if (!this.running) this.draw(0);
    } catch { /* the plain photo underneath stays */ }
  }

  private draw(dt: number) {
    this.time += dt;
    const sx = this.scroller.scrollLeft, calm = this.o.reduced;
    for (const p of this.panes) {
      const x = p.x - sx, near = x < this.w * 1.6 && x + p.w > -this.w * 0.6, seen = x < this.w && x + p.w > 0;
      if (near && !p.asked) void this.fetch(p);
      p.mesh.visible = seen && p.ready;
      if (!p.mesh.visible) continue;
      p.mesh.position.set(x + p.w / 2, -p.h / 2, 0);
      p.mesh.scale.set(p.w, p.h, 1);
      if (p.scan < 1) {
        const share = (Math.min(x + p.w, this.w) - Math.max(x, 0)) / Math.min(p.w, this.w);
        if (share > 0.35 || p.scan > 0) p.scan = Math.min(1, p.scan + dt / 1.9);
      }
      const off = clamp((x + p.w / 2 - this.w / 2) / this.w, -1, 1);
      const tx = calm ? 0 : -off * 0.85 + (p.hover ? (this.pointer.x - 0.5) * 0.9 : Math.sin(this.time * 0.5 + p.x) * 0.16);
      const ty = calm ? 0 : p.hover ? (this.pointer.y - 0.5) * 0.8 : Math.cos(this.time * 0.41 + p.x) * 0.12;
      p.look.set(damp(p.look.x, tx, 7, dt), damp(p.look.y, ty, 7, dt));
      p.lit = damp(p.lit, p.hover ? 1 : 0, 6, dt);
      p.u.uLook.value.copy(p.look);
      p.u.uLight.value.copy(this.pointer);
      p.u.uLit.value = p.lit;
      p.u.uTime.value = this.time;
      p.u.uScan.value = inOutCubic(p.scan);
    }
    this.renderer.render(this.scene, this.cam);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const dt = clamp((now - this.last) / 1000, 0, 0.05);
      this.last = now;
      this.draw(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  /** Finish every scan at once (used for visual checks). */
  finish() { for (const p of this.panes) p.scan = 1; }

  dispose() {
    this.stop();
    this.ro.disconnect();
    for (const p of this.panes) {
      p.el.removeEventListener('pointermove', this.move);
      p.u.uMap.value?.dispose();
      p.u.uDepth.value?.dispose();
      (p.mesh.material as ShaderMaterial).dispose();
    }
    this.renderer.dispose();
  }
}
