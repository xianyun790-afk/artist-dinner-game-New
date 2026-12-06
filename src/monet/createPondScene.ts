import {
  MathUtils, Mesh, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, Vector2, Vector3,
  Vector4, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { createPondLandscape } from './pondLandscape';
import { pondMaterial, pondSkyMaterial } from './pondMaterial';

export type PondView = 0 | 1;
export const pondStartMinute = 9 * 60 + 30;
export const pondDayMinutes = 24 * 60;
export const pondClockStep = 5;
const dayDuration = 96;
const positions = [new Vector3(0, 1.74, 8.9), new Vector3(-5.1, 1.62, 6.85)];
const headings = [0, -.45];
const pitch = -.115;

type PondSceneEvents = {
  onReady: () => void;
  onError: () => void;
  onTime: (minute: number) => void;
  onPlaying: (playing: boolean) => void;
};

export function mountPondScene(canvas: HTMLCanvasElement, events: PondSceneEvents) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  const camera = new PerspectiveCamera(45, 1, .10, 75);
  camera.rotation.order = 'YXZ';
  camera.position.copy(positions[0]);
  camera.rotation.x = pitch;

  const scene = new Scene();
  const landscape = createPondLandscape(scene);
  const sky = new Mesh(new PlaneGeometry(2, 2), pondSkyMaterial());
  sky.renderOrder = -2;
  sky.frustumCulled = false;
  scene.add(sky);
  const reflections = new WebGLRenderTarget(1, 1);
  const material = pondMaterial(reflections.texture);
  const copies = [sky.material.uniforms, material.uniforms];

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const raycaster = new Raycaster();
  const reflectionClipping = [new Plane(new Vector3(0, -1, 0), -.003)];
  const noClipping: Plane[] = [];
  const phase = new Vector4();
  const ndc = new Vector2();
  const destination = positions[0].clone();
  let water: Mesh | undefined;
  let yaw = headings[0];
  let tilt = pitch;
  let frame = 0;
  let last = 0;
  let lastReflection = -Infinity;
  let time = 0;
  let minute = pondStartMinute;
  let displayedMinute = pondStartMinute;
  let playing = !reduced.matches;
  let slot = 0;
  let disposed = false;
  let failed = false;

  void landscape.ready.then(mesh => {
    if (disposed || failed) return;
    water = mesh;
    mesh.material = material;
    resize();
    draw(performance.now());
    events.onTime(displayedMinute);
    events.onPlaying(playing);
    events.onReady();
  }, fail);

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = Math.min(49, Math.atan(Math.tan(.42) * 1.78 / camera.aspect) * 360 / Math.PI);
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2_250_000 / (width * height))));
    renderer.setSize(width, height, false);
    const reflectionScale = Math.min(.63, 820 / width);
    reflections.setSize(Math.max(1, Math.round(width * reflectionScale)), Math.max(1, Math.round(height * reflectionScale)));
  }

  function draw(now: number) {
    if (disposed || failed || !water) return;
    const delta = last ? (now - last) / 1000 : 0;
    const elapsed = Math.min(.05, delta);
    last = now;
    time += elapsed;
    if (playing) minute = (minute + Math.min(delta, 1) * pondDayMinutes / dayDuration) % pondDayMinutes;
    const clockMinute = Math.floor(minute / pondClockStep) * pondClockStep;
    if (clockMinute !== displayedMinute) {
      displayedMinute = clockMinute;
      events.onTime(clockMinute);
    }
    const motion = !reduced.matches;
    const ease = motion ? 1 - Math.exp(-5 * elapsed) : 1;
    camera.position.lerp(destination, ease);
    camera.rotation.y += (yaw - camera.rotation.y) * ease;
    camera.rotation.x += (tilt - camera.rotation.x) * ease;
    camera.updateMatrixWorld();
    sky.material.uniforms.viewToWorld.value.copy(camera.matrixWorld);
    sky.material.uniforms.clipToView.value.copy(camera.projectionMatrixInverse);
    const hour = minute / 60;
    const sunrise = MathUtils.smoothstep(hour, 4, 6);
    const daylight = MathUtils.smoothstep(hour, 7.25, 11);
    const sunset = MathUtils.smoothstep(hour, 15, 18.5);
    const nightfall = MathUtils.smoothstep(hour, 19.5, 22.5);
    phase.set(sunrise - daylight, daylight - sunset, sunset - nightfall, 1 - sunrise + nightfall);
    for (const uniforms of copies) {
      uniforms.lightPhase.value.copy(phase);
      uniforms.time.value = time;
      uniforms.motion.value = motion ? 1 : 0;
    }
    landscape.update(phase, time, motion, renderer.getPixelRatio());
    if (now - lastReflection >= 30) {
      reflectLandscape(water);
      lastReflection = now;
    }
    renderer.render(scene, camera);
    frame = requestAnimationFrame(draw);
  }

  function reflectLandscape(surface: Mesh) {
    // Mirror scene geometry below the waterline and let the water shader break up its reflection.
    const showFireflies = landscape.fireflies.visible;
    sky.visible = surface.visible = landscape.fireflies.visible = false;
    landscape.world.scale.y = -1;
    landscape.sky.position.y = -1;
    landscape.sun.position.y *= -1;
    renderer.clippingPlanes = reflectionClipping;
    renderer.setRenderTarget(reflections);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.clippingPlanes = noClipping;
    landscape.sun.position.y *= -1;
    landscape.sky.position.y = 1;
    landscape.world.scale.y = 1;
    sky.visible = surface.visible = true;
    landscape.fireflies.visible = showFireflies;
  }

  function fail() {
    if (disposed || failed) return;
    failed = true;
    cancelAnimationFrame(frame);
    events.onError();
  }

  function lost(event: Event) {
    event.preventDefault();
    fail();
  }

  function setPlaying(next: boolean) {
    playing = next;
    events.onPlaying(playing);
  }

  function motionChanged() {
    if (reduced.matches) setPlaying(false);
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost', lost);
  reduced.addEventListener('change', motionChanged);

  return {
    setPlaying,
    seek(next: number) {
      setPlaying(false);
      minute = next;
    },
    look(dx: number, dy: number) {
      yaw -= dx * .0038;
      tilt = MathUtils.clamp(tilt + dy * .0038, -1.19, 1.13);
    },
    move(next: PondView) {
      destination.copy(positions[next]);
      const bearing = camera.rotation.y;
      yaw = bearing + MathUtils.euclideanModulo(headings[next] - bearing + Math.PI, Math.PI * 2) - Math.PI;
      tilt = pitch;
    },
    ripple(x: number, y: number) {
      if (failed || !water) return false;
      ndc.set(x * 2 - 1, 1 - y * 2);
      raycaster.setFromCamera(ndc, camera);
      const [intersection] = raycaster.intersectObject(water, false);
      if (!intersection) return false;
      const { point } = intersection;
      material.uniforms.ripples.value[slot].set(point.x, point.z, time, 0);
      slot = (slot + 1) % material.uniforms.ripples.value.length;
      return true;
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      canvas.removeEventListener('webglcontextlost', lost);
      reduced.removeEventListener('change', motionChanged);
      sky.material.dispose();
      sky.geometry.dispose();
      material.dispose();
      reflections.dispose();
      landscape.dispose();
      renderer.dispose();
    },
  };
}
