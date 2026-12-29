// The camera's glass and film: soft focus, contact shadows, glow, colour grade, grain, and faults on demand.
import * as THREE from 'three';
const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }';
export class Lens {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.sc = new THREE.Scene(); this.sc.add(this.q); this.q.frustumCulled = false; this.fine = true;
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.main = rt({ depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.a = rt(); this.b = rt(); this.c = rt(); this.d = rt();
    const m = (f, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, defines: { DOF: 14, AOC: 8 } });
    this.bright = m('varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = vec3(0.); for(int i=0;i<4;i++){ vec2 o = vec2( float(i&1)*2.-1., float(i>>1)*2.-1. )*px; vec3 s = min( texture2D(t,u+o).rgb, vec3(3.) ); float l = max(s.r,max(s.g,s.b)); c += s*smoothstep(.95,2.4,l); } gl_FragColor = vec4( c*.25, 1. ); }', { t: null, px: new THREE.Vector2() });
    this.blur = m('varying vec2 u; uniform sampler2D t; uniform vec2 px; void main(){ vec3 c = texture2D(t,u).rgb*.227; c += (texture2D(t,u+px*1.385).rgb+texture2D(t,u-px*1.385).rgb)*.316; c += (texture2D(t,u+px*3.23).rgb+texture2D(t,u-px*3.23).rgb)*.0703; gl_FragColor = vec4(c,1.); }', { t: null, px: new THREE.Vector2() });
    this.film = m(`varying vec2 u; uniform sampler2D t, z, g1, g2; uniform vec2 px; uniform float near, far, focus, time, glitch, dark, cold, asp, soft, tanf, expo, still;
      float lin( float d ){ return near*far/( far - d*( far - near ) ); } float dz( vec2 p ){ return lin( texture2D( z, p ).x ); }
      float h( vec2 p ){ vec3 q = fract( vec3( p.xyx )*.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y )*q.z ); }
      vec3 aces( vec3 v ){ v = mat3( .59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777 )*v; vec3 a = v*( v + .0245786 ) - .000090537, b = v*( .983729*v + .4329510 ) + .238081; return clamp( mat3( 1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602 )*( a/b ), 0., 1. ); }
      void main(){
        vec2 p = u; float n = h( gl_FragCoord.xy + fract( time )*917. );
        if( glitch > .01 ){ float b = floor( p.y*26. + floor( time*30. )*7. ), r = h( vec2( b, floor( time*24. ) ) ); p.x += ( r > .72 ? ( r - .86 )*.9 : 0. )*glitch*.55; p.y += ( h( vec2( floor( time*18. ), 3. ) ) - .5 )*.02*glitch; }
        float D = dz( p ), coc = clamp( abs( D - focus )/D*soft/( focus + .35 ), 0., 1. );
        // contact shadows from the depth around this point
        float ao = 0., R = .085/( D*tanf ); float an = n*6.2832; for( int i = 0; i < AOC; i++ ){ float k = ( float( i ) + .5 )/float( AOC ), a = an + float( i )*2.4; vec2 o = vec2( cos( a )/asp, sin( a ) )*R*k*.5; float e = D - dz( p + o ); ao += smoothstep( .004, .03, e )*( 1. - smoothstep( .05, .22, e ) ); } ao = 1. - .58*ao/float( AOC );
        vec3 c = vec3( 0. ); float w = 0.; float rad = coc*.0125; vec2 ca = ( p - .5 )*dot( p - .5, p - .5 )*.0045 + vec2( glitch*.012, 0. );
        if( rad*asp > px.x*.7 ){ for( int i = 0; i < DOF; i++ ){ float k = sqrt( ( float( i ) + .5 )/float( DOF ) ), a = float( i )*2.39996 + n*( DOF > 9 ? .9 : 6.2832 ); vec2 o = vec2( cos( a )/asp, sin( a ) )*rad*k; float e = dz( p + o ), q = clamp( abs( e - focus )/e*soft/( focus + .35 ), 0., 1. ); float s = e < D - .03 ? q : 1.; s = max( s, .02 ); c += min( texture2D( t, p + o ).rgb, vec3( 5. ) )*s; w += s; } c /= w; }
        else { c = vec3( texture2D( t, p + ca ).r, texture2D( t, p ).g, texture2D( t, p - ca ).b ); }
        c *= ao; c += texture2D( g1, p ).rgb*.28 + texture2D( g2, p ).rgb*.36;
        c *= expo; float hi = max( c.r, max( c.g, c.b ) ); c *= hi > .7 ? ( .7 + ( hi - .7 )/( 1. + .62*( hi - .7 ) ) )/hi : 1.; c *= mix( vec3( 1. ), vec3( .80, .97, 1.18 ), cold*.9 );
        c = aces( c ); c = pow( c, vec3( 1./2.2 ) );
        float l = dot( c, vec3( .30, .59, .11 ) ); c = mix( vec3( l ), c, .84 - .6*cold ); c = mix( c*vec3( .86, 1.02, 1.05 ), c*vec3( 1.05, 1., .93 ), smoothstep( .05, .62, l ) ); c = c*c*( 3. - 2.*c )*.35 + c*.65;
        vec2 v = ( u - .5 )*vec2( .92, 1. ); c *= 1. - smoothstep( .22, .86, length( v )*1.18 )*.72;
        c += ( n - .5 )*( .055 + .25*glitch )*( 1.15 - l ); if( glitch > .01 ) c *= .86 + .28*step( .5, fract( u.y*230. ) );
        c *= 1. - dark; gl_FragColor = vec4( c, 1. );
      }`, { t: this.main.texture, z: this.main.depthTexture, g1: this.a.texture, g2: this.c.texture, px: new THREE.Vector2(), near: .03, far: 120, focus: 1, time: 0, glitch: 0, dark: 0, cold: 0, asp: 1, soft: 1.1, tanf: .3, expo: 1.22, still: 0 });
  }
  tier(q) { const [s, d, a] = [[0, 6, 4], [2, 8, 5], [4, 10, 6], [4, 14, 8]][q]; if (this.main.samples !== s) { this.main.dispose(); this.main.samples = s; } const D = this.film.defines; if (D.DOF !== d) { D.DOF = d; D.AOC = a; this.film.needsUpdate = true; } }
  size(w, h) { this.w = w; this.h = h; this.main.setSize(w, h); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.a.setSize(a, b); this.b.setSize(a, b); this.c.setSize(a >> 1 || 1, b >> 1 || 1); this.d.setSize(a >> 1 || 1, b >> 1 || 1); }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, c, o) {
    const r = this.r, B = this.bright.uniforms, K = this.blur.uniforms, F = this.film.uniforms, au = r.shadowMap.needsUpdate; r.setRenderTarget(this.main); r.render(scene, c); r.shadowMap.needsUpdate = false;
    if (this.quiet) return; B.t.value = this.main.texture; B.px.value.set(1.5 / this.w, 1.5 / this.h); this.pass(this.bright, this.a); const go = (x, y) => { K.t.value = x.texture; K.px.value.set(1 / x.width, 0); this.pass(this.blur, y); K.t.value = y.texture; K.px.value.set(0, 1 / y.height); this.pass(this.blur, x); }; go(this.a, this.b); K.t.value = this.a.texture; K.px.value.set(.5 / this.a.width, .5 / this.a.height); this.pass(this.blur, this.c); go(this.c, this.d); go(this.c, this.d);
    F.near.value = c.near; F.far.value = c.far; F.focus.value = o.focus; F.time.value = o.t % 60; F.glitch.value = o.glitch; F.dark.value = o.dark; F.cold.value = o.cold; F.asp.value = this.w / this.h; F.px.value.set(1 / this.w, 1 / this.h); F.tanf.value = Math.tan(c.fov * Math.PI / 360) * 2 * .5; this.pass(this.film, null);
  }
}
