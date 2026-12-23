/* eslint-disable */
// Tourne dans la page ouverte par run.mjs : détoure le fond blanc et l'ombre, éclaircit le matériel sombre
window.cut = async (src, size, {lift=true, grey=[], mask=null, sh=105, inn=232, floor=[]}={}) => {
  let M=null; if(mask){const mi=new Image();mi.src=mask;await mi.decode();const mc=document.createElement('canvas');mc.width=mc.height=1024;const mg=mc.getContext('2d');mg.drawImage(mi,0,0,1024,1024);M=mg.getImageData(0,0,1024,1024).data;}
  const im=new Image(); im.src=src; await im.decode();
  const W=1024,c=document.createElement('canvas'); c.width=c.height=W; const g=c.getContext('2d',{willReadFrequently:true}); g.imageSmoothingQuality='high'; g.drawImage(im,0,0,W,W);
  const id=g.getImageData(0,0,W,W),d=id.data,N=W*W; const v=new Uint8Array(N),ch=new Uint8Array(N);
  for(let i=0;i<N;i++){const r=d[4*i],G=d[4*i+1],b=d[4*i+2];v[i]=Math.min(r,G,b);ch[i]=Math.max(r,G,b)-v[i];}
  // zones colorées à tort -> gris (rectangles en fraction de l'image)
  for(const [x0,y0,x1,y1] of grey) for(let y=Math.round(y0*W);y<y1*W;y++)for(let x=Math.round(x0*W);x<x1*W;x++){const i=y*W+x;const o=4*i;const mx=Math.max(d[o],d[o+1],d[o+2]);if(ch[i]>8){const k=Math.min(1,ch[i]/60),l=mx*0.62+v[i]*0.22+18;for(let q=0;q<3;q++)d[o+q]=d[o+q]*(1-k)+l*k;}}
  // graines : aplats blancs assez grands
  const lab=new Uint8Array(N),st=new Int32Array(N);
  const seen=new Uint8Array(N);
  for(let s=0;s<N;s++){ if(seen[s]||v[s]<249)continue; let n=0,h=0;st[n++]=s;seen[s]=1; while(h<n){const i=st[h++],x=i%W; for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]) if(j>=0&&j<N&&!seen[j]&&v[j]>=249){seen[j]=1;st[n++]=j;}} if(n>150) for(let k=0;k<n;k++)lab[st[k]]=1; }
  // l'ombre : dégradé lisse et neutre qui touche le fond
  let n=0,h=0; for(let i=0;i<N;i++) if(lab[i]) st[n++]=i;
  const q=new Int32Array(N*2); for(let i=0;i<n;i++) q[i]=st[i]; let t=n; h=0;
  const flat=(j)=>{const x=j%W,y=(j/W)|0; if(x<2||y<2||x>W-3||y>W-3)return true; return Math.abs(v[j-2]-v[j+2])<=9&&Math.abs(v[j-2*W]-v[j+2*W])<=9;};
  while(h<t){const i=q[h++],x=i%W; for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]) if(j>=0&&j<N&&!lab[j]&&ch[j]<9&&v[j]>(M&&M[4*j]>150?inn:175)&&Math.abs(v[j]-v[i])<=4&&(v[j]>=246||flat(j))){lab[j]=1;q[t++]=j;}}
  if(M) for(let i=0;i<N;i++) if(!lab[i]&&M[4*i]<110&&ch[i]<14&&v[i]>sh) lab[i]=1;
  for(const [x0,y0,x1,y1] of floor) for(let y=Math.round(y0*W);y<y1*W;y++)for(let x=Math.round(x0*W);x<x1*W;x++){const i=y*W+x;if(v[i]>165&&ch[i]<14)lab[i]=1;}
  // petits restes isolés
  {const sn=new Uint8Array(N); for(let s=0;s<N;s++){ if(sn[s]||lab[s])continue; let n=0,h=0;st[n++]=s;sn[s]=1; while(h<n){const i=st[h++],x=i%W; for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W]) if(j>=0&&j<N&&!sn[j]&&!lab[j]){sn[j]=1;st[n++]=j;}} if(n<260) for(let k=0;k<n;k++)lab[st[k]]=1; }}
  // distance au fond (jusqu'a 3 px)
  const D=new Uint8Array(N).fill(9); for(let i=0;i<N;i++) if(lab[i])D[i]=0;
  for(let k=1;k<=4;k++) for(let y=1;y<W-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x; if(D[i]===9&&(D[i-1]===k-1||D[i+1]===k-1||D[i-W]===k-1||D[i+W]===k-1))D[i]=k;}
  const out=new Uint8ClampedArray(d);
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){const i=y*W+x,o=4*i; if(D[i]===0){out[o]=out[o+1]=out[o+2]=0;out[o+3]=0;continue;}
    let a=255; if(D[i]<=2){ // couleur pleine : voisin plus à l'intérieur
      let best=-1,bv=-1; for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=W)continue;const j=Y*W+X; if(D[j]>=3&&D[j]>bv){bv=D[j];best=j;}}
      if(best>=0){const F=v[best]; const al=F>=250?1:Math.max(0,Math.min(1,(254-v[i])/(254-F))); a=Math.round(255*(D[i]===1?Math.min(al,.75):al)); for(let k=0;k<3;k++)out[o+k]=d[4*best+k];} else a=D[i]===1?120:220;}
    out[o+3]=a;
    if(lift&&ch[i]<26){const l=(out[o]+out[o+1]+out[o+2])/3; if(l<150){const nl=62+l*(88/150), k=nl/Math.max(l,1); for(let z=0;z<3;z++)out[o+z]=Math.min(255,l<12?nl:out[o+z]*k);}}
  }
  id.data.set(out); g.putImageData(id,0,0);
  let x0=W,y0=W,x1=0,y1=0; for(let y=0;y<W;y++)for(let x=0;x<W;x++) if(out[4*(y*W+x)+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  return {c,box:[x0,y0,x1,y1]};
};
window.pair = async (frames, size) => {
  const r=[]; for(const f of frames) r.push(await window.cut(f.src,size,f.opt));
  const x0=Math.min(...r.map(k=>k.box[0])),y0=Math.min(...r.map(k=>k.box[1])),x1=Math.max(...r.map(k=>k.box[2])),y1=Math.max(...r.map(k=>k.box[3]));
  const s=Math.max(x1-x0,y1-y0)*1.05, X=(x0+x1)/2-s/2, Y=(y0+y1)/2-s/2;
  return r.map(({c})=>{const o=document.createElement('canvas');o.width=o.height=size;const g=o.getContext('2d');g.imageSmoothingQuality='high';const z=size/s;g.setTransform(z,0,0,z,-X*z,-Y*z);g.drawImage(c,0,0);return o.toDataURL('image/webp',.86);});
};
