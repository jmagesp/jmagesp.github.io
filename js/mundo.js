/* El mundo en 3D de la web. WebGL2 a mano, sin librerías.
   Una sola escena: los paisajes de los mundos de Eaglebolt, con sus aviones y sus jefes,
   la ventanilla de Modo Avión y los aparatos de ChatMule. web.js dice qué toca; aquí se dibuja. */

const RAIZ = new URL('..', import.meta.url).href;
const { sin, cos, min, max, abs, PI, exp, sqrt, atan2, random, floor, hypot, sign } = Math;
const caja = (x, a, b) => min(b, max(a, x));
const mezcla = (a, b, k) => a + (b - a) * k;
const suave = (a, b, x) => { x = caja((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hacia = (v, meta, dt, ritmo) => meta + (v - meta) * exp(-dt * ritmo);
const lin = (h) => [16, 8, 0].map((d) => ((h >> d & 255) / 255) ** 2.2);

/* ---------- Los mundos: cada uno es un paisaje del propio juego (img/mundos) con sus colores de luz ---------- */
// arriba, horizonte, nube, luz del sol, bruma, luz de arriba, luz de abajo, nubes que pasan, encuadre (0 izquierda, 1 derecha), lo que flota en el aire
export const CIELOS = {
  portada: [0xd4837d, 0xf3a581, 0xf6d9cd, 0xffce8c, 0xc5875b, 0xecc7c5, 0x9c6c3a, 0.5, 0.8, 'petalos'],
  volcan: [0xaf4628, 0xf39d41, 0xf4ceb0, 0xffaa5a, 0xac692c, 0xe4b2a4, 0x6e3c1a, 0, 0.62, 'ascuas'],
  zepelin: [0xcf8073, 0xefa176, 0xf4d7c8, 0xffce8c, 0xd28857, 0xe9c6c0, 0xb8723d, 0.12, 1, 'polvo'],
  fortaleza: [0xb7a2b8, 0xc4aba7, 0xe9dfde, 0xffce8c, 0xaf9f99, 0xdfd5df, 0x9d948d, 0.5, 0.7, 'nieve'],
  canonero: [0x9fc6b7, 0x5d7544, 0xd3ddd0, 0xfff0c8, 0x5a763a, 0xd4e5df, 0x587832, 0.35, 0.6, 'semillas'],
  nodriza: [0xa94529, 0xe38637, 0xf0caaf, 0xffaa5a, 0x9d5925, 0xe2b3a6, 0x603115, 0, 0.55, 'ascuas'],
  ala: [0x6e3a74, 0x614057, 0xc4b5c1, 0xffb4be, 0x50374c, 0xc5adc8, 0x412f42, 0.25, 0.75, ''],
  colmena: [0xd57d6d, 0x743218, 0xd7bbaf, 0xffce8c, 0x6a2a12, 0xecc4bd, 0x61230c, 0.12, 1, 'polvo'],
  galeon: [0xb97c85, 0xda9679, 0xedd5cc, 0xffce8c, 0xbe8b6e, 0xdfc4c8, 0xa68165, 0.4, 0.9, ''],
  hidro: [0xbe7a86, 0xb47a59, 0xe7cfc5, 0xffce8c, 0xb0805f, 0xe2c3c9, 0xad8564, 0.75, 0.75, ''],
  satelite: [0x251816, 0x4a2d3a, 0xb1a8ac, 0xfffaf5, 0x744b54, 0xc3bcbb, 0x98666a, 0, 0.9, 'estrellas'],
  dragon: [0xd4837d, 0xf2a682, 0xf6dacd, 0xffce8c, 0xc6885d, 0xebc7c5, 0x9f6f3d, 0.35, 0.8, 'petalos'],
  crucero: [0xde4a61, 0xd26d5c, 0xe6c0bf, 0xffb4be, 0x95524b, 0xf0aeb8, 0x603a3b, 0.2, 0.6, ''],
  titan: [0xcd796d, 0xf1a06b, 0xf4d7c5, 0xffce8c, 0xc37d4b, 0xe8c3bd, 0x9a5e2e, 0.15, 1, 'polvo'],
  acorazado: [0xaf98b2, 0x9f887f, 0xe3d9d8, 0xffce8c, 0x7c6d5d, 0xdbd1dc, 0x5e5540, 0.6, 1, 'nieve'],
  libelula: [0xc37d5b, 0xeaa569, 0xf0d8c2, 0xffce8c, 0xae7c47, 0xe4c4b5, 0x7a5829, 0.5, 1, 'luciernagas'],
  cosechadora: [0xcb7d76, 0xf1a276, 0xf4d7c8, 0xffce8c, 0xd08e55, 0xe8c5c1, 0xb37d38, 0.3, 0.9, 'semillas'],
  mantarraya: [0xb57e82, 0xde9b78, 0xecd6ca, 0xffce8c, 0xc99670, 0xdec5c7, 0xb7916a, 0.4, 0.8, ''],
  tuneladora: [0xabb0a4, 0xcfc2a2, 0xe9e6dc, 0xfff0c8, 0xb0986f, 0xd9dcd6, 0x957442, 0.3, 1, 'hojas'],
};
const luzDe = (c) => [...c.slice(0, 7).flatMap(lin), c[7]], cieloDe = (n) => luzDe(CIELOS[n]);

/* ---------- Matrices (por columnas) ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const traslada = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const gira = (eje, a) => { const c = cos(a), s = sin(a); return new Float32Array(eje === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : eje === 'y' ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
const escalada = (m, e) => { const o = new Float32Array(m); for (let i = 0; i < 12; i++) o[i] *= e; return o; };
const postura = (p, r, e) => escalada(mul(mul(mul(traslada(...p), gira('y', r[1])), gira('x', r[0])), gira('z', r[2])), e);
// La pieza mira hacia +x: la base pone ese lado en la dirección d
const encara = (p, d, e) => {
  const l = hypot(...d) || 1, x = [d[0] / l, d[1] / l, d[2] / l]; let z;
  const up = abs(x[1]) > .96 ? [sign(x[1]), 0, 0] : [0, 1, 0];
  z = [x[1] * up[2] - x[2] * up[1], x[2] * up[0] - x[0] * up[2], x[0] * up[1] - x[1] * up[0]]; const n = hypot(...z); z = z.map((v) => v / n);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([x[0] * e, x[1] * e, x[2] * e, 0, y[0] * e, y[1] * e, y[2] * e, 0, z[0] * e, z[1] * e, z[2] * e, 0, ...p, 1]);
};
const punto = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];

/* ---------- Programas ---------- */
const CAB = `#version 300 es
precision highp float; precision highp sampler3D;
`;
const LUZ = `
uniform vec3 uZen,uHor,uNub,uSolC,uBru,uArr,uAba,uSol; uniform float uCob;
vec3 sal(vec3 c){ c=mix(c,.72+.28*tanh((c-.72)/.28),step(.72,c)); return pow(max(c,0.),vec3(1./2.2)); }
`;
const PV = CAB + `in vec2 a; out vec2 v; void main(){ v=a; gl_Position=vec4(a,0.,1.); }`;

const P_RUIDO = CAB + `in vec2 v; out vec4 o; uniform float uZ;
float h(ivec3 p,int n){ p=(p%n+n)%n; uvec3 q=uvec3(p)*uvec3(1597334673u,3812015801u,2798796415u); uint x=(q.x^q.y^q.z)*1597334673u; x^=x>>15; x*=2246822519u; x^=x>>13; return float(x>>8)/16777215.; }
float r(vec3 p,int n){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h(i,n),h(i+ivec3(1,0,0),n),f.x),mix(h(i+ivec3(0,1,0),n),h(i+ivec3(1,1,0),n),f.x),f.y),mix(mix(h(i+ivec3(0,0,1),n),h(i+ivec3(1,0,1),n),f.x),mix(h(i+ivec3(0,1,1),n),h(i+ivec3(1,1,1),n),f.x),f.y),f.z); }
void main(){ vec3 p=vec3(v*.5+.5,uZ); float s=0.,k=.5; int n=4; for(int i=0;i<4;i++){ s+=k*r(p*float(n),n); n*=2; k*=.5; } o=vec4(smoothstep(.2,.78,s/.9375)); }`;

// El paisaje: al mover la cámara, el suelo de delante se desplaza más que las montañas, y pasan nubes a ras de suelo
const P_FONDO = CAB + LUZ + `in vec2 v; out vec4 o; uniform sampler2D uA,uB; uniform sampler3D uR; uniform vec4 uZ; uniform vec2 uAA,uAB,uDes; uniform float uK,uT,uEsc;
vec3 lee(sampler2D s,vec2 af,vec2 p){ float av=uZ.z/uZ.w; vec2 e=(av>af.x?vec2(1.,af.x/av):vec2(av/af.x,1.))*.9; vec2 u=vec2(mix(e.x*.5+.045,.955-e.x*.5,af.y)+(p.x-.5)*e.x,mix(e.y*.5,1.-e.y*.5,.42)+(p.y-.5)*e.y);
  float cerca=max(0.,(.44-u.y)/.44); u.x+=uDes.x*(.22+1.9*cerca); u.y+=uDes.y*(.3+.7*cerca); return texture(s,vec2(u.x,1.-u.y)).rgb; }
float ru(vec2 q,float z){ return texture(uR,vec3(q*.13,z)).r*.62+texture(uR,vec3(q*.37,z+.3)).r*.26+texture(uR,vec3(q*.95,z+.6)).r*.12; }
void main(){ vec2 p=(gl_FragCoord.xy-uZ.xy)/uZ.zw; vec3 c=lee(uA,uAA,p); if(uK<1.) c=mix(lee(uB,uAB,p),c,smoothstep(0.,1.,uK));
  if(uCob>.01){ vec2 q=vec2(p.x*uZ.z/uZ.w,p.y); vec3 nu=sal(uNub*.92+uSolC*.1), so=sal(mix(uNub*.55,uBru,.45));
    float n1=ru(q*vec2(1.1,2.6)+vec2(uT*.05-uDes.x*2.,0.),.15), k1=smoothstep(.5,.85,n1+(.2-p.y)*1.5)*smoothstep(.62,.1,p.y);
    float n2=ru(q*vec2(.75,1.9)+vec2(uT*.13-uDes.x*5.,.4),.55), k2=smoothstep(.52,.86,n2+(.06-p.y)*2.1)*smoothstep(.42,.0,p.y);
    c=mix(c,mix(so,nu,smoothstep(.45,.8,n1)),k1*uCob*.75); c=mix(c,mix(so,nu,smoothstep(.4,.75,n2)),k2*min(1.,uCob*1.25)); }
  float jit=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); o=vec4(c+(jit-.5)/255.,1.); }`;

const V_MALLA = CAB + `in vec3 aP; in vec2 aL; in vec4 aN; in vec4 aC; uniform mat4 uVP,uM; uniform vec4 uLoc; out vec3 vP,vN,vC,vO; out vec2 vL; out float vA,vF;
void main(){ vec4 p=uM*vec4(aP,1.); vP=p.xyz; vN=mat3(uM)*aN.xyz; vC=pow(aC.rgb,vec3(2.2)); vA=aC.a; vL=aL; vF=aN.w; vO=aP*uLoc.w+uLoc.xyz; gl_Position=uVP*p; }`;
const P_MALLA = CAB + LUZ + `in vec3 vP,vN,vC,vO; in vec2 vL; in float vA,vF; out vec4 o; uniform vec3 uCam,uTin,uLlave; uniform float uAlfa,uBri,uPulido,uChapa,uDib,uEnt; uniform sampler2D uFo; uniform sampler3D uR;
void main(){ vec3 N=normalize(vN),V=normalize(uCam-vP); if(dot(N,V)<0.&&vA<.9) N=-N; float nv=max(dot(N,V),0.),oc=vL.y,luz=vL.x; vec3 c=vC*uTin;
  // las llamaradas del cartel del juego, sobre lo que va pintado
  if(uDib>.5&&vF>.5){ vec3 q=vO; float t=clamp((1.95-q.x)/3.5,0.,1.),si=abs(fract(q.y*3.1+abs(q.z)*1.9+.12)-.5)*2.,le=pow(1.-si,1.25)*.36+(texture(uR,q*.21).r-.5)*.2,fr=t-(.3+le),w=max(fwidth(fr),.0015); float ll=smoothstep(w,-w,fr);
    vec3 fu=mix(vec3(1.,.70,.05),vec3(.93,.055,.008),smoothstep(.06,.52,t+si*.06)); c=mix(c,fu,ll); c=mix(c,vec3(1.,.78,.16),smoothstep(.016+w,.008,abs(fr))*step(.12,t)); }
  // las chapas: juntas y algo de desgaste
  if(uChapa>.01&&luz<.1&&vA>.9){ vec3 q=vO; float jx=abs(fract(q.x*2.3)-.5),jz=abs(fract(q.z*2.6+.25)-.5),wx=fwidth(q.x*2.3),wz=fwidth(q.z*2.6); float ju=max(smoothstep(.5-.011-wx,.5-.004,jx)*min(1.,.03/max(wx,.001)),smoothstep(.5-.011-wz,.5-.004,jz)*.7*min(1.,.03/max(wz,.001)));
    c*=1.-uChapa*(ju*.42+.24*(texture(uR,q*.55).r-.35)+.1*(texture(uR,q*1.9+.3).r-.5)); c*=mix(1.-.18*uChapa,1.,smoothstep(-.3,.1,N.y+q.y)); }
  vec3 a=mix(uAba*.55,uArr*.8,N.y*.5+.5)*(.28+.72*oc)*oc; float d=max(dot(N,uLlave),0.)*smoothstep(.12,.7,oc); vec3 kl=mix(vec3(1.),uSolC,.55)*1.55;
  vec3 H=normalize(V+uLlave); float nh=max(dot(N,H),0.),r=mix(.5,.26,uPulido),r2=r*r*r*r,q=nh*nh*(r2-1.)+1.; float e=min(r2/(12.*q*q),1.7); float F=.045+.955*pow(1.-nv,5.);
  vec3 R=reflect(-V,N); vec3 ref=mix(uAba*.7,mix(uHor,uZen,clamp(R.y*1.6,0.,1.)),smoothstep(-.25,.15,R.y)); if(uEnt>.01) ref=mix(ref,pow(textureLod(uFo,vec2(.62+R.x*.36,.5-R.y*.46),6.-uPulido*1.6).rgb,vec3(2.2))*1.25,uEnt);
  vec3 s=c*(a+kl*d)+kl*d*e*(.05+F)*mix(.7,2.2,uPulido)+ref*F*oc*mix(.55,1.1,uPulido);
  s+=uSolC*pow(1.-nv,3.)*max(dot(N,uSol)+.35,0.)*.75*oc; s=mix(s,c*1.5+luz*.4,luz*.85); s=s*(1.+uBri*1.4)+vec3(1.,.8,.45)*uBri*.12;
  float al=uAlfa*min(1.,vA*1.0); o=vec4(sal(s)*al,al); }`;

const V_PANT = CAB + `in vec2 a; uniform mat4 uVP,uM; uniform vec3 uO,uX,uY; out vec2 v; out vec3 vP,vN; void main(){ v=a*.5+.5; vec4 p=uM*vec4(uO+uX*v.x+uY*(1.-v.y),1.); vP=p.xyz; vN=normalize(mat3(uM)*cross(uX,-uY)); gl_Position=uVP*p; }`;
const P_PANT = CAB + `in vec2 v; in vec3 vP,vN; out vec4 o; uniform sampler2D uF,uG; uniform float uK,uAsp,uRad; uniform vec3 uCam; uniform float uAlfa,uAG,uAF;
vec3 lee(sampler2D s,float af){ vec2 u=vec2(v.x,1.-v.y)-.5; if(af>uAsp) u.x*=uAsp/af; else u.y*=af/uAsp; return texture(s,u+.5).rgb; }
void main(){ vec2 q=abs((v-.5)*vec2(uAsp,1.))-vec2(uAsp,1.)*.5+uRad; float d=length(max(q,0.))-uRad; float a=smoothstep(.004,-.004,d); if(a<.01) discard;
 float y=smoothstep(uK*1.3-.3,uK*1.3,v.x); vec3 c=mix(lee(uG,uAG),lee(uF,uAF),1.-y); vec3 V=normalize(uCam-vP),R=reflect(-V,normalize(vN)); float g=smoothstep(.1,.9,R.y+R.x*.5)*.13+pow(1.-max(dot(V,normalize(vN)),0.),4.)*.3; c=c*.98+g; a*=uAlfa; o=vec4(c*a,a); }`;

// Chispas, disparos y estelas: cada uno es un segmento que brilla
const V_CHISPA = CAB + `in vec2 a; in vec3 iA,iB; in vec2 iG; in vec4 iC; uniform mat4 uVP; uniform vec2 uPx; out vec2 v; out vec4 vC; flat out vec2 vS;
void main(){ vec4 p=uVP*vec4(iA,1.),q=uVP*vec4(iB,1.); vec2 s=p.xy/p.w*uPx,t=q.xy/q.w*uPx; float w=iG.x*uPx.y*2.4/p.w; vec2 d=t-s; float l=length(d); d=l>.01?d/l:vec2(1.,0.); vec2 n=vec2(-d.y,d.x);
 vec2 k=mix(s-d*w,t+d*w,a.x*.5+.5)+n*w*a.y; v=vec2((a.x*.5+.5)*(l+2.*w)-w,a.y*w); vS=vec2(l,w); vC=iC; vC.a*=1.; float z=mix(p.z/p.w,q.z/q.w,a.x*.5+.5); gl_Position=vec4(k/uPx,z,1.); }`;
const P_CHISPA = CAB + `in vec2 v; in vec4 vC; flat in vec2 vS; out vec4 o; uniform float uHumo; void main(){ float x=v.x-clamp(v.x,0.,vS.x); float d=length(vec2(x,v.y))/max(vS.y,.001); if(d>1.) discard; float k=1.-d; float f=mix(k*k*k*1.2+smoothstep(.62,.9,k)*1.3,k*k*(3.-2.*k)*.8,uHumo); vec3 c=mix(vC.rgb+smoothstep(.55,.95,k)*.6,vC.rgb,uHumo); o=vec4(c*f*vC.a,min(1.,f*vC.a)*mix(.7,1.,uHumo)); }`;

// La pared: la cabina con su ventanilla (Modo Avión) o un fondo liso de estudio (ChatMule)
const P_PARED = CAB + `in vec2 v; out vec4 o; uniform vec2 uPx,uDes; uniform vec4 uH; uniform float uRad,uMar,uChat,uTela,uFoto,uEsc,uAsp,uT,uZoom; uniform sampler2D uF; uniform sampler3D uR;
float cajaR(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float hueco(vec2 p){ return cajaR(p,uH.zw,uRad); }
vec3 L(vec3 c){ return pow(c,vec3(2.2)); }
void main(){ vec2 p=gl_FragCoord.xy-uH.xy; float d=hueco(p),px=uEsc,m=max(uMar,.001); vec2 e=vec2(1.5,0.); vec2 g=normalize(vec2(hueco(p+e.xy)-hueco(p-e.xy),hueco(p+e.yx)-hueco(p-e.yx))+1e-5);
 float alto=uPx.y, luz=exp(-max(d-m,0.)/(alto*.3)), arriba=gl_FragCoord.y/alto;
 // cabina
 vec3 cab=mix(L(vec3(.80,.745,.69)),L(vec3(.965,.94,.905)),clamp(luz*.75+arriba*.35,0.,1.));
 float q=clamp(d/m,0.,1.); float per=sin(q*3.1416); float s=dot(g,normalize(vec2(-.45,.9)))*cos(q*3.1416); vec3 marco=L(vec3(.975,.955,.93))*(.72+.34*s+.1*per); cab=mix(marco,cab,smoothstep(m-px,m+px,d));
 cab*=1.-.3*smoothstep(7.*px,0.,abs(d-m)); cab*=1.-.16*exp(-max(d-m,0.)/(22.*px))*max(-g.y,0.)*2.;
 // chat: la luz cae detrás de lo que se enseña
 vec2 f=p/alto; vec3 cha0=mix(L(vec3(.55,.205,.07)),L(vec3(.80,.41,.21)),exp(-dot(f,f)*2.6)), cha=cha0;
 // bocadillos grandes que flotan despacio, en el mismo tono
 for(int i=0;i<5;i++){ float k=float(i); vec2 b=vec2(sin(k*2.4+.7)*.62+sin(uT*.07+k*1.7)*.03,cos(k*1.9)*.36+sin(uT*.09+k)*.035),q=f-b; float t=.085+.05*fract(k*.618),l=cajaR(q,vec2(t*1.45,t),t*.5); vec2 c2=q-vec2(-t*.75*sign(sin(k*5.)),-t*1.12); l=min(l,max(abs(c2.x)+c2.y*.6-t*.16,abs(c2.y)-t*.3)); cha*=1.+.085*smoothstep(.0015,-.0015,l)*(mod(k,2.)<.5?1.:-1.1); }
 // el tapete de la mesa de juego
 vec2 g2=(gl_FragCoord.xy-vec2(uPx.x*.68,alto*.6))/alto; vec2 fi=gl_FragCoord.xy/uEsc; float pel=texture(uR,vec3(fi*.031,.2)).r*.6+texture(uR,vec3(fi*vec2(.11,.043),.7)).r*.4; vec3 tel=mix(L(vec3(.035,.235,.165)),L(vec3(.105,.455,.315)),exp(-dot(g2,g2)*1.7))*(.86+.3*pel);
 vec3 fuera=mix(mix(cab,tel,uTela),cha,uChat);
 // dentro
 vec2 t=p/uH.zw*.5; float av=uH.z/uH.w; vec2 u=av>uAsp?vec2(t.x,t.y*uAsp/av):vec2(t.x*av/uAsp,t.y); u=u*uZoom+.5+uDes; vec3 foto=L(texture(uF,vec2(u.x,1.-u.y)).rgb);
 float som=smoothstep(-34.*px,0.,d); foto*=1.-som*(.42+.3*g.y); foto+=.07*smoothstep(.02,.0,abs(fract((t.x+t.y*.6)*1.1+.12)-.5)-.09)*(1.-uChat);
 vec3 dentro=mix(foto,cha,uChat); float ad=max(uFoto*(1.-uChat),uChat); float b=smoothstep(-.8,.8,d); vec3 c=mix(dentro*ad,fuera,b); float a=mix(ad,1.,b); o=vec4(pow(c/max(a,.001),vec3(1./2.2))*a,a); }`;

/* ---------- Motor ---------- */
export async function crea(lienzo, { quieto = false, lengua = 'es', movil = false } = {}) {
  const gl = lienzo.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl || typeof DecompressionStream === 'undefined') throw new Error('sin 3D');
  const compila = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    ['a', 'aP', 'aL', 'aN', 'aC', 'iA', 'iB', 'iG', 'iC'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return { p, u: {} };
  };
  const listo = (g) => {
    if (!gl.getProgramParameter(g.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g.p) + gl.getAttachedShaders(g.p).map((s) => gl.getShaderInfoLog(s)).join(''));
    for (let i = 0, n = gl.getProgramParameter(g.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(g.p, i).name; g.u[u] = gl.getUniformLocation(g.p, u); }
  };
  const G = { ruido: compila(PV, P_RUIDO), fondo: compila(PV, P_FONDO), malla: compila(V_MALLA, P_MALLA), pant: compila(V_PANT, P_PANT), chispa: compila(V_CHISPA, P_CHISPA), pared: compila(PV, P_PARED) };
  // Los programas se compilan en paralelo si el navegador sabe, para no parar la página
  const par = gl.getExtension('KHR_parallel_shader_compile');
  if (par) for (const g of Object.values(G)) while (!gl.getProgramParameter(g.p, par.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 16));
  for (const g of Object.values(G)) { listo(g); await 0; }

  const cuad = gl.createVertexArray(), bCuad = gl.createBuffer(); gl.bindVertexArray(cuad); gl.bindBuffer(gl.ARRAY_BUFFER, bCuad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const N_CH = 700, dCh = new Float32Array(N_CH * 12), vCh = gl.createVertexArray(), bCh = gl.createBuffer();
  gl.bindVertexArray(vCh); gl.bindBuffer(gl.ARRAY_BUFFER, bCuad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, bCh); gl.bufferData(gl.ARRAY_BUFFER, dCh.byteLength, gl.DYNAMIC_DRAW);
  [[5, 3, 0], [6, 3, 12], [7, 2, 24], [8, 4, 32]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, o); gl.vertexAttribDivisor(i, 1); });
  gl.bindVertexArray(null);

  // Ruido para las nubes, el tapete y las chapas: 48 x 48 x 48, hecho por la propia tarjeta gráfica
  const LR = 48, tRuido = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_3D, tRuido); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.R8, LR, LR, LR); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.useProgram(G.ruido.p); gl.bindVertexArray(cuad); gl.viewport(0, 0, LR, LR); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  for (let z = 0; z < LR; z++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tRuido, 0, z); gl.uniform1f(G.ruido.u.uZ, (z + .5) / LR); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

  /* --- Mallas y fotos: se piden una vez y se guardan --- */
  const mallas = new Map(), fotos = new Map(), vacio = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, vacio); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 22, 28, 255]));
  const malla = (n) => {
    if (!mallas.has(n)) mallas.set(n, { lista: null, espera: (async () => {
      const r = await fetch(`${RAIZ}3d/${n}.bin`); if (!r.ok) throw new Error(n);
      const b = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), l = new DataView(b).getUint32(0, true), c = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l)));
      const ini = 4 + l, va = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, ini, c.n * 16), gl.STATIC_DRAW);
      [[1, 3, gl.SHORT, 0], [2, 2, gl.UNSIGNED_BYTE, 6], [3, 4, gl.BYTE, 8], [4, 4, gl.UNSIGNED_BYTE, 12]].forEach(([i, k, t, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, t, true, 16, o); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); const idx = new Uint8Array(b.slice(ini + c.n * 16)); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
      return Object.assign(mallas.get(n), { lista: true, va, vb, t: c.b === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, ...c }); })() });
    const m = mallas.get(n); m.espera.catch(() => {}); return m;
  };
  const foto = (ruta) => {
    if (!fotos.has(ruta)) { const f = { t: vacio, asp: 1, lista: false }; fotos.set(ruta, f);
      f.espera = (async () => { const im = new Image(); im.src = RAIZ + ruta; await im.decode(); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ruta.includes('mundos') ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); Object.assign(f, { t, asp: im.naturalWidth / im.naturalHeight, lista: true }); if (quieto) pide(); })(); f.espera.catch(() => {}); }
    return fotos.get(ruta);
  };

  /* --- Tamaño, cámara y calidad --- */
  let W = 1, H = 1, esc = 1, tope = movil ? 1.75 : 2;
  const D = 10, FOV = 38 * PI / 180, tanY = Math.tan(FOV / 2); let altoM = 2 * D * tanY;
  const mide = () => {
    W = innerWidth; H = innerHeight; esc = min(devicePixelRatio || 1, tope); lienzo.width = max(1, W * esc | 0); lienzo.height = max(1, H * esc | 0);
  }; mide();
  const mundoDe = (x, y) => [(x - W / 2) / H * altoM, -(y - H / 2) / H * altoM]; // de píxeles a mundo, en el plano z = 0
  const zonaDe = (r) => { const [x, y] = mundoDe(r.x + r.w / 2, r.y + r.h / 2); return { x, y, w: r.w / H * altoM, h: r.h / H * altoM, s: min(r.w, r.h) / H * altoM / 2 }; };

  /* --- Estado --- */
  const cam = { gx: 0, gy: 0, p: [0, 0, D] }, raton = { x: 0, y: 0, visto: -9, dentro: false };
  let cie = cieloDe('portada'), cieMeta = cie, mun = 'portada', munB = null, munK = 1, Z = null, t = 0, tNube = 0, vel = 1.5, velMeta = 1.5, esc_ = 'inicio', op = {}, z0 = { x: 0, y: 0, w: 6, h: 6, s: 3 }, VP;
  const solDe = () => { const v = [.42, .13, -.9], l = hypot(...v); return v.map((x) => x / l); }, SOL = solDe(), LLAVE = (() => { const v = [-.38, .72, .62], l = hypot(...v); return v.map((x) => x / l); })();
  const P = { x: 0, y: 0, w: 0, h: 0, rad: 0, mar: 0, chat: 0, tela: 0, foto: 0, ver: 0, dx: 0, dy: 0 }, PM = { ...P }; let paredHecha = false;
  const pres = { inicio: 0, eb: 0, ma: 0, cm: 0 };
  const chispas = [], humo = [], tiros = [], aire = [];
  const mundoRuta = (n) => `img/mundos/${n}${movil ? '-m' : ''}.webp`;
  const chis = (l, a, b, g, c, al, vida, v = [0, 0, 0], frena = 0) => { if (l.length < 520) l.push({ a: [...a], b: b ? [...b] : null, g, c, al, vida, t0: vida, v, frena }); };
  const estalla = (p, c = [1, .72, .25], n = 12, f = 1) => { for (let i = 0; i < n; i++) { const a = random() * 2 * PI, k = (1 + random() * 3) * f; chis(chispas, p, null, .025 + random() * .03, c, 1, .3 + random() * .35, [cos(a) * k, sin(a) * k, (random() - .5) * k], 3); } chis(chispas, p, null, .34 * f, c, .9, .16); };

  /* --- Armas: el mismo patrón de tiro que en el juego (Juego.cpp) --- */
  const LLAMA = [1, .6, .05], bala = (y, a = 0, x = 0) => ({ k: 'bala', y, a, x, v: 15 });
  const ARMAS = {
    ala_delta: [.34, () => [bala(0)]], avioneta: [.26, () => [bala(.16), bala(-.16)]], caza_helice: [.24, () => [-.42, -.18, .18, .42].map((y) => bala(y))],
    caza: [.26, (n) => [bala(.14), bala(-.14), ...(n % 3 ? [] : [{ k: 'misil', y: .3, v: 9 }, { k: 'misil', y: -.3, v: 9 }])]],
    autogiro: [.6, () => [0, 1, 2, 3, 4, 5].map((k) => ({ k: 'bala', y: 0, a: (k - 2.5) * .1 + (random() - .5) * .06, x: 0, v: 11 + random() * 3, c: [1, .75, .3], g: .035, vida: .5 }))],
    furtivo: [.2, () => [{ k: 'bala', y: 0, v: 20, c: [.2, .8, 1], largo: 1.1 }]], bombardero: [.34, () => [-.16, 0, .16].map((a) => bala(0, a))],
    convertiplano: [1.1, () => [-.42, -.16, .16, .42].map((y) => ({ k: 'misil', y, a: y * .1, v: 5, ac: 12 }))], helicoptero: [.7, () => [.24, -.24].map((y) => ({ k: 'misil', y, v: 5, ac: 13 }))],
    ala_volante: [.62, (n) => [{ k: 'disco', y: n % 2 ? .12 : -.12, a: n % 2 ? .05 : -.05, v: 11 }]], biplano: [.1, (n) => [{ ...bala(n % 2 ? .13 : -.13, (random() - .5) * .06), v: 17 }]],
    ataque: [.06, (n) => [{ ...bala(n % 2 ? .05 : -.05, (random() - .5) * .09), v: 18 }]], bimotor: [.75, () => [{ k: 'obus', y: 0, v: 9 }]],
    espia: [.3, (n) => [bala(0), ...(n % 2 ? [] : [{ k: 'misil', y: n % 4 ? -.25 : .25, a: n % 4 ? -.6 : .6, v: 8, busca: 1 }])]], cohete: [.75, () => [{ k: 'onda', y: 0, v: 7 }]],
    platillo: [.6, () => [{ k: 'plasma', y: 0, v: 9 }, bala(0, -.2), bala(0, .2)]], prototipo: [.0, () => []], invertida: [.28, () => [bala(.13), bala(-.13)]], nave: [.42, () => [{ k: 'cadena', y: 0 }]],
  };
  // boca = punto de donde sale; r = tamaño del avión; blanco = hacia dónde van los que buscan
  const lanza = (avion, n, boca, r, ang, blanco) => {
    for (const d of ARMAS[avion][1](n)) {
      const a = ang + (d.a || 0), o = [boca[0] - sin(ang) * d.y * r, boca[1] + cos(ang) * d.y * r, boca[2]];
      if (d.k === 'cadena') { let p = o; for (let i = 1; i <= 3; i++) { const q = [o[0] + r * (.9 * i), o[1] + (random() - .5) * r * .9, o[2]]; let an = p; for (let k = 1; k <= 6; k++) { const u = k / 6, m = [mezcla(p[0], q[0], u), mezcla(p[1], q[1], u) + (k < 6 ? (random() - .5) * r * .2 : 0), p[2]]; chis(chispas, an, m, .07, [.62, .5, 1], .9, .16); chis(chispas, an, m, .02, [1, 1, 1], 1, .16); an = m; } estalla(q, [.7, .55, 1], 4, .5); p = q; } continue; }
      tiros.push({ ...d, p: o, ang: a, v: d.v * r * .42, ac: (d.ac || 0) * r * .42, r, t: 0, vida: d.vida || 1.6, blanco, z: boca[2] });
    }
    chis(chispas, boca, null, r * .13, LLAMA, 1, .07);
  };

  /* --- Escenas: dónde va cada cosa. «a» es la presencia, de 0 (fuera) a 1 (en su sitio) --- */
  const cola = []; // lo que se dibuja en este fotograma, delante o detrás de la pared
  const pon = (n, m, o = {}) => { const g = malla(n); if (g.lista) cola.push({ g, m, delante: false, tin: [1, 1, 1], alfa: 1, bri: 0, gira: 0, pul: .5, chapa: n[0] === 'a' ? .8 : n[0] === 'j' ? .35 : 0, ...o }); return g.lista; };
  const S = {
    heroe: { x: 0, y: 0, vx: 0, vy: 0, rec: 0, n: 0 }, drag: { golpe: 0, furia: 0, brillo: new Array(12).fill(0) }, jefe: { n: 'cosechadora', sig: 'cosechadora', k: 0, gy: 0, gx: 0, vy: 0, brillo: 0, rec: 0 }, avion: { n: 'biplano', sig: 'biplano', k: 0, gy: 0, vy: 0, rec: 0, nt: 0 },
    movil: { f: null, g: null, k: 1, gy: 0, vy: 0 }, viaje: { via: 0, viaM: 0, rec: 0, l: [] }, caza: { gy: 0, vy: 0, n: 0 },
  };
  const sinRuido = (a, b = 0) => sin(t * a + b);
  // El caza de los carteles: encendido, con estelas en las puntas de las alas
  const TOBERA = [-.93, -.14, 0], PUNTAS = [[-.36, -.17, .56], [-.36, -.17, -.56]];
  const caza = (M, e, f = 1, estela = 1) => {
    if (!pon('a_heroe', M, { pul: .95, dib: 1, chapa: .9 })) return;
    const [x, y, z] = TOBERA, l = (.42 + (quieto ? .08 : random() * .16)) * f, q = (d) => punto(M, [x - d, y, z]);
    chis(chispas, q(-.03), q(l), e * .055, [1, .3, .04], .55, .001); chis(chispas, q(-.04), q(l * .66), e * .04, [1, .58, .12], .8, .001); chis(chispas, q(-.04), q(l * .36), e * .024, [1, .92, .7], 1, .001);
    for (let k = 1; k < 4; k++) chis(chispas, q(l * k * .2), null, e * .034 * (1 - k * .2), [1, .86, .5], .7, .001);
    if (estela && !quieto) for (const w of PUNTAS) { const a = punto(M, w), n = 7, d = e * .26; for (let k = 0; k < n; k++) chis(humo, [a[0] - d * (k + 1), a[1] + sin(t * 9 - k) * e * .004 * k, a[2]], [a[0] - d * k, a[1] + sin(t * 9 - k + 1) * e * .004 * max(0, k - 1), a[2]], e * (.004 + k * .0008), [1, 1, 1], .34 * (1 - k / n), .001); }
  };
  const vertical = () => W < H;

  function pintaInicio(a, dt) {
    const z = z0, s = z.s, fuera = 1 - a, h = S.heroe, activo = raton.dentro && t - raton.visto < 3.2;
    // El dragón espera de cara al avión y ondula; cada pieza sigue a la de delante, un poco más tarde
    S.drag.furia = max(0, S.drag.furia - dt * .5); const r0 = s * .47, N = 11, onda = 2 * PI / (s * 1.75), x0 = z.x + z.w * (vertical() ? .12 : .12) + sinRuido(.43) * s * .07 + fuera * z.w * 1.6, y0 = z.y + z.h * .07;
    const camino = (v) => { const g = z.h * .19 * (.3 + .7 * min(1, v / (s * .9))), f = t * 1.25 - v * onda; return [x0 + v, y0 + sin(f) * g, -1.4 - v * .25 + cos(f) * s * .24]; };
    const p = []; let v = 0;
    for (let k = 0; k < N; k++) { const e = r0 * (.84 - k * .05), q = camino(v), w = camino(v - s * .05); p.push([q, [w[0] - q[0], w[1] - q[1], w[2] - q[2]]]); for (let i = 0; i < 60; i++) { v += s * .02; const n = camino(v); if (hypot(n[0] - q[0], n[1] - q[1], n[2] - q[2]) > e * .92) break; } }
    for (let k = N - 1; k >= 0; k--) { const [q, d] = p[k], b = S.drag.brillo; b[k] = max(0, b[k] - dt * 4);
      if (!k) { const l = hypot(...d), c = [q[0] + d[0] / l * r0 * .3, q[1] + d[1] / l * r0 * .3, q[2] + .2]; pon('j_dragon', encara(c, [d[0], d[1], d[2] + l * .42], r0 * 1.4), { bri: b[k], pul: .8 }); }
      else { const M = encara(q, d, r0 * (.84 - k * .05)); pon('dragon_escamas', M, { bri: b[k], pul: .8 }); pon('dragon_anillo', M, { bri: b[k], pul: 1 }); } }
    // El avión va a donde va el puntero; si nadie lo lleva, vuela solo
    const lim = [z.x - z.w * .52, z.x + z.w * .3, z.y - z.h * .42, z.y + z.h * .4]; let mx, my;
    if (activo) { [mx, my] = mundoDe(raton.x, raton.y); mx = caja(mx - s * .15, lim[0], lim[1]); my = caja(my, lim[2], lim[3]); } else { mx = z.x - z.w * (vertical() ? .2 : .19) + sinRuido(.5) * z.w * .03; my = z.y - z.h * .03 + sinRuido(.83, 1) * z.h * .08; }
    if (!h.listo) { h.listo = true; h.x = z.x - z.w * 1.4; h.y = my; } mx -= fuera * z.w * 1.5; const k = activo ? 34 : 9, fr = activo ? 9 : 5; h.vx += ((mx - h.x) * k - h.vx * fr) * dt; h.vy += ((my - h.y) * k - h.vy * fr) * dt; h.x += h.vx * dt; h.y += h.vy * dt;
    const e = s * .57, ang = caja(h.vy * .07, -.5, .5), M = postura([h.x, h.y, 1.2], [.34 + caja(-h.vy * .11, -.9, .9) + sinRuido(1.1) * .04, -.5 + sinRuido(.6) * .03, ang + .05], e);
    caza(M, e); h.rec -= dt; const auto = !activo && t % 7 > 3.4 && t % 7 < 5; if (a > .85 && (h.quiere || auto) && h.rec <= 0) { h.rec = .13; h.n++; const boca = punto(M, [.62, -.16, 0]); for (const y of [.07, -.07]) tiros.push({ k: 'bala', p: [boca[0], boca[1] + y * e, boca[2]], ang, v: 13, r: e, t: 0, vida: 1.1, z: 1.2, blancos: p.map((q) => q[0]), rad: r0 * .95, da: (i) => { S.drag.brillo[i] = .7; S.drag.golpe++; } }); chis(chispas, boca, null, e * .15, LLAMA, 1, .06); }
    h.quiere = h.fijo;
  }

  const saltaA = (o, dt) => { o.k = o.n === o.sig ? hacia(o.k, 1, dt, 5.5) : o.k - dt * 5.5; if (o.k <= .02 && o.n !== o.sig) { if (malla((o === S.jefe ? 'j_' : 'a_') + o.sig).lista) { o.n = o.sig; o.gy = 0; } o.k = 0; } };
  function pintaEb(a, dt) {
    const z = z0, tab = op.panel || 'juego', J = S.jefe, A = S.avion, f = 1 - a;
    J.brillo = max(0, J.brillo - dt * 3.5); saltaA(J, dt); saltaA(A, dt); for (const o of [J, A, S.caza]) { o.gy += o.vy * dt; o.vy *= exp(-dt * (o.cogido ? 30 : 1.6)); }
    const conJ = hacia(J.ver ?? 0, tab !== 'aviones' && tab !== 'trailer' ? 1 : 0, dt, 5), conA = hacia(A.ver ?? 0, tab === 'aviones' ? 1 : 0, dt, 5); J.ver = conJ; A.ver = conA;
    const v = vertical(), an = suave(1.25, 1.7, z.w / z.h), c = J.c = hacia(J.c ?? +(tab === 'juego'), tab === 'juego' ? 1 : 0, dt, 4), sj = z.s * mezcla(1.08 * (z.w > z.h * 1.25 ? 1.12 : 1), mezcla(v ? .62 : .66, .88, an), c), pj = [z.x + z.w * mezcla(.07, .2 + .1 * an, c) + (1 - conJ) * z.w * 1.5 + f * z.w * 1.4, z.y + z.h * mezcla(0, mezcla(.24, .3, an), c) + sinRuido(.9) * z.s * .035, mezcla(0, -2.2, c)], kj = J.k * (.86 + .14 * J.k);
    const Mj = postura(pj, [.16 + J.gx + sinRuido(.7) * .02, .55 + PI + J.gy + sinRuido(.33) * .1, sinRuido(.8, 2) * .025], sj * max(.001, kj));
    if (conJ > .02 && a > .02) pon('j_' + J.n, Mj, { gira: J.n === 'tuneladora' ? 5 : J.n === 'cosechadora' ? 5 : 26, bri: J.brillo, pul: .55 });
    // El caza: en la portada es el protagonista; con los jefes, ataca desde una esquina
    if (conJ > .3) { const K = S.caza, e = z.s * mezcla(.32, mezcla(v ? .82 : .86, 1.16, an), c), x = z.x - z.w * mezcla(.32, mezcla(v ? .1 : .13, .19, an), c) + sinRuido(.6) * z.w * .02 - f * z.w * 1.3 - (1 - conJ) * z.w, y = z.y - z.h * mezcla(.25, mezcla(.15, .22, an), c) + sinRuido(1.05) * z.h * mezcla(.08, .035, c), dy = cos(t * 1.05);
      if (!K.cogido) K.gy = hacia(K.gy, 0, dt, .7); const M = postura([x, y, mezcla(2.2, 1, c)], [mezcla(.3, .42, c) + dy * mezcla(.22, .09, c) - cam.gy * c * .8, mezcla(-.4, -.6, c) + K.gy + cam.gx * c * .5, dy * .08 + mezcla(.22, .17, c)], e); caza(M, e);
      J.rec -= dt; if (a > .9 && J.k > .9 && abs(K.gy) < .6 && t % 3.4 > 1.7 && J.rec <= 0 && !quieto) { const b = punto(M, [.62, -.16, 0]), m = punto(M, [-.8, -.14, 0]), n = punto(M, [.9, -.14, 0]), morro = atan2(n[1] - m[1], n[0] - m[0]);
        if (c > .5) { J.rec = .26; lanza('caza', K.n++, b, e * .62, morro, pj); }
        else { J.rec = .11; const ang = atan2(pj[1] - b[1], pj[0] - b[0]); tiros.push({ k: 'bala', p: b, ang: morro + caja(ang - morro, -.3, .3), v: 12, r: e * 1.2, t: 0, vida: 1.4, z: b[2], blancos: [[pj[0], pj[1]]], rad: sj * .42, da: () => { J.brillo = max(J.brillo, .16); } }); chis(chispas, b, null, e * .1, LLAMA, 1, .06); } } }
    // La cosechadora lanza alpacas
    if (J.n === 'cosechadora' && conJ > .6 && a > .9 && !quieto) { J.al = (J.al ?? 1) - dt; if (J.al <= 0 && J.k > .9) { J.al = 1.5; const b = punto(Mj, [-.1, .42, 0]); tiros.push({ k: 'alpaca', p: b, v3: [-(2.1 + random()) * z.s * .52, (2.1 + random() * .7) * z.s * .62, 3.2 + random() * 1.6], t: 0, vida: 3, r: z.s * .15, g: 3.4 * z.s * .62 }); chis(humo, b, null, z.s * .16, [.95, .85, .6], .6, .5, [0, .6, .5]); } }
    // En el hangar: el avión elegido, disparando su arma
    if (conA > .02) { const e = z.s * (v ? .84 : .76), x = z.x - z.w * (v ? .12 : .09) + (1 - conA) * -z.w * 1.4 - f * z.w * 1.3, y = z.y + sinRuido(1) * z.s * .05, M = postura([x, y, .6], [.24 + cos(t * .9) * .05, -.5 + A.gy + sinRuido(.4) * .05, .03 + sinRuido(.8) * .02], e * max(.001, A.k * (.86 + .14 * A.k))); pon('a_' + A.n, M, { gira: 42, pul: .9 });
      if (conA > .9 && A.k > .93 && a > .9 && !quieto && abs(((A.gy + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI) < .7) { const b = punto(M, [.95, 0, 0]); b[2] = .6; const [cad] = ARMAS[A.n];
        if (A.n === 'prototipo') { if (t % 2.4 < 1.5) { const l = [b[0] + z.w * 1.2, b[1], b[2]]; chis(chispas, b, l, e * .13, [.12, .8, 1], .5, .03); chis(chispas, b, l, e * .035, [.8, 1, 1], 1, .03); chis(chispas, b, null, e * .2, [.3, .9, 1], .8, .03); } }
        else { A.rec -= dt; if (A.rec <= 0 && (cad > .3 || t % 2.2 < 1.5)) { A.rec = cad; lanza(A.n, A.nt++, b, e, .03, [z.x + z.w * .62, z.y + sinRuido(.7) * z.h * .22]); } }
        if (A.n === 'invertida') for (let k = 0; k < 3; k++) { const g = t * 4 + k * 2.09, q = [x + cos(g) * e * 1.12, y + sin(g) * e * .75, .6 + sin(g) * .6]; chis(chispas, q, null, e * .11, [1, .5, .2], 1, .03); chis(chispas, [x + cos(g - .3) * e * 1.12, y + sin(g - .3) * e * .75, .6], q, e * .05, [1, .5, .2], .4, .03); } } }
  }

  function pintaMa(a, dt) {
    const wifi = op.panel === 'wifi';
    // Cuatro aparatos en la misma wifi
    const w = S.wifi = hacia(S.wifi ?? 0, wifi && a > .5 ? 1 : 0, dt, 4); if (w > .01 && op.zona2) { const z = zonaDe(op.zona2), v = z.w < z.h * 1.15, e = z.s, yb = (1 - w) * -z.h * 1.4, sit = v ? [[.0, .42, .98, 0], [-.52, -.56, .5, 1], [0, -.56, .5, 2], [.52, -.56, .5, 3]] : [[-.36, .12, 1.0, 0], [.36, .34, .56, 1], [.72, -.1, .56, 2], [.3, -.52, .5, 3]];
      const c = sit.map(([x, y, k, i]) => [z.x + x * z.w * .5, z.y + y * z.h * .5 + yb + sinRuido(.8, i) * e * .02, 0, k, i]);
      c.forEach(([x, y, , k, i]) => { if (!i) aparato('p_portatil', postura([x, y, 0], [.12, .28 + sinRuido(.4) * .05, 0], e * k * .9), `img/ma-red-pc-${lengua}-720.webp`); else aparato('p_movil', postura([x, y, .5], [0, -.25 + sinRuido(.5, i) * .08, .04 * (i - 2)], e * k * .72), `img/ma-red-movil-${lengua}-300.webp`); });
      if (w > .9 && !quieto) { S.ond = (S.ond ?? 0) - dt; if (S.ond <= 0) { S.ond = .34; const i = 1 + floor(random() * 3), [p, q] = random() < .5 ? [c[0], c[i]] : [c[i], c[0]]; S.viaje.l.push({ p: [p[0], p[1], .9], q: [q[0], q[1], .9], t: 0, d: .8, c: [1, .78, .22], ma: true, s: e * .075 }); } } }
  }
  const PANT = { p_movil: [[-.5211, .8278, .122], [.9973, 0, 0], [0, -1.6556, 0], .602, .035], p_portatil: [[-.6723, .4027, -.514], [1.3446, 0, 0], [0, -.7339, .1829], 1.777, .012] };
  const aparato = (n, m, f, g, k = 1, alfa = 1) => { if (pon(n, m, { delante: true, pul: .9, alfa })) cola.push({ pant: PANT[n], m, f: foto(f), g: g ? foto(g) : null, k, delante: true, alfa }); };
  const PM_ = (n) => `img/pantallas/m-${n}-${lengua}.webp`;

  // Lo que está más cerca que el plano de la zona se ve más lejos del centro: CERCA lo compensa para z = 1
  const CERCA = (D - 1) / D, BLANCO = [1, 1, 1], VERDE = [.035, .26, .17];
  function pintaCm(a, dt) {
    const z = z0, f = 1 - a, tab = op.panel || 'app', M = S.movil, V = S.viaje; M.gy += M.vy * dt; M.vy *= exp(-dt * (M.cogido ? 30 : 2)); if (!M.cogido) M.gy = hacia(M.gy, 0, dt, .9);
    const quiere = op.pantalla || 'chat'; if (M.f !== quiere) { if (M.k > .6 || !M.f) { M.g = M.f; M.f = quiere; M.k = M.g ? 0 : 1; } } M.k = min(1, M.k + dt * 2.2);
    const men = S.men = hacia(S.men ?? 0, tab === 'mensaje' ? 1 : 0, dt, 4.5), cap = S.cap = hacia(S.cap ?? 0, tab === 'capturas' ? 1 : 0, dt, 5), solo = (1 - men) * (1 - cap);
    if (solo > .01) { const e = min(z.s * .82, z.w * .62), sal = (f + (1 - solo)) * z.h * 1.5; aparato('p_movil', postura([z.x * CERCA, z.y * CERCA - sal + sinRuido(.8) * z.s * .02, 1], [.05 + sinRuido(.6) * .02, -.34 + M.gy + sinRuido(.45) * .07, .05], e), PM_(M.f), M.g && PM_(M.g), M.k); }
    if (men > .01) { // Dos aparatos que se escriben, con servidor en medio o sin él
      V.via = hacia(V.via, V.viaM, dt, 5); const v = z.w < z.h * .8, y0 = -(f + 1 - men) * z.h * 1.5, L = v ? [z.x, z.y + z.h * .3 + y0, 0] : [z.x - z.w * .25, z.y - z.h * .05 + y0, 0], R = v ? [z.x, z.y - z.h * .3 + y0, .4] : [z.x + z.w * .3, z.y - z.h * .03 + y0, .4], C = v ? [z.x + z.w * .3, z.y + y0, 0] : [z.x + z.w * .045, z.y + z.h * .25 + y0, -.4], e = v ? z.s * .62 : min(z.s * .95, z.w * .27);
      aparato('p_portatil', postura(L, [.14, .34 + sinRuido(.4) * .04, 0], e), `img/cm-chat-${lengua}-720.webp`); aparato('p_movil', postura(R, [.04, -.4 + sinRuido(.5) * .05, .03], e * (v ? .74 : .8)), PM_('chat'));
      const sv = V.via; if (sv > .02) { pon('p_servidor', postura([C[0], C[1], C[2]], [.12, -.35 + sinRuido(.4) * .08, 0], e * .5 * sv), { delante: true, pul: .6 }); pon('p_candado', postura([C[0] + e * .26, C[1] - e * .3, C[2] + .9], [.1, sinRuido(.9) * .35, 0], e * .2 * sv), { delante: true, pul: 1 }); }
      V.rec -= dt; if (men > .92 && a > .92 && V.rec <= 0 && !quieto) { V.rec = 1.15; V.va = !V.va; const p = [L[0], L[1] + e * .12, .7], q = [R[0], R[1] + e * .05, 1.1], c = [C[0], C[1] + e * .1, .6], s = e * .17; const ida = V.va; V.l.push({ p: ida ? p : q, q: ida ? q : p, c: V.viaM ? c : null, t: 0, d: V.viaM ? 2.1 : 1.25, tin: ida ? BLANCO : VERDE, s, arco: v ? 0 : e * .34 }); }
      if (quieto && men > .5) V.l = [{ p: L, q: R, c: V.viaM ? C : null, t: .5, d: 1, tin: BLANCO, s: e * .17, arco: e * .3, fijo: true }]; }
  }
  function pintaViajes(dt) { const V = S.viaje; for (const o of V.l) { if (!o.fijo) o.t += dt / o.d; let u = suave(0, 1, o.t), q; if (o.c && !o.ma) { const [a, b, w] = u < .5 ? [o.p, o.c, u * 2] : [o.c, o.q, u * 2 - 1]; q = a.map((x, i) => mezcla(x, b[i], suave(0, 1, w))); } else q = o.p.map((x, i) => mezcla(x, o.q[i], u)); if (!o.ma && !o.c) q[1] += sin(u * PI) * o.arco;
      if (o.ma) { for (let k = 0; k < 4; k++) { const w = suave(0, 1, max(0, o.t - k * .075)), y = o.p.map((x, i) => mezcla(x, o.q[i], w)); chis(humoD, y, null, o.s * (1 - k * .18), o.c, 1, .001); } continue; } const k = min(1, min(o.t, 1 - o.t) * 6 + (o.fijo ? 1 : 0)); if (k > 0) pon('p_burbuja', postura(q, [.1, sinRuido(1.2, o.t * 3) * .25, 0], o.s * k), { delante: true, tin: o.tin, pul: .9 }); } V.l = V.l.filter((o) => o.t < 1); }
  const chispasD = [], humoD = [];

  /* --- El aire de cada mundo: pétalos, nieve, ascuas, hojas… --- */
  // color, tamaño, largo, por segundo, velocidad (x, y), brilla
  const AIRE = { petalos: [[1, .62, .68], .03, .05, 9, -1.3, -.42, 0], hojas: [[.93, .4, .08], .034, .07, 8, -1.4, -.5, 0], nieve: [[1, 1, 1], .026, 0, 16, -1.5, -.55, 0], ascuas: [[1, .42, .08], .02, .03, 16, -.9, .5, 1], polvo: [[1, .86, .62], .018, .06, 9, -2.4, .03, 0], semillas: [[1, .98, .88], .016, 0, 8, -.9, .06, 0], luciernagas: [[1, .85, .3], .028, 0, 6, -.35, .12, 1], estrellas: [[1, .95, .85], .012, .2, 5, -3.2, 0, 1] };
  let sale = 0;
  function sopla(dt, a) {
    const q = AIRE[CIELOS[mun][9]], z = z0, s = z.s; if (q && a > .5 && !quieto) { sale += dt * q[3] * min(1.4, z.w / z.h); while (sale > 1) { sale--; const p = [-1.6, .4, 1.8, 2.6][floor(random() * 4)], k = .7 + random() * .7; aire.push({ q, a: [z.x + (random() * 1.5 - .45) * z.w, z.y + (q[5] < -.2 ? .62 : random() - .5) * z.h - (q[5] > .2 ? z.h * .3 : 0), p], k: k * (1 + p * .12), g: random() * 6, vg: 1.5 + random() * 3, v: k, vida: 4.5, t0: 4.5 }); } }
    for (const c of aire) { const w = c.q, f = c.vida / c.t0, al = min(1, (1 - f) * 5, f * 3) * a; c.vida -= dt; c.g += c.vg * dt; c.a[0] += w[4] * s * .42 * c.v * dt; c.a[1] += (w[5] * c.v + sin(c.g * .8) * .12) * s * .42 * dt; if (c.a[0] < z.x - z.w * .54 || al <= 0) continue;
      const l = w[2] * s * c.k, b = [c.a[0] + (w[4] < -2 ? l : cos(c.g) * l), c.a[1] + (w[4] < -2 ? 0 : sin(c.g) * l * .7), c.a[2]]; chis(w[6] ? chispas : humo, c.a, l ? b : null, w[1] * s * c.k * .5, w[0], al * (w[6] ? .9 * (.6 + .4 * sin(c.g * 3)) : .85), .001); }
    for (let i = aire.length; i--;) if (aire[i].vida <= 0 || aire[i].q !== q) aire.splice(i, 1);
  }

  /* --- Proyectiles y partículas --- */
  function mueve(dt) {
    for (const d of tiros) { d.t += dt;
      if (d.k === 'alpaca') { d.v3[1] -= d.g * dt; for (let i = 0; i < 3; i++) d.p[i] += d.v3[i] * dt; pon('p_alpaca', postura(d.p, [t * 5, .6, t * 4], d.r)); if (random() < dt * 22) chis(humo, d.p, null, d.r * .8, [1, .62, .25], .4, .5, [0, .3, 0]); continue; }
      d.v += (d.ac || 0) * dt; if (d.busca && d.blanco) { const o = atan2(d.blanco[1] - d.p[1], d.blanco[0] - d.p[0]); let q = o - d.ang; q = atan2(sin(q), cos(q)); d.ang += q * min(1, dt * 3.2); } if (d.k === 'disco') d.v -= 9 * dt * d.r * .42 * 1.4;
      d.p[0] += cos(d.ang) * d.v * dt; d.p[1] += sin(d.ang) * d.v * dt; const u = [d.p[0] - cos(d.ang) * d.r * (d.largo || .34), d.p[1] - sin(d.ang) * d.r * (d.largo || .34), d.p[2]], c = d.c || LLAMA;
      if (d.k === 'bala') { chis(chispas, u, d.p, d.g ? d.g * 1.6 : d.r * .055, c, .95, .001); }
      else if (d.k === 'misil') { pon('misil', postura(d.p, [0, 0, d.ang], d.r * .2)); chis(humo, [d.p[0] - cos(d.ang) * d.r * .2, d.p[1] - sin(d.ang) * d.r * .2, d.p[2]], null, d.r * .06, [.92, .92, .95], .5, .45); chis(chispas, [d.p[0] - cos(d.ang) * d.r * .2, d.p[1] - sin(d.ang) * d.r * .2, d.p[2]], null, d.r * .09, [1, .6, .2], .9, .001); }
      else if (d.k === 'disco') { for (let k = 0; k < 3; k++) { const g = d.t * 20 + k * 2.094, q = [d.p[0] + cos(g) * d.r * .2, d.p[1] + sin(g) * d.r * .2, d.p[2]]; chis(chispas, d.p, q, d.r * .045, [1, .5, .1], 1, .001); chis(chispas, q, null, d.r * .05, [1, .85, .5], .8, .05); } }
      else if (d.k === 'obus') { chis(chispas, u, d.p, d.r * .06, [1, .7, .2], .5, .001); chis(chispas, d.p, null, d.r * .15, [1, .75, .25], 1, .001); if (d.t > .62) { d.vida = 0; estalla(d.p, [1, .75, .25], 8, d.r * .5); for (let k = 0; k < 8; k++) tiros.push({ k: 'bala', p: [...d.p], ang: k * PI / 4, v: d.r * 3.2, r: d.r * .6, t: 0, vida: .4, c: [1, .75, .3] }); } }
      else if (d.k === 'plasma') { chis(chispas, d.p, null, d.r * .32, [.12, .65, 1], .9, .001); chis(chispas, d.p, null, d.r * .14, [.8, 1, 1], 1, .001); if (random() < .5) chis(chispas, d.p, null, d.r * .06, [.3, .8, 1], .7, .35, [0, (random() - .5) * 2, 0]); }
      else if (d.k === 'onda') { const R = d.r * min(.3 + d.t * .9, 1.1), al = max(0, 1 - d.t / 1.2); let an; for (let k = 0; k <= 9; k++) { const g = -1 + 2 * k / 9, q = [d.p[0] - R * .3 + cos(g) * R, d.p[1] + sin(g) * R, d.p[2]]; if (an) { chis(chispas, an, q, d.r * .1, [.35, .8, 1], .4 * al, .001); chis(chispas, an, q, d.r * .03, [.8, 1, 1], .9 * al, .001); } an = q; } if (d.t > 1.2) d.vida = 0; }
      if (d.blancos) for (let i = 0; i < d.blancos.length; i++) { const b = d.blancos[i]; if (hypot(b[0] - d.p[0], b[1] - d.p[1]) < d.rad * .8) { d.vida = 0; d.da(i); estalla(d.p, [1, .7, .2], 5, .55); break; } } }
    for (let i = tiros.length; i--;) if (tiros[i].t > tiros[i].vida) tiros.splice(i, 1);
    for (const l of [chispas, humo, chispasD, humoD]) { for (const c of l) { c.pinta = true; if (c.v) { const k = exp(-dt * c.frena); for (let i = 0; i < 3; i++) { c.v[i] *= k; c.a[i] += c.v[i] * dt; } } } }
  }
  const caduca = (l, dt) => { for (let i = l.length; i--;) if ((l[i].vida -= dt) <= 0) l.splice(i, 1); };

  /* --- Dibujo --- */
  const luz = (g, k = cie) => { const u = g.u; gl.uniform3f(u.uZen, k[0], k[1], k[2]); gl.uniform3f(u.uHor, k[3], k[4], k[5]); gl.uniform3f(u.uNub, k[6], k[7], k[8]); gl.uniform3f(u.uSolC, k[9], k[10], k[11]); gl.uniform3f(u.uBru, k[12], k[13], k[14]); gl.uniform3f(u.uArr, k[15], k[16], k[17]); gl.uniform3f(u.uAba, k[18], k[19], k[20]); u.uCob && gl.uniform1f(u.uCob, k[21]); gl.uniform3f(u.uSol, ...SOL); };
  const NEUTRA = luzDe([0xf4ece4, 0xfff8ef, 0xffffff, 0xffe6c4, 0xeee4da, 0xf1e9e2, 0xa28d7c, 0]); // luz de estudio para lo que va delante de la pared
  function dibujaCola(delante) {
    const g = G.malla; gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(g.p); luz(g, delante ? NEUTRA : cie); gl.uniformMatrix4fv(g.u.uVP, false, VP); gl.uniform3f(g.u.uCam, ...cam.p); gl.uniform3f(g.u.uLlave, ...LLAVE);
    const F = foto(mundoRuta(mun)); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, F.t); gl.uniform1i(g.u.uFo, 2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, tRuido); gl.uniform1i(g.u.uR, 3); gl.uniform1f(g.u.uEnt, !delante && F.lista ? .75 : 0);
    const uno = (o, [ini, n], m) => { gl.uniformMatrix4fv(g.u.uM, false, m); gl.drawElements(gl.TRIANGLES, n, o.g.t, ini * (o.g.b)); };
    const pone = (o) => { gl.bindVertexArray(o.g.va); gl.uniform3f(g.u.uTin, ...o.tin); gl.uniform1f(g.u.uAlfa, o.alfa); gl.uniform1f(g.u.uBri, o.bri); gl.uniform1f(g.u.uPulido, o.pul); gl.uniform1f(g.u.uChapa, o.chapa); gl.uniform1f(g.u.uDib, o.dib || 0); gl.uniform4f(g.u.uLoc, ...(o.g.c || [0, 0, 0]), o.g.r); };
    const mia = cola.filter((o) => o.delante === delante);
    for (const o of mia) if (o.g?.va && !o.pant) { pone(o); if (o.g.cuerpo) uno(o, o.g.cuerpo, o.m); for (const [e, x, y, z, i, n] of o.g.partes) uno(o, [i, n], mul(mul(mul(o.m, traslada(x, y, z)), gira(e, t * o.gira)), traslada(-x, -y, -z))); }
    if (mia.some((o) => o.pant)) { const q = G.pant; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uVP, false, VP); gl.uniform3f(q.u.uCam, ...cam.p); gl.uniform1i(q.u.uF, 0); gl.uniform1i(q.u.uG, 1); gl.bindVertexArray(cuad);
      for (const o of mia) if (o.pant) { const [a, x, y, asp, rad] = o.pant, G_ = o.g || o.f; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.f.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G_.t); gl.uniform1f(q.u.uAF, o.f.asp); gl.uniform1f(q.u.uAG, G_.asp); gl.uniform1f(q.u.uK, o.k); gl.uniform1f(q.u.uAlfa, o.alfa); gl.uniform1f(q.u.uAsp, asp); gl.uniform1f(q.u.uRad, rad); gl.uniform3f(q.u.uO, ...a); gl.uniform3f(q.u.uX, ...x); gl.uniform3f(q.u.uY, ...y); gl.uniformMatrix4fv(q.u.uM, false, o.m); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.useProgram(g.p); }
    // los cristales: primero solo la profundidad, y luego el color de la cara de delante
    gl.depthFunc(gl.LEQUAL); for (const o of mia) if (o.g?.cristal && !o.pant) { pone(o); gl.colorMask(false, false, false, false); uno(o, o.g.cristal, o.m); gl.colorMask(true, true, true, true); gl.depthMask(false); uno(o, o.g.cristal, o.m); gl.depthMask(true); } gl.depthMask(false);
    // partículas
    const pinta = (l, hu) => { let n = 0; for (const c of l) { if (n >= N_CH) break; const k = c.vida / c.t0, b = c.b || c.a, i = n++ * 12, h = hu ? 1 + (1 - k) * (c.t0 > .01 ? 1.8 : 0) : 1; dCh.set(c.a, i); dCh.set(b, i + 3); dCh[i + 6] = c.g * h; dCh[i + 8] = c.c[0]; dCh[i + 9] = c.c[1]; dCh[i + 10] = c.c[2]; dCh[i + 11] = c.al * (c.t0 > .01 ? k : 1); } if (!n) return; const q = G.chispa; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uVP, false, VP); gl.uniform2f(q.u.uPx, lienzo.width / 2, lienzo.height / 2); gl.uniform1f(q.u.uHumo, hu); gl.bindVertexArray(vCh); gl.bindBuffer(gl.ARRAY_BUFFER, bCh); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dCh.subarray(0, n * 12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); };
    pinta(delante ? humoD : humo, 1); pinta(delante ? chispasD : chispas, delante ? 1 : 0); gl.depthMask(true);
  }

  function fotograma(dt) {
    const L = 1 - exp(-dt * (quieto ? 99 : 2.6)); if (cie !== cieMeta) { cie = cie.map((x, i) => mezcla(x, cieMeta[i], L)); }
    vel = hacia(vel, velMeta, dt, 1.4); tNube += dt * vel; const kx = quieto ? 0 : raton.dentro ? (raton.x / W - .5) : 0, ky = quieto ? 0 : raton.dentro ? (raton.y / H - .5) : 0; cam.gx = hacia(cam.gx, kx, dt, 2.4); cam.gy = hacia(cam.gy, ky, dt, 2.4);
    // la cámara gira alrededor del plano z = 0, así lo colocado no se mueve de sitio
    const ay = -cam.gx * .13, ax = -cam.gy * .09, m = mul(gira('y', ay), gira('x', ax)); cam.p = punto(m, [0, 0, D]); 
    const inv = mul(traslada(0, 0, -D), mul(gira('x', -ax), gira('y', -ay))), n = .5, f = 60, c = 1 / tanY, pr = new Float32Array([c * H / W, 0, 0, 0, 0, c, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); VP = mul(pr, inv);
    const q = { inicio: 'inicio', eaglebolt: 'eb', 'modo-avion': 'ma', chatmule: 'cm' }[esc_]; for (const k in pres) pres[k] = quieto ? +(k === q) : k === q ? hacia(pres[k], 1, dt, 3) : max(0, pres[k] - dt * 2.6);
    // la pared va con muelle: se puede interrumpir a mitad
    for (const k in P) P[k] = quieto || !paredHecha ? PM[k] : hacia(P[k], PM[k], dt, k === 'foto' ? 5 : 4.2); paredHecha = true;
    cola.length = 0; if (pres.inicio > .02) pintaInicio(pres.inicio, dt); if (pres.eb > .02) pintaEb(pres.eb, dt); if (pres.ma > .02) pintaMa(pres.ma, dt); if (pres.cm > .02) pintaCm(pres.cm, dt); pintaViajes(dt); mueve(dt); sopla(dt, max(pres.inicio, pres.eb));
    // el paisaje del mundo que toca, fundido con el anterior; si aún no ha llegado, sigue el de antes
    const A = foto(mundoRuta(mun)), B = munB && foto(mundoRuta(munB)); if (A.lista && munK < 1) munK = quieto ? 1 : min(1, munK + dt * 2.2);
    const zp = op.zona ? [op.zona.x, H - op.zona.y - op.zona.h, op.zona.w, op.zona.h] : [0, 0, W, H]; Z = !Z || quieto ? zp : Z.map((x, i) => hacia(x, zp[i], dt, 7));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const tapado = P.ver > .5 && P.foto > .98 && abs(P.x - PM.x) < 2; if (!tapado) { const g = G.fondo, k = munK < 1 && B && B.lista ? munK : 1, a = A.lista ? A : B || A; gl.useProgram(g.p); luz(g); gl.uniform4f(g.u.uZ, ...Z.map((x) => x * esc)); gl.uniform2f(g.u.uAA, a.asp, CIELOS[a === A ? mun : munB][8]); gl.uniform2f(g.u.uAB, B ? B.asp : 1, munB ? CIELOS[munB][8] : 1); gl.uniform1f(g.u.uK, k); gl.uniform1f(g.u.uT, tNube); gl.uniform1f(g.u.uEsc, esc); gl.uniform2f(g.u.uDes, cam.gx * .035 + (quieto ? 0 : sinRuido(.11) * .012), -cam.gy * .02 + (quieto ? 0 : sinRuido(.17) * .004));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(g.u.uA, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B ? B.t : a.t); gl.uniform1i(g.u.uB, 1); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, tRuido); gl.uniform1i(g.u.uR, 3); gl.bindVertexArray(cuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    dibujaCola(false);
    if (P.ver > .01 || PM.ver) { const g = G.pared; gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(g.p); const E = esc, F = foto(op.paisaje || 'img/ma-paisaje-1100.webp'); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.t); gl.uniform1i(g.u.uF, 0); gl.uniform1f(g.u.uAsp, F.asp); gl.uniform2f(g.u.uPx, lienzo.width, lienzo.height); gl.uniform4f(g.u.uH, (P.x + P.w / 2) * E, (H - P.y - P.h / 2) * E, P.w / 2 * E, P.h / 2 * E); gl.uniform1f(g.u.uRad, min(P.rad, P.w / 2, P.h / 2) * E); gl.uniform1f(g.u.uMar, P.mar * E); gl.uniform1f(g.u.uChat, P.chat); gl.uniform1f(g.u.uTela, P.tela); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, tRuido); gl.uniform1i(g.u.uR, 3); gl.uniform1f(g.u.uFoto, F.lista ? P.foto : 0); gl.uniform1f(g.u.uEsc, E); gl.uniform1f(g.u.uT, quieto ? 0 : t); gl.uniform1f(g.u.uZoom, .84 + (quieto ? 0 : sinRuido(.21) * .03)); gl.uniform2f(g.u.uDes, -cam.gx * .1 + (quieto ? 0 : sinRuido(.17) * .035), cam.gy * .08 + (quieto ? 0 : sinRuido(.13, 1) * .03)); gl.bindVertexArray(cuad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); }
    dibujaCola(true); for (const l of [chispas, humo, chispasD, humoD]) caduca(l, dt);
  }

  /* --- Bucle: para si no se ve y baja la calidad si el aparato va justo --- */
  let vivo = false, antes = 0, raf = 0, med = 0, nm = 0, bajadas = 0, pend = false;
  const paso = (ms) => { raf = 0; if (!vivo) return; const d = min(.05, (ms - antes) / 1000 || .016); if (nm >= 0 && antes) { med += ms - antes; if (++nm === 45) { const f = med / nm; med = 0; nm = 0; if (f > 24 && bajadas < 4) { bajadas++; tope = min(tope, [1.25, 1, .8, .65][bajadas - 1]); mide(); } else if (f < 24) nm = bajadas ? 0 : -1; } } antes = ms; t += d; fotograma(d); raf = requestAnimationFrame(paso); };
  const pide = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; t = 2.4; for (let i = 0; i < 3; i++) fotograma(.05); }); } };
  const arranca = () => { if (quieto) return pide(); if (!vivo && !document.hidden) { vivo = true; antes = 0; med = 0; if (nm > 0) nm = 0; raf ||= requestAnimationFrame(paso); } }, para = () => { vivo = false; };
  document.addEventListener('visibilitychange', () => (document.hidden ? para() : arranca()));
  lienzo.addEventListener('webglcontextlost', (e) => { e.preventDefault(); para(); document.documentElement.classList.remove('con3d'); });

  /* --- Lo que usa web.js --- */
  const carga = (...n) => Promise.all(n.map((x) => malla(x).espera)).then(() => quieto && pide());
  const yo = {
    // zona = sitio libre para el 3D; hueco = la ventanilla, el fondo liso o nada
    escena(id, o) {
      esc_ = id; op = o; z0 = zonaDe(o.zona); if (o.jefe && S.jefe.sig !== o.jefe) { S.jefe.sig = o.jefe; S.jefe.vy = 0; malla('j_' + o.jefe).espera.then(() => quieto && pide()); } if (o.avion && S.avion.sig !== o.avion) { S.avion.sig = o.avion; malla('a_' + o.avion).espera.then(() => quieto && pide()); }
      if (quieto) { S.jefe.n = S.jefe.sig; S.avion.n = S.avion.sig; S.jefe.k = S.avion.k = 1; }
      const m2 = o.cielo || (id === 'modo-avion' || id === 'chatmule' ? mun : 'portada'); if (m2 !== mun) { if (foto(mundoRuta(mun)).lista) munB = mun; mun = m2; munK = 0; foto(mundoRuta(mun)).espera.then(() => quieto && pide()); } cieMeta = cieloDe(mun); velMeta = o.vel ?? 1.5; const g = o.hueco; if (g) Object.assign(PM, { x: g.x, y: g.y, w: g.w, h: g.h, rad: g.rad, mar: g.marco || 0, chat: g.chat || 0, tela: g.tela || 0, foto: 1, ver: 1 }); else { const m = max(W, H) * .22; Object.assign(PM, { x: -m, y: -m, w: W + 2 * m, h: H + 2 * m, rad: 40, mar: PM.mar || 20, foto: 0, ver: 0, chat: P.chat > .5 ? 1 : 0, tela: P.tela > .5 ? 1 : 0 }); }
      S.viaje.viaM = o.servidor ? 1 : 0; if (o.servidor !== S.viaje.antes) { S.viaje.l = []; S.viaje.rec = .5; S.viaje.antes = o.servidor; } if (o.panel === 'mensaje' && id === 'chatmule') carga('p_servidor', 'p_candado', 'p_burbuja', 'p_portatil', 'p_movil'); if (quieto) pide();
    },
    carga, malla, foto, arranca, mundo: (n) => foto(mundoRuta(n)).espera, para, mide() { mide(); paredHecha = false; if (quieto) pide(); },
    puntero(x, y, dentro = true) { raton.x = x; raton.y = y; raton.visto = t; raton.dentro = dentro; }, sale() { raton.dentro = false; S.heroe.fijo = S.heroe.quiere = false; },
    dispara(si = true) { S.heroe.quiere = si; S.heroe.fijo = si; },
    coge(o) { const q = { jefe: S.jefe, avion: S.avion, movil: S.movil, caza: S.caza }[o]; if (q) q.cogido = true; }, gira(o, dx, v) { const q = { jefe: S.jefe, avion: S.avion, movil: S.movil, caza: S.caza }[o]; if (q) { q.gy += dx * .009; q.vy = v * 9; } if (quieto) pide(); }, suelta() { for (const q of [S.jefe, S.avion, S.movil, S.caza]) q.cogido = false; },
    get estado() { return { escena: esc_, pres: { ...pres }, bajadas, W, H, tiros: tiros.length, golpes: S.drag.golpe, jefe: S.jefe.n, avion: S.avion.n, heroe: [S.heroe.x, S.heroe.y], pantalla: S.movil.f, vivo, mundo: mun }; },
  };
  return yo;
}
