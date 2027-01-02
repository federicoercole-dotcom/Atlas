/* ===================== SCENA E VETRO =====================
   Il paesaggio della Home con la profondità e le lastre di Liquid Glass, in un solo contesto WebGL2. Niente dati: solo pixel.
   Il canvas è alto il doppio: sopra la scena, sotto le lastre, che 148 copia nel canvas che scorre insieme al testo.
   `disegna` = scena in una texture con le sue versioni ridotte (servono per sfocare); `lastre` = vetri che pescano da lì.
   Le immagini in `scena/` sono disegnate da noi (modello in Blender): otto momenti del giorno e una mappa di profondità. */
const VS_QUAD=`#version 300 es
in vec2 a;uniform vec4 q;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(q.xy+a*q.zw,0.,1.);}`;
const FS_BASE=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform vec2 R;uniform float T;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
const FS_SCENA=FS_BASE+`
uniform sampler2D A,B,Z;uniform float M,stelle,foschia;uniform vec2 tilt;uniform vec3 luna;uniform float fase;uniform vec3 luce,velo;uniform float ar,gua;uniform vec2 dice;
float prof(vec2 u){return texture(Z,u).r*2.7;}
void main(){
 vec2 p=vec2(v.x,1.-v.y);                       // 0,0 in alto a sinistra
 float k=(R.x/R.y)/ar;vec2 u=k<1.?vec2(.5+(p.x-.5)*k,p.y):vec2(p.x,(p.y-.35)/k+.35);
 u=.5+(u-.5)*.93;vec2 w=u;
 for(int i=0;i<5;i++)w=u+tilt*prof(w)*vec2(.055,.03);
 float z=prof(w),z2=prof(w+vec2(0,.004));
 float sky=1.-smoothstep(.02,.06,z);
 // riflessi vivi sull'acqua e vapori che scorrono
 float giu=smoothstep(.60,.72,w.y);w.x+=giu*(ns(vec2(w.x*50.,w.y*260.+T*.9))-.5)*.0035;
 vec3 c=mix(texture(A,w).rgb,texture(B,w).rgb,M);c=1.-pow(1.-c,vec3(gua));
 if(stelle>.01){vec2 g=u*vec2(R.x/R.y,1.)*95.,i=floor(g);float h=h1(i);vec2 f=fract(g)-.5-(vec2(h1(i+7.),h1(i+13.))-.5)*.7;
  float s=step(.80,h)*pow(h1(i+3.),5.)*exp(-dot(f,f)*190.)*(.7+.3*sin(T*(1.+3.*h)+h*40.));c+=sky*stelle*s*2.6*mix(vec3(1,.85,.7),vec3(.75,.87,1),h1(i+5.))*smoothstep(.40,.12,u.y);
  float vl=fb(vec2(u.x*2.+u.y*1.6,u.y*3.-u.x*1.5)*2.);c+=sky*stelle*vec3(.05,.06,.11)*pow(vl,2.)*exp(-pow((u.x*.9+u.y*1.5-.72)*5.,2.))*1.7;}
 vec2 lp=(p-luna.xy)*vec2(R.x/R.y,1.)/.024;float r=length(lp);
 if(luna.z>.01){float e=smoothstep(1.,.93,r),nz=sqrt(max(0.,1.-r*r));float l=smoothstep(-.06,.2,dot(vec3(lp,nz),vec3(sin(fase),0.,cos(fase))));
  c=mix(c,vec3(.95,.93,.86)*(.62+.38*fb(lp*2.3+4.))*l+vec3(.02,.025,.04),e*sky*luna.z);c+=sky*luna.z*vec3(.42,.5,.66)*(.22*exp(-r*.62)+.05*exp(-r*.16));}
 float nb=fb(vec2(w.x*3.2-T*.012+tilt.x*.3,w.y*9.+T*.004));nb=smoothstep(.42,.85,nb)*smoothstep(.12,.3,z)*smoothstep(.98,.5,z);
 c=mix(c,luce*(.35+.65*dot(c,vec3(.33))+.12),nb*foschia);
 c*=mix(vec3(1),velo,smoothstep(.42,.0,p.y)*.75);
 float bz=max(0.,abs(p.y-dice.x)-dice.y)/.055,mb=exp(-bz*bz)*(.72+.28*smoothstep(.62,.3,abs(p.x-.5)));float lb=dot(c,vec3(.3,.59,.11));c*=mix(1.,min(.72,.30/max(lb,.001)),mb);
 c*=mix(1.,.72,smoothstep(.6,1.,p.y));c+=luce*luce*.13*pow(smoothstep(.72,1.,p.y),1.6)*(1.-.5*abs(p.x-.5)*2.);
 o=vec4(c+(h1(gl_FragCoord.xy+fract(T))-.5)/255.,1.);}`;
const FS_VETRO=FS_BASE+`
uniform sampler2D S;uniform vec4 box;uniform float rad,px,tipo,voce,fuoco;uniform vec2 L;uniform vec3 luce,tinta;
vec3 pr(vec2 p,float l){return textureLod(S,vec2(p.x/R.x,1.-p.y/R.y),l).rgb;}
vec3 sf(vec2 p,float l,float d){vec3 c=pr(p,l)*2.;for(int i=0;i<8;i++){float a=float(i)*.7854+.3;c+=pr(p+vec2(cos(a),sin(a))*d,l);}return c/10.;}
float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return min(max(q.x,q.y),0.)+length(max(q,0.))-r;}
void main(){
 float pad=40.;vec2 hs=box.zw*.5,c0=box.xy+hs,p=box.xy-pad+vec2(v.x,1.-v.y)*(box.zw+2.*pad),q=p-c0;
 if(tipo>.5){ // la sfera
  float Rr=hs.x,r=length(q)/Rr;vec2 n=q/max(length(q),.001);float aa=1.5/Rr/px;
  if(r>1.){float s=exp(-pow(max(0.,length((q-vec2(0,14))/Rr)-.86)*3.6,2.))*.5;vec3 al=luce*exp(-(r-1.)*9.)*(.10+.35*voce);o=vec4(al*(1.-s),max(s,0.)*smoothstep(1.4,1.05,r))*smoothstep(1.42,1.15,r);return;}
  float on=sin(r*24.-T*7.)*voce*smoothstep(0.,.3,r);
  float nz=sqrt(max(0.,1.-r*r));float f=r*(1.+1.15*pow(r,5.))+on*.05;
  vec2 cs=vec2(R.x*.5,R.y*.40);vec3 c;for(int i=0;i<3;i++){float ca=1.+float(i-1)*.035*r*r;c[i]=pr(cs+n*f*Rr*1.95*ca,.6)[i];}
  c*=1.15;float ce=smoothstep(1.0,.72,r);float lc=dot(c,vec3(.3,.59,.11));c*=mix(1.,min(1.,.20/max(lc,.001)),ce);c=mix(c,tinta*.6,smoothstep(.95,.35,r)*.60);
  float fr=pow(1.-nz,3.2);vec3 am=sf(c0+n*Rr*1.25,4.,26.);c+=am*fr*.75+luce*fr*.16;
  vec3 N=vec3(n*r,nz);vec3 l3=normalize(vec3(L*1.25,.30));vec2 lq=vec2(dot(n*r,L)-.845,dot(n*r,vec2(-L.y,L.x)));float s=exp(-lq.x*lq.x*900.-lq.y*lq.y*60.);c+=vec3(1)*s*.75+luce*pow(max(0.,dot(N,l3)),7.)*.10;
  vec3 l4=normalize(vec3(-L,.30));c+=luce*pow(max(0.,dot(N,l4)),11.)*(.42+voce*.5);
  float rim=smoothstep(.965,.99,r)*(.25+.75*pow(abs(dot(n,L)),2.));c+=mix(luce,vec3(1),.5)*rim*.55;
  c+=luce*voce*.16*(.5+.5*on/max(voce,.01))*smoothstep(1.,.2,r);
  float al=smoothstep(1.,1.-aa,r);o=vec4(c*al,al);return;}
 float d=sd(q,hs,rad);vec2 e=vec2(.6,0);vec2 n=normalize(vec2(sd(q+e.xy,hs,rad)-sd(q-e.xy,hs,rad),sd(q+e.yx,hs,rad)-sd(q-e.yx,hs,rad))+1e-5);
 if(d>.7){float s=.40*exp(-pow(max(0.,sd(q-vec2(0,12),hs-4.,rad))/17.,2.));s*=smoothstep(40.,26.,d);o=vec4(0,0,0,s*fuoco);return;}
 float bz=min(20.,min(hs.x,hs.y)*.62),t=clamp(-d/bz,0.,1.),pend=pow(1.-t,2.3);   // pendenza del bordo
 vec2 of=-n*pend*bz*2.5;vec2 b=p+of;
 vec3 nit=vec3(pr(b-n*pend*3.2,.8).r,pr(b,.8).g,pr(b+n*pend*3.2,.8).b);
 vec3 sfo=sf(p+(c0-p)*.03,3.1*1.,11.);
 vec3 c=mix(sfo,nit,smoothstep(.12,.75,pend));
 float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,1.45);
 float cap=mix(.155,.40,smoothstep(.15,.9,pend));c*=min(1.,cap/max(lu,.001)*.85+.15*cap);
 c=mix(c,tinta,mix(.46,.05,smoothstep(.0,.8,pend)));
 float nl=dot(n,L);float filo=smoothstep(2.1,.6,-d)*smoothstep(-.1,-.9,d-.5)+smoothstep(1.7,.4,-d)*.35;
 c+=mix(luce,vec3(1),.55)*filo*(.05+.80*pow(max(nl,0.),3.)+.34*pow(max(-nl,0.),4.))*(.55+.45*smoothstep(-1.,1.,dot(q/hs,L)));
 c+=luce*pend*(.07*pow(max(nl,0.),2.)+.12*pow(max(-nl,0.),2.));
 float ri=exp(-pow((dot(q,vec2(.86,-.5))/hs.x+.55-L.x*.3)*3.4,2.));c+=vec3(1)*ri*.022;
 float al=smoothstep(.7,-.7,d)*fuoco;o=vec4(c*al,al);}`;
class Vetro{
 constructor(cv){this.cv=cv;const g=this.g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)throw new Error('WebGL2 assente');
  const pr=(f)=>{const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,VS_QUAD],[g.FRAGMENT_SHADER,f]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(h));g.attachShader(P,h)}g.bindAttribLocation(P,0,'a');g.linkProgram(P);const u={};for(let i=0,n=g.getProgramParameter(P,g.ACTIVE_UNIFORMS);i<n;i++){const a=g.getActiveUniform(P,i).name;u[a]=g.getUniformLocation(P,a)}return{P,u}};
  this.s=pr(FS_SCENA);this.v=pr(FS_VETRO);const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);this.t={};this.f=g.createFramebuffer();this.ft=g.createTexture()}
 immagine(k,src){if(this.t[k])return this.t[k].p;const g=this.g,t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([8,12,24,255]));
  const o=this.t[k]={t};o.p=new Promise(r=>{const i=new Image;i.onerror=()=>{if(this.t[k]===o)delete this.t[k];r()};i.onload=()=>{if(this.t[k]!==o)return r();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,i);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);o.ok=true;o.ar=i.width/i.height;r()};i.src=src});return o.p}
 misura(w,h,s){if(this.w===w&&this.h===h&&this.S===s)return;Object.assign(this,{w,h,S:s});this.pw=Math.round(w*s);this.ph=Math.round(h*s);this.cv.width=this.pw;this.cv.height=this.ph*2;const g=this.g;g.bindTexture(g.TEXTURE_2D,this.ft);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,this.pw,this.ph,0,g.RGBA,g.UNSIGNED_BYTE,null);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.MIRRORED_REPEAT],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);g.bindFramebuffer(g.FRAMEBUFFER,this.f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.ft,0)}
 usa(p,U){const g=this.g;g.useProgram(p.P);for(const k in U){const l=p.u[k];if(!l)continue;const x=U[k];typeof x==='number'?g.uniform1f(l,x):g['uniform'+x.length+'fv'](l,x)}}
 scena(o){const g=this.g,{w,h}=this,W=this.pw,H=this.ph;g.disable(g.BLEND);
  const tx=(i,t)=>{g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,t)};
  this.usa(this.s,{...o,R:[w,h],q:[0,0,1,1],ar:this.t[o.a].ar||.4617});tx(0,this.t[o.a].t);tx(1,this.t[o.b].t);tx(2,this.t.z.t);g.uniform1i(this.s.u.A,0);g.uniform1i(this.s.u.B,1);g.uniform1i(this.s.u.Z,2);
  g.bindFramebuffer(g.FRAMEBUFFER,this.f);g.viewport(0,0,W,H);g.drawArrays(g.TRIANGLE_STRIP,0,4);
  g.bindFramebuffer(g.READ_FRAMEBUFFER,this.f);g.bindFramebuffer(g.DRAW_FRAMEBUFFER,null);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.blitFramebuffer(0,0,W,H,0,H,W,2*H,g.COLOR_BUFFER_BIT,g.NEAREST);g.bindFramebuffer(g.FRAMEBUFFER,null);
  tx(0,this.ft);g.generateMipmap(g.TEXTURE_2D)}
 lastre(o,lastre){const g=this.g,{w,h,S}=this,W=this.pw,H=this.ph;g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.ft);g.viewport(0,0,W,H);g.enable(g.SCISSOR_TEST);g.scissor(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  this.usa(this.v,{R:[w,h],T:o.T,px:S,L:o.L,luce:o.luce,tinta:o.tinta});g.uniform1i(this.v.u.S,0);
  for(const l of lastre){const P=40,x=l.x-P,y=l.y-P,a=l.w+2*P,b=l.h+2*P;if(y>h||y+b<0)continue;this.usa(this.v,{q:[(x+a/2)/w*2-1,1-(y+b/2)/h*2,a/w,b/h],box:[l.x,l.y,l.w,l.h],rad:Math.min(l.r,l.h/2),tipo:l.sfera?1:0,voce:l.voce||0,fuoco:l.f??1});g.drawArrays(g.TRIANGLE_STRIP,0,4)}
  g.disable(g.SCISSOR_TEST)}
}
