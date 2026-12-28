/* Copo 3D ao vivo: vidro com refração, líquido em camadas, gelo, bolhas, frutas, coberturas e vapor.
   Tudo é calculado na hora, no aparelho do cliente, a partir de RECEITAS (receitas.js). */
import * as T from './vendor/three.module.min.js';

const FORMAS = {
  dose:    {H:1.25, r:[.46,.56,.62,.65,.66]},
  caneca:  {H:1.62, r:[.60,.80,.87,.88,.87]},
  redondo: {H:2.05, r:[.60,.86,.94,.89,.78]},
  alto:    {H:2.60, r:[.53,.57,.61,.65,.69]}
};
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
function raio(r, t){ t = lim(t, 0, 1) * 4; const i = Math.min(3, Math.floor(t)), f = t - i, a = r[Math.max(0, i - 1)], b = r[i], c = r[i + 1], d = r[Math.min(4, i + 2)];
  return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); }
const cor = h => new T.Color(h);

const RUIDO = `
float ale(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
float ru(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(mix(ale(i),ale(i+vec3(1,0,0)),f.x),mix(ale(i+vec3(0,1,0)),ale(i+vec3(1,1,0)),f.x),f.y),mix(mix(ale(i+vec3(0,0,1)),ale(i+vec3(1,0,1)),f.x),mix(ale(i+vec3(0,1,1)),ale(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return ru(p)*.55+ru(p*2.1+3.)*.28+ru(p*4.3+7.)*.17; }`;
const SAIDA = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;

export function criarCopo(canvas){
  const R = new T.WebGLRenderer({canvas, antialias:true, alpha:false, powerPreference:'high-performance'});
  R.toneMapping = T.NoToneMapping; R.transmissionResolutionScale = .7;
  let dpr = Math.min(window.devicePixelRatio || 1, 2); R.setPixelRatio(dpr);
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .05, 60);

  /* estúdio de luz: grandes softboxes viram reflexo no vidro */
  { const s = new T.Scene(), cx = (w, h, x, y, z, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: cor(c).multiplyScalar(i), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({color:'#4a4038', side:T.BackSide})));
    cx(3, 9, -7, 3, 3, '#fff4e0', 7); cx(1.2, 9, 7, 2, 2, '#ffe9c8', 9); cx(9, 5, 0, 9, 1, '#ffffff', 3.2); cx(5, 3, 2, 2, 9, '#fff1dc', 1.1); cx(12, 4, 0, -7, 0, '#6b3a1e', .8);
    const pm = new T.PMREMGenerator(R); cena.environment = pm.fromScene(s, .035).texture; pm.dispose(); }
  const sol = new T.DirectionalLight('#fff0d8', 2.2); sol.position.set(-3, 6, 5); cena.add(sol);

  /* fundo: cor da bebida, luz atrás do copo, sombra embaixo e o nome gigante (que o vidro distorce) */
  const vazio = new T.CanvasTexture(document.createElement('canvas'));
  const uF = {c1:{value:cor('#195d44')}, tinta:{value:cor('#f8efe1')}, tA:{value:vazio}, tB:{value:vazio}, mx:{value:1}, foco:{value:new T.Vector2(.5,.5)}, base:{value:new T.Vector3(.5,.3,.2)}, asp:{value:1}, forca:{value:1}, res:{value:new T.Vector2(1,1)}};
  const fundo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms:uF, depthWrite:false, depthTest:false,
    vertexShader:`varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,.9999,1.); }`,
    fragmentShader:`varying vec2 v; uniform vec3 c1,tinta,base; uniform sampler2D tA,tB; uniform float mx,asp,forca; uniform vec2 foco;
    void main(){ vec2 d=(v-foco)*vec2(asp,1.); float r=length(d);
      vec3 c=mix(c1*1.55+.02, c1*.62, smoothstep(.0,.95,r)); c=mix(c,c1,.35);
      vec2 s=(v-base.xy)*vec2(asp,3.6); c*=1.-.46*exp(-dot(s,s)/(base.z*base.z));
      float a=texture2D(tA, v+vec2(0.,mx*.10)).a*(1.-smoothstep(0.,.55,mx)), b=texture2D(tB, v-vec2(0.,(1.-mx)*.10)).a*smoothstep(.45,1.,mx);
      c=mix(c,tinta,clamp(a+b,0.,1.)*forca); gl_FragColor=vec4(c,1.); ${SAIDA} }`}));
  fundo.frustumCulled = false; fundo.renderOrder = -10; cena.add(fundo);

  const G = new T.Group(); cena.add(G);          // copo inteiro
  const eixo = new T.Group(); G.add(eixo);       // o que gira

  /* ---- vidro: perfil torneado, recalculado quando a forma muda ---- */
  const SEG = 72, PAREDE = 26, est = {H:2.6, r:[...FORMAS.alto.r], nivel:0, cores:Array.from({length:6}, () => cor('#ecd3ab')), ate:[1,1,1,1,1,1]};
  const NP = 1 + 2 + PAREDE + 5 + PAREDE + 1, vg = new T.BufferGeometry(), vp = new Float32Array(NP * (SEG + 1) * 3), vn = new Float32Array(NP * (SEG + 1) * 3);
  { const ix = []; for (let i = 0; i < NP - 1; i++) for (let j = 0; j < SEG; j++){ const a = i * (SEG + 1) + j, b = a + SEG + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    vg.setIndex(ix); vg.setAttribute('position', new T.BufferAttribute(vp, 3)); vg.setAttribute('normal', new T.BufferAttribute(vn, 3)); }
  const CS = Array.from({length: SEG + 1}, (_, j) => [Math.cos(j / SEG * 6.283185), Math.sin(j / SEG * 6.283185)]);
  function torneia(){
    const {H, r} = est, e = .055, fb = .17, P = []; P.push([0, -fb]); P.push([r[0] * .86, -fb]); P.push([r[0] + e * .6, -fb + .06]);
    for (let i = 0; i < PAREDE; i++){ const t = i / (PAREDE - 1); P.push([raio(r, t) + e, t * H]); }
    const rt = r[4]; for (let i = 0; i < 5; i++){ const a = (i + 1) / 6 * Math.PI; P.push([rt + e / 2 + Math.cos(a) * e / 2, H + Math.sin(a) * e * .5]); }
    for (let i = 0; i < PAREDE; i++){ const t = 1 - i / (PAREDE - 1); P.push([Math.max(raio(r, t), .01) * (t < .06 ? Math.sqrt(.35 + .65 * t / .06) : 1), t * H]); } P.push([0, .0]);
    for (let i = 0; i < NP; i++){ const a = P[Math.max(0, i - 1)], b = P[Math.min(NP - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nr = dy / l, ny = -dx / l;
      for (let j = 0; j <= SEG; j++){ const k = (i * (SEG + 1) + j) * 3, [c, s] = CS[j]; vp[k] = P[i][0] * c; vp[k + 1] = P[i][1]; vp[k + 2] = P[i][0] * s; vn[k] = nr * c; vn[k + 1] = ny; vn[k + 2] = nr * s; } }
    vg.attributes.position.needsUpdate = vg.attributes.normal.needsUpdate = true; vg.boundingSphere = new T.Sphere(new T.Vector3(0, 1.2, 0), 2.4);
  }
  const vidro = new T.Mesh(vg, new T.MeshPhysicalMaterial({color:'#ffffff', transmission:1, roughness:.015, ior:1.42, thickness:.42, envMapIntensity:.95, specularIntensity:1, side:T.FrontSide, attenuationColor:cor('#e8f3ea'), attenuationDistance:6}));
  vidro.material.depthWrite = false; vidro.renderOrder = 3; G.add(vidro);

  /* ---- líquido: camadas misturadas por ruído, balanço, gelo e bolhas no próprio shader ---- */
  const uL = {uR:{value:est.r}, uH:{value:est.H}, uN:{value:0}, uT:{value:0}, uI:{value:new T.Vector2()}, C:{value:est.cores}, L:{value:est.ate}, uGelo:{value:0}, uBolha:{value:0}, uCrema:{value:0}, uPo:{value:cor('#7f9a35')}, uPoQ:{value:0}, uOnda:{value:.012}};
  { const p = [], ix = [], A = 72, V = 44, K = 14, lin = []; for (let i = 0; i <= V; i++) lin.push([i / V, 1]); for (let i = 1; i <= K; i++) lin.push([1, 1 - i / K]);
    // a quina de cima é duplicada para a superfície ter brilho próprio
    const L2 = [...lin.slice(0, V + 1).map(x => [...x, 0]), [1, 1, 1], ...lin.slice(V + 1).map(x => [...x, 1])];
    L2.forEach(([v, k, c]) => { for (let j = 0; j <= A; j++) p.push(j / A * 6.283185, v, k + c * 2); });
    for (let i = 0; i < L2.length - 1; i++) if (i !== V) for (let j = 0; j < A; j++){ const a = i * (A + 1) + j, b = a + A + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(ix);
    const liq = new T.Mesh(g, new T.ShaderMaterial({uniforms:uL, side:T.DoubleSide,
      vertexShader:`uniform float uR[5],uH,uN,uT,uOnda; uniform vec2 uI; varying vec3 vP,vN,vW; varying float vV,vK,vC;
      float raio(float t){ t=clamp(t,0.,1.)*4.; int i=int(min(floor(t),3.)); float f=t-float(i); float a=uR[i>0?i-1:0],b=uR[i],c=uR[i+1],d=uR[i<3?i+2:4];
        return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f); }
      void main(){ float a=position.x,v=position.y,k=position.z; float cap=k>1.5?1.:0.; k-=cap*2.; float n=uN*uH, y=v*n; float r=(raio(y/uH)-.012)*k; if(v<.07) r*=sqrt(.3+.7*v/.07);
        vec3 p=vec3(cos(a)*r,y,sin(a)*r); float o=sin(p.x*5.+uT*3.1)*cos(p.z*4.+uT*2.3)*uOnda; float g=v*v*v; p.y+=(p.x*uI.x+p.z*uI.y+o*k)*g+cap*(1.-k)*(-.012);
        vP=p; vV=v; vK=k; vC=cap; float e=.03, dr=(raio((y+e)/uH)-raio((y-e)/uH))/(2.*e); vN=cap>.5?normalize(vec3(-uI.x-cos(p.x*5.+uT*3.1)*uOnda*5.,1.,-uI.y+sin(p.z*4.+uT*2.3)*uOnda*4.)):normalize(vec3(cos(a),-dr,sin(a)));
        vN=normalize(mat3(modelMatrix)*vN); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader:`uniform vec3 C[6],uPo; uniform float L[6],uH,uN,uT,uGelo,uBolha,uCrema,uPoQ; varying vec3 vP,vN,vW; varying float vV,vK,vC; ${RUIDO}
      float cubo(vec2 p,vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.)-.05; }
      void main(){ if(uN<.004) discard; float an=atan(vP.z,vP.x); vec3 q=vec3(vP.x*1.6,vP.y*1.9-uT*.035,vP.z*1.6); float n=fb(q)+.35*fb(vec3(vP.x*3.,vP.y*1.2+uT*.05,vP.z*3.)); float h=vV+(n-.67)*.13*(1.-vC);
        vec3 c=C[0]; for(int i=0;i<5;i++){ float b=L[i], m=.028; c=mix(c,C[i+1],smoothstep(b-m,b+m,h)); if(b<.985){ float fio=exp(-pow((h-b+.03)/.05,2.))*fb(vec3(vP.x*7.,vP.y*3.,vP.z*7.)); c=mix(c,C[i+1],fio*.55); } }
        if(vC>.5) c=C[5];
        vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.) N=-N; float nv=max(dot(N,V),0.), dl=dot(N,normalize(vec3(-.45,.7,.55)))*.5+.5;
        vec3 o=c*(.52+.62*dl)+c*pow(nv,2.5)*.22; o*=mix(.60,1.,smoothstep(0.,.55,nv));
        if(vC<.5){
          if(uGelo>.01){ float s=vV*uN*uH; for(int i=0;i<7;i++){ float f=float(i); vec2 p=vec2(mod(an-uT*.02+f*1.93+3.14,6.283)-3.14, s-uN*uH*(.30+.115*f)); p.x*=.78; float a=f*1.7+.12*sin(uT*.6+f); p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; float d=cubo(p,vec2(.15,.13)); float in1=smoothstep(.02,-.02,d), bo=exp(-abs(d)*38.); float br=smoothstep(.0,.3,p.x+p.y+.12); o=mix(o,o*1.18+vec3(.10,.11,.11),in1*uGelo*(.45+.4*br)); o+=vec3(.55,.56,.54)*bo*uGelo*.42*(.4+br); } }
          if(uBolha>.01){ for(int k=0;k<2;k++){ float e=k==0?11.:19.; vec2 g=vec2(an*e*.55,(vP.y-uT*(k==0?.33:.22))*e); vec2 id=floor(g); float r=ale(vec3(id,float(k))); if(r>.62){ vec2 f=fract(g)-.5-vec2(sin(uT*2.+r*20.),0.)*.12; float d=length(f), R=.10+.16*fract(r*7.); o+=vec3(.9,.86,.72)*uBolha*(smoothstep(.05,.0,abs(d-R))*.5+smoothstep(.10,.0,length(f+R*.4))*.6); } } }
        } else {
          float rr=length(vP.xz), t=an+rr*3.2-uT*.10; float s1=fb(vec3(cos(t)*rr*4.2,sin(t)*rr*4.2,uT*.04)), s2=fb(vec3(vP.xz*13.,2.));
          vec3 cl=C[5]*1.12+vec3(.035,.016,.004); o=mix(o,cl*(.65+.5*dl),uCrema*smoothstep(.40,.66,s1)*.8); o=mix(o,C[5]*vec3(.30,.22,.16),uCrema*smoothstep(.56,.34,s1)*.8); o*=.92+.16*s2; o=mix(o,o*.62,smoothstep(.90,1.,vK));
          if(uPoQ>.01){ float g=ale(floor(vec3(vP.xz*46.,1.)))*(.55+.9*fb(vec3(vP.xz*3.4,5.))); o=mix(o,uPo*(.7+.6*dl),step(.60,g)*uPoQ*smoothstep(1.,.72,vK)); }
          vec3 H=normalize(V+normalize(vec3(-.4,.8,.5))); o+=pow(max(dot(N,H),0.),60.)*.35;
        }
        gl_FragColor=vec4(o,1.); ${SAIDA} }`}));
    liq.frustumCulled = false; liq.renderOrder = 1; eixo.add(liq); }

  /* ---- coberturas e enfeites ---- */
  const extra = {}, poe = (k, o) => { o.visible = false; o.scale.setScalar(.001); extra[k] = {o, v:0, a:0}; eixo.add(o); };
  { const g = new T.SphereGeometry(1, 96, 64), p = g.attributes.position, v = new T.Vector3();                      // chantilly em espiral
    for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); const t = (v.y + 1) / 2, a = Math.atan2(v.z, v.x), f = Math.pow(1 - t, .62) * 1.02 + .02, d = 1 + .11 * Math.sin(a * 7 + t * 15) * (1 - t * .5) + .10 * Math.sin(t * 24 - a); const r = f * d * (t < .04 ? .9 : 1); p.setXYZ(i, Math.cos(a) * r, t * 1.18 + .03 * Math.sin(a * 3), Math.sin(a) * r); }
    g.computeVertexNormals(); poe('creme', new T.Mesh(g, new T.MeshStandardMaterial({color:'#fff6e8', roughness:.62, envMapIntensity:.75}))); }
  { const grupo = new T.Group(), pf = [[0,0],[.18,0],[.235,.02],[.255,.07],[.255,.26],[.235,.31],[.18,.33],[0,.33]].map(x => new T.Vector2(...x));   // marshmallow tostado
    const base = new T.LatheGeometry(pf, 26), mat = new T.MeshStandardMaterial({vertexColors:true, roughness:.7, envMapIntensity:.8});
    [[-.33,.0,.18,.2,.3],[.30,.02,.25,-.3,1.2],[.02,.0,-.36,.25,2],[-.05,.02,.02,.06,.4],[-.42,.10,-.24,.9,.9],[.44,.08,-.16,-.9,2.4],[.06,.27,.12,.35,3.2],[-.18,.25,-.12,-.4,1.7],[.24,.24,-.10,.5,.2]].forEach(([x, y, z, rx, ry], n) => {
      const g = base.clone(), p = g.attributes.position, c = new Float32Array(p.count * 3), b = cor('#fff3df'), t = cor('#a9561d'), e = cor('#5a2609'), k = new T.Color();
      for (let i = 0; i < p.count; i++){ const s = Math.sin(p.getX(i) * 17 + n * 3) * Math.cos(p.getZ(i) * 15 + n) * .5 + .5, f = lim((p.getY(i) - .10) / .2 + s * .5 - .28, 0, 1); k.copy(b).lerp(t, f); k.lerp(e, lim(f * 1.7 - 1.15, 0, .8)); c.set([k.r, k.g, k.b], i * 3); }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); const m = new T.Mesh(g, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rx * .5); grupo.add(m); });
    poe('marsh', grupo); }
  { const g = new T.IcosahedronGeometry(.62, 24), p = g.attributes.position, v = new T.Vector3();                    // bola de gelato
    for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 13 + v.y * 5) * Math.sin(v.y * 17 + v.z * 6) * Math.sin(v.z * 12), s = 1 + .035 * n + .02 * Math.sin(v.y * 40 + v.x * 6); v.multiplyScalar(s); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); poe('bola', new T.Mesh(g, new T.MeshStandardMaterial({color:'#f7e8c8', roughness:.6, envMapIntensity:.8}))); }
  const rodelas = {};
  function texRodela(h){ if (rodelas[h]) return rodelas[h]; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), k = cor(h), hx = m => '#' + k.clone().multiplyScalar(m).getHexString(); g.translate(128, 128);
    const d = (r, f) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = f; g.fill(); }; d(128, h); d(118, '#fff4d6'); for (let i = 0; i < 10; i++){ g.save(); g.rotate(i * .6283); g.beginPath(); g.moveTo(0, -8); g.lineTo(28, -90); g.quadraticCurveTo(26, -108, 0, -110); g.quadraticCurveTo(-26, -108, -28, -90); g.closePath(); g.fillStyle = h; g.fill(); g.globalAlpha = .35; g.fillStyle = '#fff'; for (let j = 0; j < 5; j++){ g.beginPath(); g.ellipse(-14 + j * 7, -78 - (j % 2) * 12, 1.6, 12, (j - 2) * .12, 0, 7); g.fill(); } g.restore(); }
    d(7, '#fff4d6'); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return rodelas[h] = t; }
  { const m = new T.MeshStandardMaterial({roughness:.34, envMapIntensity:.9}), casca = new T.MeshStandardMaterial({roughness:.45, color:'#f58a12'}); const o = new T.Mesh(new T.CylinderGeometry(.46, .46, .075, 48), [casca, m, m]); o.geometry.rotateX(Math.PI / 2); poe('fruta', o); extra.fruta.m = m; extra.fruta.casca = casca; }
  { const grupo = new T.Group(), g = new T.BoxGeometry(.36, .36, .36, 3, 3, 3), p = g.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); const l = v.length(); v.multiplyScalar(lim(.262 / l, .9, 1)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals();
    const m = new T.MeshPhysicalMaterial({color:'#eef6f4', roughness:.06, transparent:true, opacity:.55, envMapIntensity:1.7, clearcoat:1}); [[-.2,.02,.14,.5,.3],[.22,.05,.05,1.1,.9],[-.02,-.01,-.26,.2,2]].forEach(([x, y, z, a, b]) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(a, b, a * .6); grupo.add(o); }); poe('gelo', grupo); }

  /* jato que enche o copo */
  const jato = new T.Mesh(new T.CylinderGeometry(.05, .034, 1, 14, 24, true), new T.ShaderMaterial({uniforms:{c:{value:cor('#6b3216')}, t:uL.uT, corte:{value:3}}, vertexShader:`uniform float t,corte; varying vec3 n; void main(){ vec3 p=position; vec4 e=projectionMatrix*modelViewMatrix*vec4(p,1.); float fino=1.-smoothstep(corte-.16,corte,e.y/e.w); p.x*=fino; p.z*=fino; float o=1.+.22*sin(p.y*34.+t*26.); p.x*=o; p.z*=o; p.x+=.018*sin(p.y*9.+t*13.); n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`, fragmentShader:`uniform vec3 c; varying vec3 n; void main(){ gl_FragColor=vec4(c*(.75+.7*max(n.x*-.5+n.z*.7,0.))+pow(clamp(n.x*-.6+n.z*.75,0.,1.),14.)*.3,1.); ${SAIDA} }`}));
  jato.visible = false; G.add(jato);

  /* vapor */
  const uV = {t:uL.uT, a:{value:0}}, vapor = new T.Mesh(new T.PlaneGeometry(1.7, 2.6), new T.ShaderMaterial({uniforms:uV, transparent:true, depthWrite:false, vertexShader:`varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader:`varying vec2 v; uniform float t,a; ${RUIDO} void main(){ vec2 p=v; float w=.5+.17*sin(p.y*5.-t*.9)*p.y; float n=fb(vec3((p.x-w)*4.6,p.y*2.6-t*.42,t*.09)); float m=exp(-pow((p.x-w)/(.10+.17*p.y),2.))*smoothstep(0.,.2,p.y)*smoothstep(1.,.42,p.y); gl_FragColor=vec4(vec3(1.,.97,.92),m*smoothstep(.36,.80,n)*a*.62); ${SAIDA} }`}));
  vapor.renderOrder = 6; G.add(vapor);

  /* grãos de café flutuando */
  const NG = 18, gb = new T.SphereGeometry(1, 30, 22); { const p = gb.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i); let y = v.y * .62; if (v.y > 0){ y = v.y * .40; const s = v.x * .9; const f = Math.exp(-Math.pow((v.z - .10 * Math.sin(s * 2.6)) / .11, 2)); y -= f * .20 * (1 - v.x * v.x * .75); } p.setXYZ(i, v.x, y, v.z * .72); } gb.computeVertexNormals(); }
  const graos = new T.InstancedMesh(gb, new T.MeshStandardMaterial({color:'#5b2d16', roughness:.42, envMapIntensity:.8}), NG), gi = Array.from({length:NG}, (_, i) => { const a = i * 2.399, R = 2.0 + (i * 7 % 5) * .42; return {x:Math.cos(a) * R, y:-1.6 + (i * 13 % NG) / NG * 6.2, z:Math.sin(a) * 2.2 - (i % 3 ? 1.6 : -1.0), s:.10 + (i * 5 % 4) * .025, r:i, w:.12 + (i % 5) * .05}; });
  graos.frustumCulled = false; cena.add(graos); const M = new T.Matrix4(), Q = new T.Quaternion(), EU = new T.Euler(), VP = new T.Vector3(), VS = new T.Vector3();

  /* ================= estado e animação ================= */
  const alvo = {H:2.6, r:FORMAS.alto.r, nivel:0, cores:est.cores.map(c => c.clone()), ate:[1,1,1,1,1,1], gelo:0, bolha:0, crema:0, po:0, quente:0, extras:{}};
  const lay = {x:0, y:0, s:1, tx:0, ty:0, ts:1, giro:0, tgiro:0, mer:0, forca:1, tforca:1, fio:3}, bal = {x:0, z:0, vx:0, vz:0, ix:0, iz:0}; let receita = null, mist = 1, W = 1, H = 1, jatoA = 0;
  function forma(){ torneia(); uL.uH.value = est.H; }
  function set(rec, {ja = false, cheio = true} = {}){
    receita = rec; const f = FORMAS[rec.forma] || FORMAS.alto; alvo.H = f.H; alvo.r = f.r; alvo.nivel = cheio ? rec.nivel : 0;
    let ac = 0; const n = rec.camadas.length; for (let i = 0; i < 6; i++){ const k = rec.camadas[Math.min(i, n - 1)]; alvo.cores[i].set(k[1]); if (i < n) ac += k[2]; alvo.ate[i] = i < n - 1 ? ac : 1; }
    alvo.gelo = rec.gelo ? 1 : 0; alvo.bolha = rec.bolha ? 1 : 0; alvo.quente = rec.quente ? 1 : 0; alvo.po = rec.po ? 1 : 0; if (rec.po) uL.uPo.value.set(rec.po);
    alvo.crema = /crema|espresso|café/i.test(rec.camadas[n - 1][0]) && !rec.creme ? 1 : .12;
    if (rec.fruta){ extra.fruta.m.map = texRodela(rec.fruta); extra.fruta.m.needsUpdate = true; extra.fruta.casca.color.set(rec.fruta); } if (rec.bola) extra.bola.o.material.color.set(rec.bola);
    for (const k in extra) extra[k].a = cheio && rec[k] ? 1 : 0;
    if (ja){ est.H = alvo.H; est.r.splice(0, 5, ...alvo.r); est.nivel = alvo.nivel; est.cores.forEach((c, i) => c.copy(alvo.cores[i])); est.ate.splice(0, 6, ...alvo.ate); for (const k in extra) extra[k].v = extra[k].a; uL.uGelo.value = alvo.gelo; uL.uBolha.value = alvo.bolha; uL.uCrema.value = alvo.crema; uL.uPoQ.value = alvo.po; uV.a.value = alvo.quente; forma(); }
    else if (cheio){ bal.vx += .9; bal.vz -= .5; }
  }
  function encher(){ if (!receita) return; for (const k in extra) extra[k].a = receita[k] ? 1 : 0; alvo.nivel = receita.nivel; jatoA = 1; }
  /* nome gigante: textura do tamanho da tela, para o vidro refratar de verdade */
  function nome(linhas, {topo = .2, larg = .9, alt = .2, cx = .5, cor: ct = '#f8efe1', forca = 1, fonte = 'italic 600 100px Gelasio, Georgia, serif', ja = false} = {}){
    const e = Math.min(1.6, dpr), c = document.createElement('canvas'); c.width = Math.max(2, Math.round(W * e)); c.height = Math.max(2, Math.round(H * e)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = fonte;
    if ('letterSpacing' in g) g.letterSpacing = '-3px';
    const wm = Math.max(1, ...linhas.map(l => g.measureText(l).width)), tam = Math.min(100 * larg * c.width / wm, alt * c.height / linhas.length / .92); g.font = fonte.replace('100px', tam + 'px'); if ('letterSpacing' in g) g.letterSpacing = -.03 * tam + 'px';
    linhas.forEach((l, i) => g.fillText(l, c.width * cx, c.height * topo + tam * .92 * (i + .5)));
    const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; const velho = uF.tA.value; if (velho !== vazio && velho !== uF.tB.value) velho.dispose(); uF.tA.value = uF.tB.value; uF.tB.value = t; mist = ja ? 1 : 0; uF.tinta.value.set(ct); lay.tforca = forca; if (ja) lay.forca = forca; }
  function tamanho(w, h){ if (w < 2 || h < 2) return; W = w; H = h; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); uF.asp.value = w / h; }
  /* x,y = centro da base do copo em fração da tela (y a partir de cima); alt = altura do copo em fração da tela */
  function lugar(x, y, alt, ja){ const D = 9.2, vh = 2 * D * Math.tan(cam.fov * Math.PI / 360), vw = vh * cam.aspect; lay.ts = alt * vh / 2.45; lay.tx = (x - .5) * vw; lay.ty = (.5 - y) * vh; if (ja){ lay.s = lay.ts; lay.x = lay.tx; lay.y = lay.ty; } }
  const ea = (a, b, k) => a + (b - a) * k; let tempo = 0, medias = [], frente = null; const PR = new T.Vector3();
  function passo(dt){
    dt = Math.min(dt, .05); tempo += dt; uL.uT.value = tempo; const k = 1 - Math.exp(-dt * 5.2), kd = 1 - Math.exp(-dt * 3.4);
    let muda = Math.abs(est.H - alvo.H); est.H = ea(est.H, alvo.H, k); for (let i = 0; i < 5; i++){ muda += Math.abs(est.r[i] - alvo.r[i]); est.r[i] = ea(est.r[i], alvo.r[i], k); } if (muda > .0008) forma();
    est.nivel = jatoA > 0 ? Math.min(alvo.nivel, est.nivel + dt * .62) : ea(est.nivel, alvo.nivel, k); uL.uN.value = est.nivel;
    for (let i = 0; i < 6; i++){ est.cores[i].lerp(alvo.cores[i], kd); est.ate[i] = ea(est.ate[i], alvo.ate[i], kd); }
    uL.uGelo.value = ea(uL.uGelo.value, alvo.gelo, kd); uL.uBolha.value = ea(uL.uBolha.value, alvo.bolha, kd); uL.uCrema.value = ea(uL.uCrema.value, alvo.crema, kd); uL.uPoQ.value = ea(uL.uPoQ.value, alvo.po, kd); uV.a.value = ea(uV.a.value, est.nivel > .2 ? alvo.quente : 0, kd);
    /* o líquido balança como mola amortecida */
    const ax = -42 * (bal.x - bal.ix) - 3.1 * bal.vx, az = -42 * (bal.z - bal.iz) - 3.1 * bal.vz; bal.vx += ax * dt; bal.vz += az * dt; bal.x = lim(bal.x + bal.vx * dt, -.34, .34); bal.z = lim(bal.z + bal.vz * dt, -.34, .34); uL.uI.value.set(bal.x, bal.z); uL.uOnda.value = .007 + Math.min(.03, Math.hypot(bal.vx, bal.vz) * .02) + (jatoA > 0 ? .03 : 0);
    lay.x = ea(lay.x, lay.tx, k); lay.y = ea(lay.y, lay.ty, k); lay.s = ea(lay.s, lay.ts, k); lay.giro = ea(lay.giro, lay.tgiro, k); lay.forca = ea(lay.forca, lay.tforca, kd); uF.forca.value = lay.forca; mist = Math.min(1, mist + dt * 1.7); uF.mx.value = mist;
    G.position.set(lay.x, lay.y + .17 * lay.s, 0); G.scale.setScalar(lay.s); eixo.rotation.y = lay.giro + tempo * .10;
    const ny = est.nivel * est.H, rn = raio(est.r, est.nivel);
    for (const n in extra){ const e = extra[n]; const pronto = est.nivel > .3 * alvo.nivel + .02 && jatoA <= 0; e.v = ea(e.v, pronto ? e.a : 0, 1 - Math.exp(-dt * 6)); e.o.visible = e.v > .01; if (!e.o.visible) continue; const s = e.v * (1 + .35 * Math.sin(Math.min(1, e.v) * Math.PI) * (e.a ? 1 : 0));
      if (n === 'creme'){ e.o.scale.setScalar(rn * .97 * s); e.o.position.y = ny - .06; } else if (n === 'marsh'){ e.o.scale.setScalar(rn / .74 * s); e.o.position.y = ny - .08; } else if (n === 'bola'){ e.o.scale.setScalar(s); e.o.position.set(.02, Math.max(ny + .18, .62), 0); } else if (n === 'gelo'){ e.o.scale.setScalar(rn / .66 * s); e.o.position.y = ny - .02 + .02 * Math.sin(tempo * 1.6); e.o.rotation.y = tempo * .1; }
      else if (n === 'fruta'){ e.o.scale.setScalar(s); const a = -lay.giro - tempo * .10 + .55; e.o.position.set(Math.cos(a) * (est.r[4] + .03), est.H + .10, -Math.sin(a) * (est.r[4] + .03) + .0); e.o.rotation.set(0, a + .35, .0); } }
    if (jatoA > 0){ jato.visible = true; jato.material.uniforms.corte.value = lay.fio; const topo = 5.2, y0 = ny; jato.scale.set(1.25, topo - y0, 1.25); jato.position.set(.04, (topo + y0) / 2, 0); let i = 0; const h = est.nivel / alvo.nivel; while (i < 5 && est.ate[i] < h) i++; jato.material.uniforms.c.value.lerp(alvo.cores[i], .2); if (est.nivel >= alvo.nivel - .002){ jatoA = 0; bal.vx += .6; } } else if (jato.visible){ jato.scale.y *= .72; jato.position.y = ny + jato.scale.y / 2 * .2; if (jato.scale.y < .1) jato.visible = false; }
    vapor.visible = uV.a.value > .02; vapor.position.set(0, ny + 1.25, .1); vapor.quaternion.copy(cam.quaternion);
    for (let i = 0; i < NG; i++){ const g = gi[i], y = ((g.y + tempo * .05 * (1 + g.w) + lay.voo + 40) % 6.8) - 3.4; VP.set(g.x * Math.min(1.25, cam.aspect * .75 + .25), y, g.z); EU.set(g.r + tempo * g.w * 2, g.r * 2 + tempo * g.w, g.r); Q.setFromEuler(EU); let vis = 1; if (lay.livre){ PR.copy(VP).project(cam); vis = lay.livre(PR.x * .5 + .5, .5 - PR.y * .5); } VS.setScalar(g.s * lay.graos * vis); M.compose(VP, Q, VS); graos.setMatrixAt(i, M); } graos.instanceMatrix.needsUpdate = true;
    /* câmera: de frente, e no mergulho sobe e cai dentro da xícara */
    const m = lay.mer, s = m * m * (3 - 2 * m), alv = [lay.x, lay.y + (.17 + ny) * lay.s, 0], cy = .55, alvoR = 9.2; const a = .075 + s * 1.49, dist = alvoR * Math.pow(1 - m, 1.4) + .16 * lay.s * m + .02; const px = ea(0, alv[0], Math.min(1, s * 1.6)), py = ea(0, alv[1], Math.min(1, s * 1.6)); cam.position.set(px, py + Math.sin(a) * dist, Math.cos(a) * dist); cam.up.set(0, 1, 0); cam.lookAt(px, py, 0);
    cam.updateMatrixWorld(); PR.set(lay.x, lay.y, 0).project(cam); uF.base.value.set(PR.x * .5 + .5, PR.y * .5 + .5 - .006, .16 * lay.s * (H > W ? 1 : .8) * (1 - s)); uF.foco.value.set(PR.x * .5 + .5, PR.y * .5 + .5 + .17); vidro.visible = m < .93;
  }
  lay.voo = 0; lay.graos = 1;
  function desenha(){ R.render(cena, cam); }
  /* onde cada camada aparece na tela, para as etiquetas */
  function etiquetas(){ if (!receita) return []; let ini = 0; return receita.camadas.map(c => { const y = (ini + c[2] / 2) * est.nivel * est.H; ini += c[2]; const r = raio(est.r, y / est.H) + .06; PR.set(lay.x + r * lay.s, lay.y + (.17 + y) * lay.s, 0).project(cam); return {nome:c[0], x:(PR.x * .5 + .5) * W, y:(.5 - PR.y * .5) * H}; }).filter(x => x.nome); }
  forma();
  return {R, set, encher, nome, tamanho, lugar, passo, desenha, etiquetas, lay, bal, fundo:c => uF.c1.value.set(c), corFundo:uF.c1.value, empurra:(x, z) => { bal.vx += x; bal.vz += z; }, get dpr(){ return dpr; }, qualidade(v){ dpr = v; R.transmissionResolutionScale = v < 1.2 ? .5 : .7; tamanho(W, H); }, alvo, est};
}
