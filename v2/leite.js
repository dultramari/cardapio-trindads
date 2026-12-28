/* Latte art com o dedo: simulação de fluido na placa de vídeo (Navier-Stokes em WebGL2).
   O leite empurra o café, como na xícara de verdade. Ferramentas: 'leite' (despeja) e 'palito' (só arrasta). */
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const CAB = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform vec2 px; `;
const F = {
  leva: CAB + `uniform sampler2D u,q; uniform float dt,perde; void main(){ vec2 c=v-dt*texture(u,v).xy; float r=length(v-.5); o=texture(q,c)*perde; o.xy*=r>.495?0.:1.; }`,
  tinta: CAB + `uniform sampler2D u,q; uniform float dt; vec4 T(vec2 c){ return texture(q,c); }
   void main(){ vec2 c=v-dt*texture(u,v).xy; /* volta e corrige: a borda do leite fica nítida */ vec4 a=T(c); vec2 c2=c+dt*texture(u,c).xy; vec4 b=T(clamp(c-(c2-v)*.5,0.,1.)); vec4 k1=T(c+px),k2=T(c-px),k3=T(c+vec2(px.x,-px.y)),k4=T(c+vec2(-px.x,px.y)); o=clamp(b,min(min(k1,k2),min(k3,k4)),max(max(k1,k2),max(k3,k4))); o=mix(o,a,.12); }`,
  soma: CAB + `uniform sampler2D q; uniform vec2 a,b; uniform vec3 f; uniform float r; float seg(vec2 p){ vec2 d=b-a; float t=clamp(dot(p-a,d)/max(dot(d,d),1e-8),0.,1.); return length(p-a-d*t); } void main(){ float d=seg(v); o=texture(q,v)+vec4(f*exp(-d*d/(r*r)),0.); }`,
  pinga: CAB + `uniform sampler2D q; uniform vec2 a,b; uniform float r; float seg(vec2 p){ vec2 d=b-a; float t=clamp(dot(p-a,d)/max(dot(d,d),1e-8),0.,1.); return length(p-a-d*t); } void main(){ float d=seg(v); float m=smoothstep(r,r*.72,d); o=vec4(max(texture(q,v).x,m),0.,0.,1.); }`,
  div: CAB + `uniform sampler2D u; uniform vec2 a; uniform float fonte,r; void main(){ float x=texture(u,v+vec2(px.x,0.)).x-texture(u,v-vec2(px.x,0.)).x, y=texture(u,v+vec2(0.,px.y)).y-texture(u,v-vec2(0.,px.y)).y; vec2 d=v-a; o=vec4(.5*(x+y)/px.x-fonte*exp(-dot(d,d)/(r*r)),0.,0.,1.); }`,
  pres: CAB + `uniform sampler2D q,d; void main(){ float s=texture(q,v+vec2(px.x,0.)).x+texture(q,v-vec2(px.x,0.)).x+texture(q,v+vec2(0.,px.y)).x+texture(q,v-vec2(0.,px.y)).x; o=vec4((s-texture(d,v).x*px.x*px.x)*.25*step(length(v-.5),.5),0.,0.,1.); }`,
  grad: CAB + `uniform sampler2D u,q; void main(){ vec2 g=vec2(texture(q,v+vec2(px.x,0.)).x-texture(q,v-vec2(px.x,0.)).x,texture(q,v+vec2(0.,px.y)).x-texture(q,v-vec2(0.,px.y)).x)*.5/px.x; o=vec4(texture(u,v).xy-g,0.,1.); }`,
  xicara: CAB + `uniform sampler2D q; uniform float t; const float A=.415;
   float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.28+n(p*4.4+9.)*.17; }
   void main(){ vec2 c=v-.5; float r=length(c), aa=1.4*px.x; if(r>.5){ o=vec4(0.); return; }
    vec2 w=c/A*.5+.5; /* a simulação vive dentro da borda */
    float m=texture(q,w).x, mx=texture(q,w+vec2(px.x*1.6,0.)).x-texture(q,w-vec2(px.x*1.6,0.)).x, my=texture(q,w+vec2(0.,px.x*1.6)).x-texture(q,w-vec2(0.,px.x*1.6)).x;
    float an=atan(c.y,c.x+1e-6), gi=fb(vec2(cos(an+r*7.),sin(an+r*7.))*r*22.+4.);
    vec3 cafe=mix(vec3(.45,.21,.075),vec3(.74,.42,.17),smoothstep(.28,.78,gi)); cafe=mix(cafe,vec3(.33,.14,.05),smoothstep(.62,1.,r/A)*.75); cafe*=.93+.14*n(c*260.);
    vec3 leite=vec3(.995,.955,.875)*(.965+.05*fb(c*30.)); float k=smoothstep(.30,.62,m); vec3 s=mix(cafe,vec3(.83,.55,.28),smoothstep(.05,.32,m)*.75); s=mix(s,leite,k);
    vec3 N=normalize(vec3(-mx*.9,-my*.9,1.)); float l=dot(N,normalize(vec3(-.5,.6,.7))); s*=.78+.30*l; s+=pow(max(l,0.),40.)*.10;
    s*=1.-.45*smoothstep(A-.05,A,r)*smoothstep(-.2,1.,dot(normalize(c+1e-5),vec2(-.6,.75))+.4); /* sombra da borda */
    /* cerâmica pintadinha com borda marrom, igual à da casa */
    float pint=step(.86,n(c*170.))*step(.55,n(c*60.+7.)); vec3 ce=vec3(.93,.885,.81)*(.92+.16*dot(normalize(c+1e-5),vec2(-.55,.7))); ce=mix(ce,vec3(.45,.27,.15),pint*.75); float b=(r-A)/(.5-A); ce=mix(ce,vec3(.50,.27,.12),smoothstep(.20,.0,b)*.85+smoothstep(.80,1.,b)*.55); ce*=.86+.22*sin(b*3.14159);
    vec3 f=mix(s,ce,smoothstep(A-aa,A+aa,r)); o=vec4(f,1.)*smoothstep(.5,.5-aa*2.,r); }`
};
export function criarLeite(canvas){
  const gl = canvas.getContext('webgl2', {alpha:true, premultipliedAlpha:true, antialias:false, preserveDrawingBuffer:true}); if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null; gl.getExtension('OES_texture_float_linear');
  const comp = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const vs = comp(gl.VERTEX_SHADER, VS), P = {}; for (const k in F){ const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, comp(gl.FRAGMENT_SHADER, F[k])); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); P[k] = {p, u: new Proxy({}, {get:(o, n) => n in o ? o[n] : (o[n] = gl.getUniformLocation(p, n))})}; }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const alvo = n => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('fb'); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); return {t, f, n}; };
  const par = n => ({a:alvo(n), b:alvo(n), troca(){ [this.a, this.b] = [this.b, this.a]; }}), NV = 144, NT = 640, vel = par(NV), pre = par(NV), dv = alvo(NV), tin = par(NT);
  const usa = (k, n, dst) => { gl.useProgram(P[k].p); gl.uniform2f(P[k].u.px, 1 / n, 1 / n); gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.viewport(0, 0, n, n); return P[k].u; }, tex = (l, i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(l, i); }, vai = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  const toque = {on:false, x:.5, y:.5, ax:.5, ay:.5, fer:'leite', pinga:0, vel:0}; let quieto = 99, tempo = 0, usou = false;
  function passo(dt){
    tempo += dt; const t = toque, dx = t.x - t.ax, dy = t.y - t.ay, mexe = Math.hypot(dx, dy); t.vel += (mexe / dt - t.vel) * Math.min(1, dt * 14); if (t.on || mexe > 1e-4) quieto = 0; else quieto += dt; if (quieto > 2.6) return false;
    let u = usa('leva', NV, vel.b.f); tex(u.u, 0, vel.a); tex(u.q, 1, vel.a); gl.uniform1f(u.dt, dt); gl.uniform1f(u.perde, Math.exp(-dt * (t.fer === 'palito' ? 3.4 : 2.6))); vai(); vel.troca();
    if (t.on && mexe > 1e-5){ const f = t.fer === 'palito' ? .26 : .16; u = usa('soma', NV, vel.b.f); tex(u.q, 0, vel.a); gl.uniform2f(u.a, t.ax, t.ay); gl.uniform2f(u.b, t.x, t.y); gl.uniform3f(u.f, dx / dt * f, dy / dt * f, 0); gl.uniform1f(u.r, t.fer === 'palito' ? .020 : .05); vai(); vel.troca(); }
    const jorra = t.on && t.fer === 'leite'; t.pinga += ((jorra ? 1 : 0) - t.pinga) * Math.min(1, dt * 9);
    u = usa('div', NV, dv.f); tex(u.u, 0, vel.a); gl.uniform2f(u.a, t.x, t.y); gl.uniform1f(u.fonte, t.pinga * (t.vel > .35 ? 3.6 : 9));  gl.uniform1f(u.r, .042); vai();
    for (let i = 0; i < 22; i++){ u = usa('pres', NV, pre.b.f); tex(u.q, 0, pre.a); tex(u.d, 1, dv); vai(); pre.troca(); }
    u = usa('grad', NV, vel.b.f); tex(u.u, 0, vel.a); tex(u.q, 1, pre.a); vai(); vel.troca();
    u = usa('tinta', NT, tin.b.f); tex(u.u, 0, vel.a); tex(u.q, 1, tin.a); gl.uniform1f(u.dt, dt); vai(); tin.troca();
    if (jorra){ u = usa('pinga', NT, tin.b.f); tex(u.q, 0, tin.a); gl.uniform2f(u.a, t.ax, t.ay); gl.uniform2f(u.b, t.x, t.y); gl.uniform1f(u.r, .036 - .017 * Math.min(1, t.vel / .9)); vai(); tin.troca(); }
    t.ax = t.x; t.ay = t.y; return true; }
  function desenha(){ const n = canvas.width; const u = usa('xicara', n, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); tex(u.q, 0, tin.a); gl.uniform1f(u.t, tempo); vai(); }
  function limpar(){ for (const f of [tin.a, tin.b, vel.a, vel.b, pre.a, pre.b]){ gl.bindFramebuffer(gl.FRAMEBUFFER, f.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } quieto = 0; toque.pinga = 0; }
  /* de fração da tela do canvas para dentro da xícara */
  const dentro = (fx, fy) => { let x = (fx - .5) / .415 * .5 + .5, y = (.5 - fy) / .415 * .5 + .5; const r = Math.hypot(x - .5, y - .5); if (r > .47){ x = .5 + (x - .5) * .47 / r; y = .5 + (y - .5) * .47 / r; } return [x, y]; };
  return {toque, passo, desenha, limpar, dentro,
    baixa(fx, fy){ const [x, y] = dentro(fx, fy); Object.assign(toque, {on:true, x, y, ax:x, ay:y}); }, move(fx, fy){ const [x, y] = dentro(fx, fy); toque.x = x; toque.y = y; }, solta(){ toque.on = false; }, tam(n){ canvas.width = canvas.height = n; }};
}
/* desenhos que a página faz sozinha: lista de [tempo, x, y, ferramenta ou null (levanta)] em coordenadas da xícara (0 a 1, y para cima) */
export const DESENHOS = {
  coracao: t => t < 3.2 ? [.5 + .10 * Math.sin(t * 5) * Math.max(0, 1 - t / 2.4), .52, 'leite'] : t < 3.45 ? [.5, .55 + (t - 3.2) * 1.1, null] : t < 4.5 ? [.5, .82 - (t - 3.45) / 1.05 * .56, 'palito'] : null,
  folha: t => t < .6 ? [.5, .28, 'leite'] : t < 4.6 ? [.5 + (.235 - .046 * (t - .6)) * Math.sin((t - .6) * 12.5), .27 + (t - .6) * .125, 'leite'] : t < 5.1 ? [.5, .78 + (t - 4.6) * .04, 'leite'] : t < 5.3 ? [.5, .9, null] : t < 6.1 ? [.5, .90 - (t - 5.3) / .8 * .72, 'palito'] : null
};
