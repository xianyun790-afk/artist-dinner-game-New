import { Matrix4, ShaderMaterial, Vector4, type Texture } from 'three';

const paintedLight = /* glsl */ `
  uniform vec4 lightPhase;
  uniform float time;
  uniform float motion;

  float grain(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
  }

  float pigment(vec2 point) {
    vec2 cell = floor(point);
    vec2 t = fract(point);
    t = t * t * (3.0 - 2.0 * t);
    return mix(mix(grain(cell), grain(cell + vec2(1, 0)), t.x),
      mix(grain(cell + vec2(0, 1)), grain(cell + vec2(1, 1)), t.x), t.y);
  }

  vec3 palette(vec3 dawn, vec3 day, vec3 dusk, vec3 night) {
    return dawn * lightPhase.x + day * lightPhase.y + dusk * lightPhase.z + night * lightPhase.w;
  }

  vec3 skyGradient(vec3 ray) {
    vec3 zenith = palette(vec3(.232, .346, .555), vec3(.139, .407, .688), vec3(.138, .187, .431), vec3(.008, .020, .065));
    vec3 horizon = palette(vec3(.786, .700, .613), vec3(.630, .803, .854), vec3(.891, .447, .302), vec3(.049, .057, .143));
    return mix(horizon, zenith, pow(smoothstep(-.025, .77, ray.y), .44));
  }

  vec3 sunRay() {
    return normalize(vec3(.53, dot(lightPhase, vec4(.15, .58, .13, .59)), -.84));
  }

  vec3 sunsetColor() {
    return palette(vec3(.98, .68, .46), vec3(.95, .89, .64), vec3(.98, .46, .21), vec3(.08, .11, .25));
  }
`;

function ambientUniforms() {
  return {
    time: { value: 0 }, motion: { value: 1 }, lightPhase: { value: new Vector4(1, 0, 0, 0) },
  };
}

export function pondSkyMaterial() {
  return new ShaderMaterial({
    uniforms: { ...ambientUniforms(), viewToWorld: { value: new Matrix4() }, clipToView: { value: new Matrix4() } },
    vertexShader: /* glsl */ `
      varying vec2 screen;
      void main() {
        screen = position.xy;
        gl_Position = vec4(screen, .999, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${paintedLight}
      uniform mat4 viewToWorld;
      uniform mat4 clipToView;
      varying vec2 screen;

      void main() {
        vec3 ray = normalize(mat3(viewToWorld) * (clipToView * vec4(screen, 1.0, 1.0)).xyz);
        vec3 color = skyGradient(ray);
        vec2 sweep = ray.xz * 5.0 + vec2(ray.y * 19.0, ray.y * 10.0) + time * motion * .011;
        float cloud = pigment(sweep) * .59 + pigment(sweep * 2.48 + 5.4) * .27 + pigment(sweep * 6.1) * .14;
        float wisps = smoothstep(.43, .67, cloud) * smoothstep(-.07, .11, ray.y) *
          (1.0 - .4 * smoothstep(.56, .89, ray.y));
        float glow = pow(max(0.0, dot(ray, sunRay())), 13.0);
        vec3 cloudLight = palette(vec3(.93, .81, .79), vec3(.78, .86, .87), vec3(.91, .51, .31), vec3(.055, .069, .137));
        color = mix(color, cloudLight, wisps * (.43 + .31 * glow));
        color += sunsetColor() * pow(glow, 3.0) * (.20 - .11 * lightPhase.w);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
    depthWrite: false,
    depthTest: false,
  });
}

export function pondMaterial(modelReflection: Texture) {
  return new ShaderMaterial({
    uniforms: {
      ...ambientUniforms(),
      modelReflection: { value: modelReflection },
      ripples: { value: Array.from({ length: 4 }, () => new Vector4(0, 0, -100, 0)) },
    },
    vertexShader: /* glsl */ `
      varying vec4 screenPosition;
      varying vec3 worldPosition;
      void main() {
        worldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(worldPosition, 1.0);
        screenPosition = gl_Position;
      }
    `,
    fragmentShader: /* glsl */ `
      ${paintedLight}
      uniform sampler2D modelReflection;
      uniform vec4 ripples[4];
      varying vec4 screenPosition;
      varying vec3 worldPosition;

      void main() {
        vec2 p = worldPosition.xz;
        vec3 toEye = normalize(cameraPosition - worldPosition);
        float distanceToEye = distance(cameraPosition, worldPosition);
        float flow = time * motion;
        vec2 strokes = vec2(p.x * 2.7 + .27 * sin(p.y * 2.7), p.y * 11.5);
        float broad = pigment(strokes * .54 + vec2(flow * .12, flow * .18));
        float threads = pigment(strokes + vec2(-flow * .18, flow * .27));
        float taper = pigment(strokes * vec2(1.6, 3.1) + vec2(flow * .14, -flow * .34));
        float daub = smoothstep(.43, .74, threads * .76 + taper * .24);
        float grainFade = 1.0 - smoothstep(12.0, 23.0, distanceToEye);
        float surface = .61 + .32 * broad + .09 * daub * grainFade;
        vec2 shift = vec2(
          sin(p.y * 9.2 + p.x * 1.2 - flow * 2.0) + (threads - .5) * 1.4,
          (broad - .5) * 1.9 + .39 * sin(p.y * 10.2 - flow * 1.9)
        ) * (.0021 + .002 * lightPhase.y) * motion;

        float wake = 0.0;
        float crest = 0.0;
        for (int i = 0; i < 4; ++i) {
          vec2 delta = p - ripples[i].xy;
          float radius = length(delta);
          float age = max(0.0, time - ripples[i].z);
          float ring = radius - age * 1.42;
          float envelope = exp(-ring * ring * 5.4 - age * .68) * smoothstep(.02, .18, age);
          float wave = sin(ring * 20.0) * envelope;
          shift += delta / max(radius, .02) * wave * .016 * motion;
          wake = max(wake, envelope * (.16 + .60 * daub));
          crest += max(wave, 0.0) * (.04 + .10 * taper);
        }

        vec3 blue = palette(vec3(.14, .30, .40), vec3(.063, .342, .455), vec3(.078, .166, .41), vec3(.012, .031, .092));
        vec3 skyDirection = vec3(-toEye.x, toEye.y, -toEye.z);
        skyDirection.y += .025 * (broad - .5);
        vec3 sky = skyGradient(skyDirection);
        float fresnel = pow(1.0 - toEye.y, 1.63);
        float sun = pow(max(0.0, dot(skyDirection, sunRay())), 43.0);
        vec3 color = mix(blue, sky * vec3(.59, .65, .82), .23 + .36 * fresnel) * surface;
        color += sun * sunsetColor() * (.24 + daub * (.52 + .29 * lightPhase.y)) * (1.0 - .94 * lightPhase.w);
        float sparkle = pow(daub, 5.0) * smoothstep(.62, .91, taper) * smoothstep(.34, .76, broad);
        color += vec3(.35, .46, .41) * sparkle * lightPhase.y;

        vec2 mirrorUV = screenPosition.xy / screenPosition.w * .5 + .5 + shift;
        vec4 mirror = texture2D(modelReflection, clamp(mirrorUV, .001, .999));
        float reflected = (.45 + fresnel * .36) * (.63 + .37 * broad);
        color = color * (1.0 - mirror.a * reflected) + mirror.rgb * reflected * vec3(.62, .72, .85);

        float mist = smoothstep(4.0, 18.0, distanceToEye) * (.28 + .19 * pigment(p * .29 + vec2(flow * .035, 0.0)));
        color = mix(color, vec3(.54, .64, .65), lightPhase.x * mist);
        vec3 bloom = mix(vec3(.76, .32, .48), vec3(.88, .62, .26), threads);
        color = mix(color, bloom, wake * .55 * (1.0 - lightPhase.w * .59));
        color += vec3(.61, .76, .89) * crest * (1.0 - lightPhase.w * .39);
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
