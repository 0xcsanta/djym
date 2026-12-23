// Dessine la barre et les disques en 3D, puis les enregistre dans assets/images/barbell.
// Lancer : npm install --no-save playwright, puis BROWSER_PATH=/chemin/du/navigateur node tools/barbell/render.mjs
import { chromium } from 'playwright'; import { readFileSync, writeFileSync } from 'node:fs'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const T=ROOT+'node_modules/three/', F=ROOT+'assets/fonts/ArchivoExpanded-ExtraBold.ttf';
const srv=http.createServer((q,r)=>{const u=q.url; if(u==='/')return r.setHeader('content-type','text/html'),r.end(`<style>@font-face{font-family:X;src:url(/font.ttf)}</style><script type="importmap">{"imports":{"three":"/build/three.module.js","three/addons/":"/examples/jsm/"}}</script><body style="font-family:X">.`); try{const d=readFileSync(u==='/font.ttf'?F:T+u.slice(1));r.setHeader('content-type',u.endsWith('ttf')?'font/ttf':'text/javascript');r.end(d)}catch{r.statusCode=404;r.end()}}).listen(0);
const b=await chromium.launch({executablePath:process.env.BROWSER_PATH,headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}); const p=await b.newPage(); p.on('console',m=>console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message)); await p.goto('http://localhost:'+srv.address().port+'/');
const out=await p.evaluate(async()=>{
 const T=await import('three'); const {RoomEnvironment}=await import('three/addons/environments/RoomEnvironment.js'); await document.fonts.load('40px X');
 const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=.95; r.setClearColor(0,0);
 const pm=new T.PMREMGenerator(r), env=pm.fromScene(new RoomEnvironment(),.03).texture;
 const PHI=24*Math.PI/180, C=Math.cos(PHI), Si=Math.sin(PHI), DPR=3, SS=2, H=128;
 const scene=()=>{const s=new T.Scene(); s.environment=env; s.environmentIntensity=.7; const k=new T.DirectionalLight('#fff',2.1); k.position.set(60,90,80); s.add(k); const f=new T.DirectionalLight('#cfe0ff',.5); f.position.set(-80,20,60); s.add(f); return s};
 const shoot=(s,w)=>{ const c=new T.OrthographicCamera(-w/2,w/2,H/2,-H/2,.1,2000); c.position.set(800*Si,0,800*C); c.lookAt(0,0,0); r.setSize(w*DPR*SS,H*DPR*SS); r.render(s,c); const o=document.createElement('canvas'); o.width=w*DPR;o.height=H*DPR; const g=o.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(r.domElement,0,0,o.width,o.height); return o.toDataURL('image/webp',.86); };
 // l axe de la barre est X ; un tour (lathe) est fait autour de Y puis couche
 const lathe=(pts,mat)=>{const g=new T.LatheGeometry(pts.map(([x,rad])=>new T.Vector2(rad,x)),128); g.rotateZ(-Math.PI/2); const m=new T.Mesh(g,mat); m.material.side=T.DoubleSide; return m};
 const steel=(o={})=>new T.MeshStandardMaterial({color:'#c9ced4',metalness:1,roughness:.28,...o});
 // nom du fichier : [chiffre écrit dessus, couleur, épaisseur, diamètre]. En livres, mêmes disques avec d'autres chiffres ; le plus petit n'en a pas.
 const SIZES=[['#d9182d',18,112],['#1f55d6',16,112],['#f3b500',15,100],['#1d9a58',13,84],['#e9e9e4',10,64],['#3b3f44',8,50],['#8d949c',7,40]];
 const LOOK=[...['25','20','15','10','5','2.5','1.25'].map((k,i)=>[k.replace('.','_'),k,...SIZES[i]]),...['55','45','35','25','10','5'].map((k,i)=>['lb-'+k,k,...SIZES[i]])];
 const res={};
 const face=(kg,R,ri,color,ghost,dark)=>{ const N=1024,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'); g.fillStyle=color; g.fillRect(0,0,N,N); g.translate(N/2,N/2); g.fillStyle=ghost?'rgba(255,255,255,.10)':(dark?'rgba(0,0,0,.82)':'rgba(255,255,255,.92)'); g.textAlign='center'; g.textBaseline='middle'; const mid=(R*.79+ri)/2/R*N/2;
  const word=(txt,at,size)=>{ g.save(); g.font=`${size}px X`; const w=g.measureText(txt).width; let a=at-(w/2)/mid; for(const ch of txt){const cw=g.measureText(ch).width; a+=cw/2/mid; g.save(); g.rotate(a); g.fillText(ch,0,-mid); g.restore(); a+=cw/2/mid;} g.restore(); };
  if(R>=30){ word(kg,0,150); word('djym',Math.PI,120); word(kg,Math.PI/2,120);word(kg,-Math.PI/2,120);} else if(R>=24) { word(kg,0,170); word(kg,Math.PI,170);} const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=16; return t; };
 for(const [file,kg,color,t,d] of LOOK) for(const ghost of [false,true]){
  const s=scene(), R=d/2, h=t/2, metal=kg==='1.25', col=ghost?'#454c3c':color; if(ghost){s.environmentIntensity=.35; s.children.forEach(l=>{if(l.isLight)l.intensity*=.55});}
  const rub=new T.MeshStandardMaterial({color:col,roughness:ghost?.8:metal?.35:.42,metalness:metal&&!ghost?.9:0}); const hubR=Math.max(9,R*.36), rec=Math.min(2.4,t*.16);
  // pneu, bord arrondi, creux de la face, moyeu
  s.add(lathe([[h-rec,R*.80],[h-rec*.2,R*.835],[h,R*.86],[h,R*.955],[h-1,R*.985],[h-2.2,R],[-h+2.2,R],[-h+1,R*.985],[-h,R*.955],[-h,R*.86],[-h+rec,R*.80]],rub));
  // rainure sur la tranche
  const groove=lathe([[1,R+.15],[-1,R+.15]],new T.MeshStandardMaterial({color:ghost?'#2c3127':'#000',transparent:true,opacity:ghost?1:.28,roughness:1})); if(t>=13) s.add(groove);
  const ring=new T.Mesh(new T.RingGeometry(hubR*.98,R*.805,128,1),new T.MeshStandardMaterial({map:face(kg,R,hubR,col,ghost,color==='#e9e9e4'||color==='#f3b500'),roughness:ghost?.85:metal?.35:.5,metalness:metal&&!ghost?.9:0})); { const uv=ring.geometry.attributes.uv,ps=ring.geometry.attributes.position; for(let i=0;i<uv.count;i++) uv.setXY(i,.5+ps.getX(i)/R/2,.5+ps.getY(i)/R/2); }
  ring.rotation.y=Math.PI/2; ring.position.x=h-rec; s.add(ring);
  const hubM=ghost?new T.MeshStandardMaterial({color:'#383e31',roughness:.6}):steel({roughness:.3});
  s.add(lathe([[h-rec,hubR],[h-rec*.3,hubR*.97],[h-rec*.3,hubR*.66],[h+.4,hubR*.62],[h+.4,6.4],[h-1.2,6.1],[h-1.2,2]],hubM));
  const dark=new T.Mesh(new T.CircleGeometry(6.1,48),new T.MeshBasicMaterial({color:'#0a0b09'})); dark.rotation.y=Math.PI/2; dark.position.x=h-1; s.add(dark);
  if(R>40&&!ghost) for(let i=0;i<6;i++){const a=i*Math.PI/3+.3,b2=new T.Mesh(new T.CylinderGeometry(1.1,1.1,.8,16),steel({color:'#8b9097',roughness:.45})); b2.rotation.z=Math.PI/2; b2.position.set(h-rec*.1,Math.cos(a)*hubR*.82,Math.sin(a)*hubR*.82); s.add(b2);}
  const w=Math.ceil((d*Si+t*C+4)/2)*2; res[(ghost?'ghost-':'plate-')+file]=[shoot(s,w),w];
 }
 { // barre : manche molete, bagues, manchons
  const s=scene(); const GR=58/C, CO=6/C, SL=104/C; const kn=document.createElement('canvas');kn.width=kn.height=64;const g=kn.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,64,64);g.strokeStyle='#fff';g.lineWidth=7;for(let i=-64;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.moveTo(i+64,0);g.lineTo(i,64);g.stroke()} const bt=new T.CanvasTexture(kn);bt.wrapS=bt.wrapT=T.RepeatWrapping;bt.repeat.set(5,26);
  s.add(lathe([[-GR,3.3],[GR,3.3]],steel({color:'#9aa0a7',roughness:.42,bumpMap:bt,bumpScale:2})));
  for(const x of [-26,26]) s.add(lathe([[x-1.4,3.42],[x+1.4,3.42]],steel({color:'#70757b',roughness:.3})));
  for(const k of [-1,1]){ s.add(lathe([[k*GR,3],[k*GR,8.6],[k*(GR+.8),9.4],[k*(GR+CO-.8),9.4],[k*(GR+CO),8.6],[k*(GR+CO),5.4]],steel({color:'#dfe3e8',roughness:.18})));
   s.add(lathe([[k*(GR+CO),5.5],[k*(GR+CO+SL-1),5.5],[k*(GR+CO+SL),4.8],[k*(GR+CO+SL),2.4],[k*(GR+CO+SL-.6),2.2],[k*(GR+CO+SL-.6),0]],steel({roughness:.24})));
   for(let i=1;i<14;i++) {const x=k*(GR+CO+i*SL/14); s.add(lathe([[x-.3,5.54],[x+.3,5.54]],steel({color:'#9da3aa',roughness:.4})));} }
  res.bar=[shoot(s,344),344]; }
 return res; });
import { mkdirSync } from 'node:fs'; const D=ROOT+'assets/images/barbell/'; mkdirSync(D,{recursive:true}); let tot=0; for(const [k,[u,w]] of Object.entries(out)){ const d=Buffer.from(u.split(',')[1],'base64'); tot+=d.length; writeFileSync(D+k+'.webp',d); console.log(k,w,d.length)} console.log(tot);
await b.close(); srv.close();
