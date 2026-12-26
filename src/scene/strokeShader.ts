/** Every stroke is one soft ellipse. `index` says which stroke to draw; its data comes from the textures. */
export const strokeVertex = /* glsl */ `
precision highp float;
precision highp int;

uniform highp sampler2D home, bed, warm, cold;
uniform float turn, landing, stretch, pixels;
in float index;
out vec2 corner;
out vec3 paint;

void main() {
  int width = textureSize(home, 0).x;
  ivec2 at = ivec2(int(index) % width, int(index) / width);
  vec4 h = texelFetch(home, at, 0);
  vec4 b = texelFetch(bed, at, 0);
  vec4 w = texelFetch(warm, at, 0);
  vec4 c = texelFetch(cold, at, 0);

  // Must match progress() in strokeSort.ts, or the strokes are blended in the wrong order.
  float fall = smoothstep(0., 1., clamp(landing * 1.6 - h.w * .6, 0., 1.));
  float air = sin(fall * 3.14159);
  vec3 place = mix(vec3(h.x, h.y * stretch, h.z), b.xyz, vec3(fall, fall * fall, fall));
  place += air * .3 * vec3(sin(h.w * 40. + h.y * 3.), 0., cos(h.w * 57. + h.x * 3.));

  vec4 eye = modelViewMatrix * vec4(place, 1.);
  vec4 clip = projectionMatrix * eye;
  float radius = max(b.w * projectionMatrix[1][1] * pixels * .5 / -eye.z, .5);
  float along = mix(w.a, 1., fall);
  // On the bed a stroke lies flat, so it is seen foreshortened.
  float flat_ = mix(1., .55, fall);
  // Loose brushwork for LUCAS, level lines for KUMMER.
  float angle = c.a * (1. - turn) * (1. - fall);
  corner = position.xy * 2.;
  vec2 reach = corner * 1.414 * radius * vec2(along, 1.);
  reach = vec2(cos(angle) * reach.x - sin(angle) * reach.y, (sin(angle) * reach.x + cos(angle) * reach.y) * flat_);
  gl_Position = clip + vec4(reach * 2. * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.) / pixels * clip.w, 0., 0.);
  // Each stroke changes colour at its own moment: blending all at once would pass through grey.
  float moment = .3 + fract(h.w * 7.) * .4;
  paint = mix(w.rgb, c.rgb, smoothstep(moment - .06, moment + .06, turn));
}
`;

export const strokeFragment = /* glsl */ `
precision highp float;

in vec2 corner;
in vec3 paint;
out vec4 colour;

void main() {
  float distance2 = dot(corner, corner);
  if (distance2 > 4.) discard;
  float cover = exp(-distance2) * .97;
  colour = vec4(paint * cover, cover);
}
`;
