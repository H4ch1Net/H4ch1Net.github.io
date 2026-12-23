// The scene's shaders. The lighting copies the studio in art/route.py: three
// soft lamps, a dark polished floor, and the glow of the line.

const LIGHT = `
uniform vec3 eye;
uniform vec3 lampAt[3], lampRight[3], lampUp[3], lampAhead[3], lampColor[3], lampSize[3];
uniform vec3 green;
uniform float head, ghost, pulse, exposure, lamps, sky, polish;
uniform vec4 field; // the glow map's lower left corner, then one over its size
uniform sampler2D glowMap, alongMap;

float box(float x, float half_, float blur) {
  // Clamped: tanh of a large number is not a number on some graphics cards.
  vec2 t = tanh(clamp(1.2 * (half_ + vec2(-x, x)) / blur, -8., 8.));
  return 0.5 * (t.x + t.y);
}

// How much of each lamp a rough surface mirrors toward the eye.
vec3 shine(vec3 p, vec3 r, float rough, float stretch) {
  vec3 sum = vec3(0);
  for (int i = 0; i < 3; i++) {
    float facing = -dot(r, lampAhead[i]);
    if (facing < 0.02) continue;
    float far = dot(p - lampAt[i], lampAhead[i]) / facing;
    if (far < 0.) continue;
    vec3 hit = p + r * far - lampAt[i];
    float blur = far * rough * rough * 1.9 + 0.12;
    sum += lampColor[i] * box(dot(hit, lampRight[i]), lampSize[i].x, blur)
      * box(dot(hit, lampUp[i]), lampSize[i].y, blur * stretch) * smoothstep(0.02, 0.5, facing);
  }
  return sum * lamps * polish;
}

vec3 soft(vec3 p, vec3 n) {
  vec3 sum = vec3(0);
  for (int i = 0; i < 3; i++) {
    vec3 to = lampAt[i] - p;
    float d2 = dot(to, to);
    to /= sqrt(d2);
    float area = lampSize[i].x * lampSize[i].y * 4.;
    float leaves = max(-dot(to, lampAhead[i]), 0.);
    sum += lampColor[i] * area * leaves * leaves * max(dot(n, to) * 0.8 + 0.2, 0.) / (d2 + area * 0.3);
  }
  return sum * lamps + vec3(0.92, 0.96, 1.) * sky * (0.55 + 0.45 * n.z);
}

// The line: how bright it is at a point of the route.
float lit(float along, float slow) {
  float on = 1. - smoothstep(head - 0.05, head + 0.05, along);
  float wave = exp(-pow((along - pulse) * 0.55, 2.)) * 1.6;
  return mix(ghost, 1. + wave, on) * slow;
}
// x: distance to the line. y: how bright the nearest part of it is.
vec2 nearest(vec2 p) {
  vec2 uv = (p - field.xy) * field.zw;
  vec2 along = texture(alongMap, uv).yz;
  return vec2(texture(glowMap, uv).x, lit(along.x, along.y));
}

vec3 develop(vec3 c) {
  // AgX, as Blender uses it, with a little more contrast.
  c = mat3(0.842479, 0.0423282, 0.0423756, 0.0784336, 0.878468, 0.0784336, 0.0792237, 0.0791661, 0.879142) * (c * exposure);
  c = clamp((log2(max(c, 1e-7)) + 12.47393) / 16.5, 0., 1.);
  vec3 a = c * c, b = a * a;
  c = 15.5 * b * a - 40.14 * b * c + 31.96 * b - 6.868 * a * c + 0.4298 * a + 0.1191 * c - 0.00232;
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(luma + (pow(max(c, 0.), vec3(1.22)) - luma) * 1.18, 0.);
  c = mat3(1.19688, -0.0528969, -0.0529716, -0.0980209, 1.1519, -0.0980435, -0.0990297, -0.0989612, 1.15107) * c;
  return clamp(c, 0., 1.);
}
float grain(vec2 at) {
  return (fract(52.9829189 * fract(dot(at, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.;
}
`

/* The rover ----------------------------------------------------------- */

export const roverVertex = `
in vec3 spot, normal;
in float open;
uniform mat4 view, body, part;
uniform float unit_, flip;
out vec3 at, n;
out float light;
void main() {
  vec4 p = body * (part * vec4(spot * unit_, 1.));
  at = p.xyz;
  n = mat3(body) * (mat3(part) * normal);
  light = open;
  p.z *= flip;
  gl_Position = view * p;
}`

export const roverFragment = `${LIGHT}
in vec3 at, n;
in float light;
uniform vec3 color;
uniform float rough, glow, mirrored;
out vec4 pixel;
void main() {
  vec3 N = normalize(n), V = normalize(eye - at);
  float facing = max(dot(N, V), 0.02);
  vec3 c;
  if (glow > 0.) c = color * min(glow, 14.) * (glow > 20. ? 1. : 0.25 + 0.75 * lamps);
  else {
    float open_ = light * light;
    vec3 around = soft(at, N) + vec3(0.05, 0.056, 0.064) * lamps * (0.6 + 0.4 * N.z);
    // Light that the floor and the line throw back up.
    vec2 line = nearest(at.xy);
    float under = 0.55 - 0.45 * N.z;
    around += green * line.y * under * 0.16 / (1. + 3. * line.x * line.x + 4. * at.z * at.z);
    around += vec3(0.02, 0.03, 0.5) * exp(-7. * at.z) * under;
    c = color * around * light;
    float f = 0.04 + 0.96 * pow(1. - facing, 5.) * (1. - rough);
    vec3 R = reflect(-V, N);
    c += shine(at, R, rough + 0.12, 1.) * f * open_ * 1.5;
    if (R.z < -0.02) {
      vec2 hit = nearest(at.xy - R.xy * at.z / R.z);
      c += green * hit.y * f * open_ * 0.4 / (1. + 8. * hit.x * hit.x);
    }
  }
  // The mirror image is stored as a square root: it keeps the dark tones.
  pixel = mirrored > 0. ? vec4(sqrt(min(c * 0.25, 1.)), 1.) : vec4(develop(c) + grain(gl_FragCoord.xy), 1.);
}`

/* The floor ----------------------------------------------------------- */

export const floorVertex = `
in vec2 corner;
uniform mat4 view;
uniform vec4 area;
out vec3 at;
void main() {
  at = vec3(mix(area.xy, area.zw, corner), 0.);
  gl_Position = view * vec4(at, 1.);
}`

export const floorFragment = `${LIGHT}
in vec3 at;
uniform sampler2D concreteMap, shadeMap, mirrorMap;
uniform vec4 tape; // west, south, east, north
uniform vec4 rover; // x, y, cos, sin
uniform vec2 screen;
uniform vec4 zone; // the obstacle zone, as tape
uniform float reach, fade, sensor, chart;
out vec4 pixel;

float strip(float d) { return 1. - smoothstep(0.25, 0.268, abs(d)); }

/** The floor as a map: a tile every 60 cm, and the obstacle zone in stripes. */
float drawn(vec2 q) {
  vec2 size = fwidth(q), cell = abs(mod(q + 3., 6.) - 3.) / size;
  float inside = step(tape.x, q.x) * step(q.x, tape.z) * step(tape.y, q.y) * step(q.y, tape.w);
  float ink = (1. - smoothstep(0.4, 1.4, min(cell.x, cell.y))) * mix(0.3, 1., inside) * 0.5;
  vec2 deep = min(q - zone.xy, zone.zw - q);
  float edge = min(deep.x / size.x, deep.y / size.y);
  if (edge > 0.) {
    float across = abs(fract((q.x + q.y) * 0.9) - 0.5) / (0.9 * (size.x + size.y));
    ink = max(ink, max(1. - smoothstep(1., 2.2, edge), (1. - smoothstep(0.5, 1.3, across)) * 0.6));
  }
  return ink;
}

void main() {
  vec3 V = eye - at;
  float far = length(V);
  V /= far;
  vec4 wide = texture(concreteMap, at.xy / 19.), fine = texture(concreteMap, at.yx / 3.7 + 0.31);
  float shade = wide.r * mix(0.8, 1.25, fine.r) * 1.6;
  float rough = clamp(wide.g * mix(0.85, 1.2, fine.g) * 0.95, 0.12, 0.6);
  vec2 bump = (wide.ba - 0.5) * 0.012 + (fine.ba - 0.5) * 0.012;
  vec3 color = vec3(0.98, 1., 1.05) * 0.04 * mix(shade, 0.42, chart * 0.9);

  // The tape, laid by hand: its edges wander a little.
  vec2 wander = (texture(concreteMap, at.yx / 23.).rg - 0.5) * 0.09;
  float inX = smoothstep(tape.x - 0.26, tape.x - 0.24, at.x) * (1. - smoothstep(tape.z + 0.32, tape.z + 0.34, at.x));
  float inY = smoothstep(tape.y - 0.36, tape.y - 0.34, at.y) * (1. - smoothstep(tape.w + 0.25, tape.w + 0.27, at.y));
  float taped = max(
    max(strip(at.x - tape.x + wander.x), strip(at.x - tape.z + wander.x)) * inY,
    max(strip(at.y - tape.y + wander.y), strip(at.y - tape.w + wander.y)) * inX);
  color = mix(color, vec3(0.005, 0.036, 0.15) * mix(0.85, 1.15, fine.r), taped);
  rough = mix(rough, 0.72, taped);
  bump *= 1. - 0.6 * taped;

  vec3 N = normalize(vec3(bump, 1.));
  float facing = max(dot(N, V), 0.02);
  vec3 R = reflect(-V, N);
  R.z = max(R.z, 0.02);
  float f = 0.04 + 0.96 * pow(1. - facing, 5.) * (1. - rough) * (1. - 0.7 * taped);

  // How much of the sky the rover hides from this spot.
  vec2 rel = at.xy - rover.xy;
  rel = vec2(rel.x * rover.z + rel.y * rover.w, rel.y * rover.z - rel.x * rover.w);
  vec2 uv = rel / reach * 0.5 + 0.5;
  vec2 rim = smoothstep(vec2(0), vec2(0.12), uv) * (1. - smoothstep(vec2(0.88), vec2(1), uv));
  float open_ = mix(1., texture(shadeMap, uv).r, rim.x * rim.y);
  open_ *= open_;

  vec3 around = soft(at, N) * open_;
  vec2 line = nearest(at.xy);
  around += green * line.y * (0.55 / (1. + 12. * line.x * line.x) + 0.07 / (1. + line.x * line.x)) * mix(0.35, 1., open_);
  vec2 led = rel - vec2(0.84, -0.72);
  around += vec3(0.03, 0.05, 1.) * 26. * sensor / (1. + 90. * dot(led, led));
  vec3 c = color * around;

  // What the polish mirrors: the lamps, the line and the rover.
  vec3 gloss = shine(at, R, rough, 1. + 1.6 * (1. - facing));
  float reachUp = 0.3 / R.z;
  vec2 seen = nearest(at.xy + R.xy * reachUp);
  float blur = 0.05 + reachUp * rough * rough * 1.5;
  gloss += green * seen.y * 0.8 * exp(-pow(seen.x / blur, 2.)) * 0.05 / blur;
  vec2 where = gl_FragCoord.xy / screen + bump * vec2(0.5, 0.5);
  float lod = 1. + 5. * rough;
  vec4 mirror = textureLod(mirrorMap, where, lod) * polish;
  gloss = gloss * (1. - mirror.a) * mix(0.5, 1., open_) + mirror.rgb * mirror.rgb * 4.;
  c += gloss * f * 1.25;
  if (chart > 0.) c += vec3(0.055, 0.062, 0.062) * drawn(at.xy) * chart * (1. - taped);

  c *= exp(-pow(far / fade, 2.5));
  pixel = vec4(develop(c) + grain(gl_FragCoord.xy), 1.);
}`

/* The line ------------------------------------------------------------ */

export const lineVertex = `
in vec4 place_; // x, y, distance along the route, how slowly the rover went
in vec3 way; // direction, longer at a corner, and which side of the ribbon this is
uniform mat4 view;
uniform vec2 screen;
uniform float width, soften, focus, lens, lift;
out float along, slow, side, thin;
void main() {
  vec4 a = view * vec4(place_.xy, lift, 1.), b = view * vec4(place_.xy + way.xy * 0.05, lift, 1.);
  vec2 d = (b.xy * a.w - a.xy * b.w) * screen;
  d = dot(d, d) > 0. ? normalize(d) : vec2(1, 0);
  float far = max(a.w, 0.1);
  // Out of focus, the line gets wider and fainter. It never gets thinner than a pixel.
  float size = width * lens / far * screen.y * 0.5;
  float wide = max(size, 0.9) + soften * abs(far - focus) / far * screen.y * 0.0032;
  thin = size / wide;
  a.xy += vec2(-d.y, d.x) * way.z * length(way.xy) * (wide + 1.) / screen * 2. * a.w;
  along = place_.z;
  slow = place_.w;
  side = way.z * (wide + 1.) / wide;
  gl_Position = a;
}`

export const lineFragment = `${LIGHT}
in float along, slow, side, thin;
uniform float strength;
out vec4 pixel;
void main() {
  float shape = 1. - smoothstep(0.3, 1.1, abs(side));
  float heat = lit(along, slow) * strength * thin;
  // Its hottest part burns toward white, as on film.
  vec3 c = green * heat * shape + vec3(0.35, 0.9, 0.5) * pow(shape, 2.) * heat * 0.16;
  pixel = vec4(develop(c), 0.);
}`

/* Made once at the start ---------------------------------------------- */

export const copyVertex = `
in vec2 corner;
out vec2 uv;
void main() {
  uv = corner;
  gl_Position = vec4(corner * 2. - 1., 0., 1.);
}`

// Dark polished concrete: clouds from the pour, wear from the polisher, grit and
// a few hairline scratches. Red is its shade, green how rough it is, and blue and
// alpha its slope. The pattern repeats, so every lookup wraps around.
export const concreteFragment = `
in vec2 uv;
out vec4 pixel;
vec2 hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float noise(vec2 p, vec2 size) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  #define H(o) hash(mod(i + o, size)).x
  return mix(mix(H(vec2(0)), H(vec2(1, 0)), f.x), mix(H(vec2(0, 1)), H(vec2(1)), f.x), f.y);
}
float cloud(vec2 p, float size, int layers, float keep) {
  float sum = 0., weight = 1., total = 0.;
  for (int k = 0; k < layers; k++) {
    sum += weight * noise(p * size + float(k) * 17., vec2(size));
    total += weight;
    weight *= keep;
    size *= 2.;
  }
  return sum / total;
}
float height(vec2 p) { return cloud(p, 40., 4, 0.55) + 0.35 * noise(p * 500., vec2(500)); }
void main() {
  float shade = mix(0.5, 1.4, smoothstep(0.28, 0.72, cloud(uv, 5., 8, 0.62)));
  shade *= mix(0.78, 1.2, smoothstep(0.3, 0.7, cloud(uv + 0.4, 26., 6, 0.66)));
  shade *= mix(0.9, 1.1, noise(uv * 512., vec2(512)));
  float rough = mix(0.17, 0.44, smoothstep(0.3, 0.7, cloud(uv + 0.7, 9., 7, 0.66)));
  rough *= mix(0.88, 1.16, noise(uv * 170., vec2(170)));
  float scratch = 0.;
  for (int k = 0; k < 26; k++) {
    vec2 a = hash(vec2(float(k), 3.)), b = hash(vec2(float(k), 9.));
    vec2 p = fract(uv - a + 0.5) - 0.5;
    float turn = b.x * 3.1416;
    vec2 q = vec2(p.x * cos(turn) + p.y * sin(turn), p.y * cos(turn) - p.x * sin(turn));
    q.y += q.x * q.x * (b.y - 0.5);
    scratch += (1. - smoothstep(0., 0.0011, abs(q.y))) * (1. - smoothstep(0., 0.05 + 0.2 * b.y, abs(q.x)));
  }
  float e = 1. / 1024.;
  vec2 slope = vec2(height(uv + vec2(e, 0)) - height(uv - vec2(e, 0)), height(uv + vec2(0, e)) - height(uv - vec2(0, e)));
  pixel = vec4(shade * 0.5, rough + 0.12 * scratch, slope * 2.5 + 0.5);
}`
