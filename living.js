// Living pictures: each photo has a depth map (name-d.webp). A shader moves near and far
// parts differently and lights the relief with a violet lamp that follows the pointer.
const Look = {x: 0, y: 0, tx: 0, ty: 0, last: -1e9};
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { Look.tx = e.clientX / innerWidth * 2 - 1; Look.ty = e.clientY / innerHeight * 2 - 1; Look.last = performance.now(); } }, {passive: true});
const stepLook = now => {
  let x = Look.tx, y = Look.ty;
  if (now - Look.last > 2500) { x = Math.sin(now / 2600) * .75; y = Math.cos(now / 3500) * .5; }  // drifts by itself on phones
  Look.x += (x - Look.x) * .07; Look.y += (y - Look.y) * .07;
};
const makeGL = (cv, frag, opts) => {
  const gl = cv.getContext('webgl', {antialias: false, alpha: true, premultipliedAlpha: false, ...opts}); if (!gl) return null;
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, frag]]) {
    const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; }
    gl.attachShader(p, o);
  }
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = {}; return {gl, u: n => u[n] ??= gl.getUniformLocation(p, n)};
};
const LIVE = `precision highp float;varying vec2 v;uniform sampler2D img,dep;uniform vec2 look,crop,px;uniform float k,now,desk;
float D(vec2 p){return texture2D(dep,p).r;}
void main(){
 vec2 c=(v-.5)*crop*.95+.5,off=vec2(look.x,-look.y)*.030*k,p=c;
 for(int i=0;i<10;i++)p=c+off*(D(p)-.45);
 vec3 col=texture2D(img,p).rgb;
 float e=.012,dx=D(p+vec2(e,0.))-D(p-vec2(e,0.)),dy=D(p+vec2(0.,e))-D(p-vec2(0.,e));
 vec3 n=normalize(vec3(-dx*5.,-dy*5.,1.)),L=vec3(vec2(look.x,-look.y)*.5+.5-v,.28);
 float dist=length(L);L/=dist;
 float lum=dot(col,vec3(.3,.5,.2)),lit=pow(max(dot(n,L),0.),3.)*exp(-dist*2.6);
 col+=vec3(.62,.28,1.)*lit*(.10+.55*lum);
 float edge=smoothstep(.10,.5,length(vec2(dx,dy)))*(.5+.5*sin(now*1.3+v.y*5.));
 col+=vec3(.7,.35,1.)*edge*.28;
 if(desk>.5){vec2 q=(p-vec2(.485,.555))/vec2(.17,.17);float s=exp(-dot(q,q)*.55);float f=.5+.5*sin(now*2.1)*sin(now*3.7+1.);col*=.80+.20*f*s+.08*s;col+=vec3(.5,.2,.9)*s*.13*f;}
 gl_FragColor=vec4(col,1.);}`;
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const Living = [];
document.querySelectorAll('[data-live]').forEach(async box => {
  try {
    const [img, dep] = await Promise.all([loadImg(box.dataset.live + '.webp'), loadImg(box.dataset.live + '-d.webp')]);
    const cv = document.createElement('canvas'), G = makeGL(cv, LIVE); if (!G) return;
    const {gl, u} = G;
    [img, dep].forEach((im, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    });
    gl.uniform1i(u('img'), 0); gl.uniform1i(u('dep'), 1); gl.uniform1f(u('k'), +box.dataset.k); gl.uniform1f(u('desk'), 'desk' in box.dataset ? 1 : 0);
    const host = box.querySelector('.in') || box; host.style.position = 'relative'; host.append(cv);
    const me = {seen: false, draw(now) {
      const w = host.clientWidth, h = host.clientHeight, q = Math.min(devicePixelRatio || 1, 2), W = Math.round(w * q), H = Math.round(h * q);
      if (!W || !H) return;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
      const a = img.width / img.height, b = W / H;
      gl.uniform2f(u('crop'), Math.min(1, b / a), Math.min(1, a / b)); gl.uniform2f(u('look'), Look.x, Look.y); gl.uniform1f(u('now'), now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }};
    cv.addEventListener('webglcontextlost', () => { cv.remove(); me.draw = () => {}; });
    new IntersectionObserver(es => { me.seen = es[0].isIntersecting; if (me.seen) me.draw(performance.now()); }).observe(host);
    Living.push(me); me.draw(performance.now());
  } catch { /* the plain photo stays */ }
});
