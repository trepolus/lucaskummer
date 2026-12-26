/** Splats end where they have faded to five percent. */
const EDGE = "#define EDGE 1.7";

/** Every splat is one soft ellipse. `index` says which one to draw; its data comes from the textures. */
export const splatVertex = /* glsl */ `
${EDGE}
precision highp float;
precision highp int;

uniform highp sampler2D home, homeNormal, bed, warm, cold, warren, warrenNormal;
uniform float turn, landing, lift, stretch, pixels, visible, size, xray;
/** x, y on the screen and how strongly the cursor pushes. */
uniform vec3 cursor;
in float index;
out vec2 corner;
out vec3 paint;

// Must match progress() in splatSort.ts, or the splats are blended in the wrong order.
float progress(float whole, float delay) { return smoothstep(0., 1., clamp(whole * 1.6 - delay * .6, 0., 1.)); }

void main() {
  int width = textureSize(home, 0).x;
  ivec2 at = ivec2(int(index) % width, int(index) / width);
  vec4 h = texelFetch(home, at, 0);
  float chance = fract(h.w * 97.31);
  if (index >= visible || chance > mix(1., .07, xray)) { gl_Position = vec4(0., 0., 2., 1.); return; }
  vec4 b = texelFetch(bed, at, 0);
  vec4 w = texelFetch(warm, at, 0);
  vec4 c = texelFetch(cold, at, 0);
  vec3 r = texelFetch(warren, at, 0).xyz;

  float fall = progress(landing, h.w);
  float rise = progress(lift, h.w);
  float air = sin(fall * 3.14159) + sin(rise * 3.14159);
  vec3 place = mix(vec3(h.x, h.y * stretch, h.z), b.xyz, vec3(fall, fall * fall, fall));
  // On the way up the splats whirl once around the middle.
  float whirl = (1. - rise) * rise * 5.;
  vec3 up = mix(place, r, rise);
  up.xz = mat2(cos(whirl), sin(whirl), -sin(whirl), cos(whirl)) * up.xz;
  place = up + air * .3 * vec3(sin(h.w * 40. + h.y * 3.), 0., cos(h.w * 57. + h.x * 3.));

  vec4 eye = modelViewMatrix * vec4(place, 1.);
  vec4 clip = projectionMatrix * eye;
  float lying = fall * (1. - rise);

  vec3 normal = normalize(mix(mix(texelFetch(homeNormal, at, 0).xyz, vec3(0., 1., 0.), fall), texelFetch(warrenNormal, at, 0).xyz, rise) + 1e-4);
  normal = normalize(mat3(modelViewMatrix) * normal);
  // The far side of a finished shape is covered by its near side. Leaving it out halves the work.
  bool covered = normal.z < -.25 && air < .01 && lying < .5 && size < 1.5 && xray < .01;
  if (covered) { gl_Position = vec4(0., 0., 2., 1.); return; }

  float radius = b.w * size * mix(1., 4., xray) * projectionMatrix[1][1] * pixels * .5 / -eye.z;
  radius = max(radius, .55);
  float along = mix(w.a, 1., fall);
  // On the bed a splat lies flat, so it is seen foreshortened.
  float squash = mix(1., .55, lying);
  // Loose brushwork for LUCAS, level lines for KUMMER.
  float angle = c.a * (1. - turn) * (1. - fall);
  corner = position.xy * EDGE;
  vec2 reach = corner * 1.414 * radius * vec2(along, 1.);
  reach = vec2(cos(angle) * reach.x - sin(angle) * reach.y, (sin(angle) * reach.x + cos(angle) * reach.y) * squash);

  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec2 screen = clip.xy / clip.w;
  vec2 away = (screen - cursor.xy) * vec2(aspect, 1.);
  float near = exp(-dot(away, away) / .02) * cursor.z;
  vec2 push = normalize(away + 1e-5) * (.04 + .13 * chance) + vec2(-away.y, away.x) * .9 * chance;
  screen += near * push / vec2(aspect, 1.);
  gl_Position = vec4((screen + reach * 2. * vec2(1. / aspect, 1.) / pixels) * clip.w, clip.zw);

  // Paint: each splat changes colour at its own moment, blending all at once would pass through grey.
  float moment = .3 + fract(h.w * 7.) * .4;
  vec3 colour = mix(w.rgb, c.rgb, smoothstep(moment - .06, moment + .06, turn));
  colour = mix(colour, vec3(1., .4, .12), rise);

  // Light: the colour of a splat depends on where it is seen from, like lacquer.
  vec3 lamp = normalize(vec3(cursor.xy * vec2(.9, .7) + vec2(-.25, .55), .75));
  float facing = abs(normal.z);
  float diffuse = max(dot(normal, lamp), 0.);
  float shine = pow(max(dot(normal, normalize(lamp + vec3(0., 0., 1.))), 0.), 26.);
  vec3 film = .5 + .5 * cos(6.283 * (facing * .9 + vec3(0., .33, .67) + place.x * .12));
  // An imagined studio mirrored in the lacquer: a bright window above, a dark floor, a thin strip of light on the horizon.
  float up_ = reflect(vec3(0., 0., -1.), normal).y;
  float studio = smoothstep(.25, .6, up_) * smoothstep(1.05, .75, up_) * .55 + smoothstep(.07, .0, abs(up_ + .12)) * .22;
  float gloss = 1. - lying;
  float shade = .5 + .62 * diffuse - .22 * smoothstep(-.1, -.8, up_);
  paint = colour * mix(.95, shade, gloss)
    + gloss * (film * pow(1. - facing, 1.6) * .32 * mix(1., .35, turn * (1. - rise)) + (studio * mix(colour, vec3(1.), .45) + shine * .5) * mix(1., .6, turn * (1. - rise)));
}
`;

export const splatFragment = /* glsl */ `
${EDGE}
precision highp float;

uniform float xray;
in vec2 corner;
in vec3 paint;
out vec4 colour;

void main() {
  float distance2 = dot(corner, corner);
  if (distance2 > EDGE * EDGE) discard;
  float solid = exp(-distance2) * .98;
  // Under X-ray only the outline of each ellipse and a hint of its body remain.
  float outline = smoothstep(1.7, 2.2, distance2) * smoothstep(2.89, 2.5, distance2) * .9 + solid * .12;
  float cover = mix(solid, outline, xray);
  colour = vec4(paint * cover, cover);
}
`;
