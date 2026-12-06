import {
  BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, FogExp2, Group, HemisphereLight,
  Mesh, MeshStandardMaterial, Points, ShaderMaterial, Texture, Vector4, type Scene,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { gameAsset } from '@/lib/gameAssets';

const skyTints = ['#d8edf3', '#dceffc', '#c8c1ef', '#9eafff'].map(hex => new Color(hex));
const sunTints = ['#ffe2c7', '#fff3d4', '#ffba7f', '#91b4ff'].map(hex => new Color(hex));
const fillLevels = new Vector4(1.84, 2.38, 1.39, .64);
const sunLevels = new Vector4(1.41, 2.37, 1.83, .43);
const sunHeights = new Vector4(2.1, 6.8, 1.6, 5.5);
const skyFog = ['#b7c7c4', '#adccd2', '#a1a0b5', '#354267'].map(hex => new Color(hex));

function buildFireflies() {
  const positions = [];
  const seeds = [];
  for (let i = 0; i < 35; i++) {
    const angle = i * 2.39996;
    const ring = i % 5;
    positions.push(Math.cos(angle) * (5.0 + ring * .81), .34 + (i % 7) * .22, .7 + Math.sin(angle) * (4.0 + ring * .91));
    seeds.push((i * .7182818) % 1);
  }
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('seed', new Float32BufferAttribute(seeds, 1));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, strength: { value: 0 }, scale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float time;
      uniform float scale;
      varying float blink;
      void main() {
        vec3 pos = position;
        float pace = time * (.43 + seed) + seed * 27.0;
        pos.xz += vec2(cos(pace), sin(pace * .88)) * .40;
        pos.y += sin(pace * 1.3) * .24;
        vec4 eye = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = scale * clamp((31.0 + seed * 46.0) / -eye.z, 3.5, 10.0);
        blink = .18 + .82 * pow(max(0.0, sin(time * (1.4 + seed) + seed * 74.0)), 3.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float strength;
      varying float blink;
      void main() {
        vec2 offset = gl_PointCoord - .5;
        float r = dot(offset, offset);
        float alpha = exp(-r * 86.0) + .19 * exp(-r * 17.0);
        gl_FragColor = vec4(1.0, .83, .37, alpha * blink * strength);
        #include <colorspace_fragment>
      }
    `,
  });
  return new Points(geometry, material);
}

function addBrushTexture(material: MeshStandardMaterial, terrain: boolean) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 brushPosition;\n' + shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nbrushPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    );
    shader.fragmentShader = /* glsl */ `
      varying vec3 brushPosition;

      float brushGrain(vec2 p) {
        return fract(sin(dot(p, vec2(121.7, 301.9))) * 43758.5453);
      }

      float brushPigment(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(brushGrain(cell), brushGrain(cell + vec2(1, 0)), f.x),
          mix(brushGrain(cell + vec2(0, 1)), brushGrain(cell + vec2(1, 1)), f.x), f.y);
      }
    ` + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec2 br = brushPosition.xz + brushPosition.y * vec2(.71, .97);
      float wash = brushPigment(br * 2.1);
      vec2 stroke = br * vec2(13.0, 25.0) + vec2(wash * 1.7, wash * 4.0);
      float pigment = smoothstep(.2, .78, brushPigment(stroke)) - .5;
      diffuseColor.rgb *= ${terrain ? '.90 + .26 * wash + .29 * pigment' : '.95 + .16 * wash + .17 * pigment'};`,
    );
  };
  material.customProgramCacheKey = () => terrain ? 'giverny-ground-paint' : 'giverny-model-paint';
}

export function createPondLandscape(scene: Scene) {
  const world = new Group();
  const sky = new HemisphereLight(skyTints[0], '#9bb2ad');
  const sun = new DirectionalLight(sunTints[0]);
  const fog = new FogExp2(skyFog[0]);
  const fireflies = buildFireflies();
  scene.fog = fog;
  scene.add(world, sky, sun, fireflies);
  const resources = new Set<{ dispose(): void }>();
  const lilyPads: Array<{ object: Mesh; height: number }> = [];
  const tinter = new Color();
  let disposed = false;

  const ready = new GLTFLoader().loadAsync(gameAsset('/models/monet-garden/giverny.glb')).then(({ scene: model }) => {
    let pond: Mesh | undefined;
    model.traverse(object => {
      if (!(object instanceof Mesh)) return;
      resources.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        resources.add(material);
        if (!(material instanceof MeshStandardMaterial)) continue;
        for (const value of Object.values(material)) if (value instanceof Texture) resources.add(value);
        if (material.name.startsWith('Leaves_TwistedTree')) {
          material.alphaTest = .47;
          material.transparent = false;
          material.depthWrite = true;
        }
        addBrushTexture(material, object.name === 'Garden_Terrain');
      }
      if (object.name === 'Water_Surface') pond = object;
      if (object.name.startsWith('Lily_')) lilyPads.push({ object, height: object.position.y });
    });
    if (disposed) release();
    if (!pond) throw new Error('The garden is missing its water surface');
    if (!disposed) world.add(model);
    return pond;
  });

  function release() {
    for (const resource of resources) resource.dispose();
    resources.clear();
  }

  return {
    ready,
    world,
    sky,
    sun,
    fireflies,
    update(phase: Vector4, time: number, motion: boolean, scale: number) {
      sky.color.setRGB(0, 0, 0);
      sun.color.setRGB(0, 0, 0);
      fog.color.setRGB(0, 0, 0);
      for (let i = 0; i < 4; i++) {
        const weight = phase.getComponent(i);
        sky.color.add(tinter.copy(skyTints[i]).multiplyScalar(weight));
        sun.color.add(tinter.copy(sunTints[i]).multiplyScalar(weight));
        fog.color.add(tinter.copy(skyFog[i]).multiplyScalar(weight));
      }
      sky.intensity = phase.dot(fillLevels);
      sun.intensity = phase.dot(sunLevels);
      sun.position.set(6.1, phase.dot(sunHeights), 4.8);
      fog.density = .022 + .022 * phase.x + .010 * phase.w;
      fireflies.visible = phase.w > .001;
      fireflies.material.uniforms.time.value = motion ? time : 0;
      fireflies.material.uniforms.strength.value = phase.w;
      fireflies.material.uniforms.scale.value = scale;
      for (const { object, height } of lilyPads) {
        const wave = motion ? Math.sin(time * 1.25 + object.position.x * 4.3 + object.position.z) : 0;
        object.position.y = height + .009 * wave;
      }
    },
    dispose() {
      disposed = true;
      world.clear();
      release();
      fireflies.geometry.dispose();
      fireflies.material.dispose();
      scene.remove(world, sky, sun, fireflies);
    },
  };
}
