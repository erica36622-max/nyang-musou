/* world.js — 공용 2.5D 픽셀 월드 엔진
   통합 배경판(480×270 · NEAREST) + 스프라이트 빌보드(실측 비율 1:1 · 이중 접지 그림자 · 젖은 바닥 반사 · 조명 틴팅) + 2D 이동기 + 입력 */
(function(){
'use strict';
const PX=window.PX;
/* 스프라이트 원본 실측 크기(px) — 비율 1:1 잠금 */
const SPR_SIZE={
  'assets/seongji-front.png':[44,128],
  'assets/walk0.png':[84,177], 'assets/walk1.png':[84,177], 'assets/walk2.png':[84,177], 'assets/walk3.png':[84,177],
  'assets/ghost-eoduk-v2.png':[84,146], 'assets/ghost-dalgyal.png':[46,128], 'assets/ghost-mul.png':[56,128], 'assets/ghost-jangsan.png':[146,150], 'assets/ghost-chwujun.png':[51,166],
  'assets/npc-mgk.png':[77,201], 'assets/npc-survivor.png':[90,206], 'assets/npc-streamer.png':[86,214], 'assets/npc-vip.png':[51,210],
  'assets/npc-shibuya-girl.png':[86,250], 'assets/npc-princess-girl-v2.png':[96,250]
};
/* 통합 배경판 480×270 기준 월드 좌표계: 1px = 11/270 월드 단위 (월드 폭 19.556 × 높이 11) */
const BG_W=480, BG_H=270, U=11/BG_H, WW=BG_W*U, WH=11.0;
function PX2X(px){ return px*U; }
function PX2Y(py){ return (BG_H-py)*U; }
const texCache={}, imgCache={};
/* ================= 픽셀 텍스처 ================= */
function canvasTex(key,w,h,draw,repeat){
  if(key && texCache[key]) return texCache[key];
  const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
  draw(x,w,h);
  const t=new THREE.CanvasTexture(c); t.magFilter=THREE.NearestFilter; t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; t.colorSpace=THREE.SRGBColorSpace;
  if(repeat){ t.wrapS=THREE.RepeatWrapping; t.wrapT=THREE.RepeatWrapping; }
  if(key) texCache[key]=t;
  return t;
}
function imgTex(url){
  if(imgCache[url]) return imgCache[url];
  const img=new Image(); const t=new THREE.Texture(img);
  img.onload=()=>{ t.needsUpdate=true; }; img.onerror=()=>{};
  img.src=url; t.magFilter=THREE.NearestFilter; t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=THREE.ClampToEdgeWrapping; t.wrapT=THREE.ClampToEdgeWrapping;
  t.userData={img}; imgCache[url]=t; return t;
}
function repTex(tex,rx,ry){
  const k=(tex.uuid||'t')+'|'+rx.toFixed(2)+'|'+ry.toFixed(2);
  if(texCache[k]) return texCache[k];
  const t=tex.clone(); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(Math.max(0.25,rx),Math.max(0.25,ry)); t.needsUpdate=true; texCache[k]=t; return t;
}
function textTex(text,opt){
  opt=opt||{}; const w=opt.w||128,h=opt.h||32; const c=document.createElement('canvas'); c.width=w;c.height=h; const x=c.getContext('2d');
  x.imageSmoothingEnabled=false;
  if(opt.bg){x.fillStyle=opt.bg;x.fillRect(0,0,w,h);}
  if(opt.border){x.strokeStyle=opt.border;x.lineWidth=opt.bw||2;x.strokeRect(1,1,w-2,h-2);}
  x.font=(opt.bold?'bold ':'')+(opt.size||16)+'px '+(opt.font||'Galmuri11, sans-serif'); x.textAlign=opt.align||'center'; x.textBaseline='middle';
  if(opt.glow){x.shadowColor=opt.glow; x.shadowBlur=opt.glowBlur||6;}
  x.fillStyle=opt.color||'#ffffff'; x.fillText(text, opt.align==='left'?4:w/2, h/2+1);
  const t=new THREE.CanvasTexture(c); t.magFilter=THREE.NearestFilter; t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; t.colorSpace=THREE.SRGBColorSpace; return t;
}
/* 원형 글로우 (가산 합성) */
function glowTex(key,rgb){
  return canvasTex('glow_'+(key||'w'),48,48,(x,w,h)=>{
    const g=x.createRadialGradient(24,24,1,24,24,24);
    const c=rgb||'255,255,255';
    g.addColorStop(0,'rgba('+c+',0.95)'); g.addColorStop(0.35,'rgba('+c+',0.5)'); g.addColorStop(1,'rgba('+c+',0)');
    x.fillStyle=g; x.fillRect(0,0,w,h);
  });
}
/* 손전등 빔 (오른쪽으로 퍼지는 원뿔 그라디언트) */
function beamTex(){
  return canvasTex('beam',64,32,(x,w,h)=>{
    const img=x.createImageData(w,h);
    for(let yy=0;yy<h;yy++) for(let xx=0;xx<w;xx++){
      const u=xx/(w-1), v=Math.abs((yy/(h-1))*2-1);
      const a=Math.pow(1-u,1.25)*Math.pow(1-v,1.6)*0.95;
      const i=(yy*w+xx)*4; img.data[i]=255; img.data[i+1]=243; img.data[i+2]=205; img.data[i+3]=Math.round(a*255);
    }
    x.putImageData(img,0,0);
  });
}
/* 접지 그림자 (바깥 넓은 그림자 / 속 진한 그림자) — 이중 접지 */
function shadowTex(kind){
  return canvasTex('sh_'+kind,48,24,(x,w,h)=>{
    x.clearRect(0,0,w,h);
    if(kind==='out'){ x.fillStyle='rgba(0,0,0,0.28)'; x.beginPath(); x.ellipse(24,12,23,10,0,0,7); x.fill(); x.fillStyle='rgba(0,0,0,0.16)'; x.beginPath(); x.ellipse(24,12,17,7,0,0,7); x.fill(); }
    else { x.fillStyle='rgba(0,0,0,0.60)'; x.beginPath(); x.ellipse(24,12,14,5.5,0,0,7); x.fill(); }
  });
}
/* 부적 종이 (세로) */
function talismanTex(key,ch){
  return canvasTex('tali_'+(key||'a'),12,28,(x,w,h)=>{
    x.fillStyle='#bfae86'; x.fillRect(0,0,w,h); x.fillStyle='#8a7853'; x.fillRect(0,0,w,1); x.fillRect(0,h-1,w,1); x.fillRect(0,0,1,h); x.fillRect(w-1,0,1,h);
    x.fillStyle=ch||'#8f3232';
    x.fillRect(3,4,6,2); x.fillRect(5,4,2,18); x.fillRect(2,10,8,1); x.fillRect(2,16,8,2); x.fillRect(4,20,4,1);
  });
}
/* 봉인문 원판 문양 (원형 룬) */
function runeTex(open){
  return canvasTex('rune_'+(open?'o':'c'),64,64,(x,w,h)=>{
    x.clearRect(0,0,w,h);
    x.fillStyle=open?'#1c3338':'#132124'; x.beginPath(); x.arc(32,32,31,0,7); x.fill();
    x.strokeStyle=open?'#8fd8cc':'#2e4a4e'; x.lineWidth=1;
    for(let r=10;r<31;r+=5){ x.beginPath(); x.arc(32,32,r,0,7); x.stroke(); }
    for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; const c=Math.cos(a), s=Math.sin(a); x.fillStyle=open?'#8fd8cc':'#527277'; x.fillRect(Math.round(32+c*26)-1,Math.round(32+s*26)-1,2,2); }
    const col=open?'#d9b678':'#8f3232';
    for(let i=0;i<4;i++){ const a=i/4*Math.PI*2+0.6; const px=Math.round(32+Math.cos(a)*17), py=Math.round(32+Math.sin(a)*17); x.fillStyle=col; x.fillRect(px-3,py-2,6,1); x.fillRect(px,py-2,1,5); x.fillRect(px-3,py+2,6,1); }
    x.fillStyle=open?'#d0f4ea':'#b3544a'; x.fillRect(30,30,4,4); x.fillRect(28,31,8,2); x.fillRect(31,28,2,8);
  });
}
/* 빗줄기 (투명 배경 + 사선 가는 줄기) */
function rainTex(){
  return canvasTex('rain',32,64,(x,w,h)=>{
    x.clearRect(0,0,w,h);
    for(let i=0;i<26;i++){ const xx=(i*11+3)%32, yy=(i*23+5)%60; const len=3+(i%4)*2; x.fillStyle='rgba(190,225,235,'+(0.22+(i%3)*0.14)+')'; x.fillRect(xx,yy,1,len); x.fillRect(xx+(i%2),yy+1,1,len-1); }
  },true);
}
function shade(hex,k){
  const r=Math.min(255,Math.round(((hex>>16)&255)*k)), g=Math.min(255,Math.round(((hex>>8)&255)*k)), b=Math.min(255,Math.round((hex&255)*k));
  return (r<<16)|(g<<8)|b;
}
function plane(w,h,tex,x,y,z,opt){
  opt=opt||{}; const mat=new THREE.MeshBasicMaterial({map:tex||null,transparent:!!opt.transparent,alphaTest:opt.alphaTest||0,depthWrite:opt.depthWrite!==false,side:opt.side||THREE.FrontSide,color:opt.color!==undefined?opt.color:0xffffff,blending:opt.additive?THREE.AdditiveBlending:THREE.NormalBlending});
  if(opt.fog!==undefined) mat.fog=opt.fog;
  if(opt.opacity!==undefined) mat.opacity=opt.opacity;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h), mat); m.position.set(x,y,z); if(opt.ry)m.rotation.y=opt.ry; if(opt.rz)m.rotation.z=opt.rz; if(opt.rx)m.rotation.x=opt.rx; if(opt.order!=null)m.renderOrder=opt.order;
  return m;
}
/* 통합 배경판 (480×270 · NEAREST · 꽉 채우기) */
function bgPlane(url){
  const t=imgTex(url);
  const mat=new THREE.MeshBasicMaterial({map:t,fog:false,depthWrite:false});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(WW,WH),mat); m.position.set(WW/2,WH/2,-0.5); m.renderOrder=-10;
  return m;
}

/* ================= 스프라이트 빌보드 ================= */
function attachShadows(group,w,op){
  const out=plane(w*2.0,w*0.74,shadowTex('out'),0,0.10,0.05,{transparent:true,depthWrite:false}); out.material.opacity=op||1; out.renderOrder=1;
  const inn=plane(w*1.18,w*0.42,shadowTex('in'),0,0.07,0.06,{transparent:true,depthWrite:false}); inn.material.opacity=op||1; inn.renderOrder=2;
  group.add(out); group.add(inn);
  return {out:out,inn:inn};
}
/* 젖은 바닥 반사 (scaleY(-0.55) · opacity 낮게) */
function attachRefl(group,mat,w,h,op){
  const refl=new THREE.Mesh(new THREE.PlaneGeometry(w,h*0.55), new THREE.MeshBasicMaterial({map:mat.map,transparent:true,opacity:op||0.16,depthWrite:false,depthTest:false,color:mat.color.getHex()}));
  refl.scale.y=-1; refl.position.y=-(h*0.55)/2+0.02; refl.renderOrder=2;
  group.add(refl);
  return refl;
}
function makeSprite(url,worldH,opt){
  opt=opt||{};
  const sz=SPR_SIZE[url]||[64,128]; const w=worldH*sz[0]/sz[1];
  const root=new THREE.Group();
  const tex0=imgTex(url);
  const mat=new THREE.MeshLambertMaterial({map:tex0,transparent:true,alphaTest:0.25,side:THREE.DoubleSide,color:opt.tint!==undefined?opt.tint:0xffffff,fog:true,emissive:0xffffff,emissiveMap:tex0,emissiveIntensity:opt.emi!==undefined?opt.emi:0.13});
  const planeM=new THREE.Mesh(new THREE.PlaneGeometry(w,worldH),mat); planeM.position.y=worldH/2;
  root.add(planeM);
  const sh=attachShadows(root,w,opt.shOp);
  const refl=opt.noRefl?null:attachRefl(root,mat,w,worldH,opt.reflOp);
  const o={root:root,plane:planeM,mat:mat,w:w,h:worldH,shadows:sh,refl:refl,flip:1,url:url,h0:worldH,
    setFlip(f){ o.flip=f?-1:1; planeM.scale.x=o.flip; if(refl) refl.scale.x=o.flip; },
    setTint(c){ mat.color.setHex(c); if(refl) refl.material.color.setHex(c); },
    setPos(x,y,z){ root.position.set(x,y,z||0); },
    dispose(){ root.traverse(n=>{ if(n.geometry)n.geometry.dispose(); if(n.material&&n.material!==mat)n.material.dispose(); }); mat.dispose(); }
  };
  return o;
}
function matrixTex(spr){
  return canvasTex('mx_'+spr.w+'x'+spr.h+'_'+(spr._k||(spr.map&&spr.map[0]&&spr.map[0].slice(0,4))||''),spr.w,spr.h,(x)=>{ PX.drawSpr(x,spr,0,0,1); });
}
function makeMatrixSprite(spr,worldH,opt){
  opt=opt||{};
  const w=worldH*spr.w/spr.h;
  const root=new THREE.Group();
  const tex0=matrixTex(spr);
  const mat=new THREE.MeshLambertMaterial({map:tex0,transparent:true,alphaTest:0.25,side:THREE.DoubleSide,color:opt.tint!==undefined?opt.tint:0xffffff,fog:true,emissive:0xffffff,emissiveMap:tex0,emissiveIntensity:opt.emi!==undefined?opt.emi:0.13});
  const planeM=new THREE.Mesh(new THREE.PlaneGeometry(w,worldH),mat); planeM.position.y=worldH/2;
  root.add(planeM);
  const sh=attachShadows(root,w,opt.shOp);
  const refl=opt.noRefl?null:attachRefl(root,mat,w,worldH,opt.reflOp);
  const o={root:root,plane:planeM,mat:mat,w:w,h:worldH,shadows:sh,refl:refl,flip:1,
    setFlip(f){ o.flip=f?-1:1; planeM.scale.x=o.flip; if(refl) refl.scale.x=o.flip; },
    setTint(c){ mat.color.setHex(c); if(refl) refl.material.color.setHex(c); },
    setPos(x,y,z){ root.position.set(x,y,z||0); },
    dispose(){ root.traverse(n=>{ if(n.geometry)n.geometry.dispose(); }); mat.dispose(); }
  };
  return o;
}
/* 4프레임 걷기 애니메이션 스프라이트 */
function makeAnimSprite(urls, worldH, opt){
  opt=opt||{};
  const sizes=urls.map(u=>SPR_SIZE[u]||[64,128]);
  const widths=sizes.map(s=>worldH*s[0]/s[1]);
  const root=new THREE.Group();
  const texs=urls.map(u=>imgTex(u));
  const mat=new THREE.MeshLambertMaterial({map:texs[0],transparent:true,alphaTest:0.25,side:THREE.DoubleSide,color:opt.tint!==undefined?opt.tint:0xffffff,fog:true,emissive:0xffffff,emissiveMap:texs[0],emissiveIntensity:opt.emi!==undefined?opt.emi:0.13});
  const geos=widths.map(w=>new THREE.PlaneGeometry(w,worldH));
  const planeM=new THREE.Mesh(geos[0],mat); planeM.position.y=worldH/2; root.add(planeM);
  const sh=attachShadows(root, widths[0]*0.6, opt.shOp);
  const refl=new THREE.Mesh(new THREE.PlaneGeometry(1,worldH),new THREE.MeshBasicMaterial({map:texs[0],transparent:true,opacity:opt.reflOp||0.16,depthWrite:false,depthTest:false,color:mat.color.getHex()}));
  refl.scale.set(widths[0],-0.55,1); refl.position.y=-worldH*0.55/2+0.02; refl.renderOrder=2; root.add(refl);
  const o={root:root,plane:planeM,mat:mat,refl:refl,shadows:sh,w:widths[0],h:worldH,flip:1,frame:0,n:urls.length,
    setFrame(i){ i=((i%urls.length)+urls.length)%urls.length; if(i===o.frame) return; o.frame=i; planeM.geometry=geos[i]; o.w=widths[i]; mat.map=texs[i]; mat.emissiveMap=texs[i]; mat.needsUpdate=true; refl.material.map=texs[i]; refl.material.needsUpdate=true; refl.scale.x=o.flip*o.w; },
    setFlip(f){ o.flip=f?-1:1; planeM.scale.x=o.flip; refl.scale.x=o.flip*o.w; },
    setTint(c){ mat.color.setHex(c); refl.material.color.setHex(c); },
    setPos(x,y,z){ root.position.set(x,y,z||0); },
    dispose(){ root.traverse(n=>{ if(n.geometry)n.geometry.dispose(); }); geos.forEach(g=>g.dispose()); mat.dispose(); }
  };
  return o;
}

/* ================= 카메라 ================= */
/* 통합 배경 480×270 (WW×WH)을 "꽉 채우는" 시야: 16:9 이상이면 세로를 잘라내고, 좁으면 가로를 스크롤 */
function camFit(aspect){
  const base=16/9;
  if(aspect>=base){ return {visW:WW, visH:WW/aspect}; }
  return {visH:WH, visW:WH*aspect};
}
function visHFor(aspect){ return camFit(aspect).visH; }
function camDist(fov,visH){ return (visH/2)/Math.tan((fov/2)*Math.PI/180); }

/* ================= 2D 횡스크롤 이동기 ================= */
/* stairs[i] = {x0,x1,y0,y1, gate?:'up'} — gate:'up' 램프는 저단(낮은 쪽)에서 위 입력(W)으로만 올라탄다 (스위치백 계단용) */
function createMover(cfg){
  const ST0=cfg.stepUp||0.95; const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rampY=(s,x)=>{ const t=(x-s.x0)/(s.x1-s.x0); return s.y0+(s.y1-s.y0)*Math.max(0,Math.min(1,t)); };
  const M={x:cfg.x||0,y:cfg.y||0,dir:1,moving:false,dropping:false,dropTo:0,onRamp:null,onLadder:null,rampY:rampY,
    platforms:cfg.platforms||[], stairs:cfg.stairs||[], ladders:cfg.ladders||[], blockers:cfg.blockers||[], stepUp:ST0, minX:cfg.minX, maxX:cfg.maxX,
    reset(x,y){ M.x=x; M.y=y; M.dropping=false; M.moving=false; M.onRamp=null; M.onLadder=null; }};
  function rampAt(x,y,inY){
    for(const s of M.stairs){
      const lo=Math.min(s.x0,s.x1), hi=Math.max(s.x0,s.x1);
      if(x>=lo-0.1 && x<=hi+0.1){
        const yy=rampY(s,Math.max(lo,Math.min(hi,x)));
        if(Math.abs(y-yy)<=0.42){
          if(s.gate==='up' && M.onRamp!==s){
            const lowY=Math.min(s.y0,s.y1);
            if(Math.abs(y-lowY)<0.8 && !(inY>0.25)) continue;
          }
          return s;
        }
      }
    }
    return null;
  }
  function support(x,y){
    let best=null; const ST=M.stepUp||0.95;
    for(const p of M.platforms){ if(x>=p.x0 && x<=p.x1){ const d=p.y-y; if(d>=-0.42 && d<=ST){ if(best===null||Math.abs(d)<Math.abs(best-y)) best=p.y; } } }
    return best;
  }
  function below(x,y){ let best=null; for(const p of M.platforms){ if(x>=p.x0&&x<=p.x1&&p.y<y-0.05){ if(best===null||p.y>best) best=p.y; } } return best; }
  function blocked(x,y){
    for(const b of M.blockers){ if(x>b.x0 && x<b.x1 && y+1.6>b.y0 && y+0.1<b.y1) return true; }
    return false;
  }
  M.step=function(dt,inX,inY,speed){
    M.moving=false;
    if(M.dropping){ M.y-=7.5*dt; if(M.y<=M.dropTo){ M.y=M.dropTo; M.dropping=false; } return; }
    /* 사다리(수직 이동) */
    if(M.onLadder){
      const l=M.onLadder; const lo=Math.min(l.y0,l.y1), hi=Math.max(l.y0,l.y1);
      const atEnd=Math.abs(M.y-lo)<0.06||Math.abs(M.y-hi)<0.06;
      const p=support(M.x,M.y);
      if(atEnd && p!==null && Math.abs(p-M.y)<0.35 && (Math.abs(inY)<=0.25 || (inY>0&&M.y>=hi-0.001) || (inY<0&&M.y<=lo+0.001))){
        M.y=p; M.onLadder=null;
      } else {
        if(Math.abs(inY)>0.25){ M.y=clamp(M.y+Math.sign(inY)*speed*0.8*dt, lo, hi); M.moving=true; if(inX!==0) M.dir=Math.sign(inX); }
        M.x += (l.x-M.x)*Math.min(1,dt*12);
        if(inX!==0) M.dir=Math.sign(inX);
        return;
      }
    }
    if(Math.abs(inY)>0.25){
      for(const l of M.ladders){
        const lo=Math.min(l.y0,l.y1), hi=Math.max(l.y0,l.y1);
        if(Math.abs(M.x-l.x)<=(l.w||0.45) && M.y>=lo-0.4 && M.y<=hi+0.4 && ((M.y<=lo+0.25 && inY>0) || (M.y>=hi-0.25 && inY<0))){
          M.onLadder=l; M.dropping=false; M.y=clamp(M.y+Math.sign(inY)*speed*0.8*dt, lo, hi); M.moving=true; if(inX!==0) M.dir=Math.sign(inX);
          return;
        }
      }
    }
    const s=rampAt(M.x,M.y,inY);
    if(s){
      M.onRamp=s;
      const lo=Math.min(s.x0,s.x1), hi=Math.max(s.x0,s.x1);
      const upDir=Math.sign(s.y1-s.y0)||1;
      if(Math.abs(inY)>0.25){
        const nx=Math.max(lo,Math.min(hi,M.x+upDir*Math.sign(inY)*speed*0.82*dt));
        M.x=nx; M.y=rampY(s,nx); M.moving=true; if(inX!==0) M.dir=Math.sign(inX);
        return;
      }
      if(Math.abs(inX)>0.05){
        const dir=Math.sign(inX); M.dir=dir;
        const nx=Math.max(M.minX,Math.min(M.maxX,M.x+dir*speed*dt));
        M.x=nx; M.y=rampY(s,Math.max(lo,Math.min(hi,nx))); M.moving=true;
        return;
      }
      return;
    }
    M.onRamp=null;
    if(Math.abs(inX)>0.05){
      const dir=Math.sign(inX); M.dir=dir;
      const nx=Math.max(M.minX,Math.min(M.maxX,M.x+dir*speed*dt));
      if(!blocked(nx,M.y)){
        const sup=support(nx,M.y);
        if(sup!==null){ M.x=nx; M.y=sup; M.moving=true; }
        else { const tgt=below(nx,M.y); if(tgt!==null){ M.x=nx; M.moving=true; M.dropping=true; M.dropTo=tgt; } }
      }
    }
    if(Math.abs(inY)>0.25){
      const ST=M.stepUp||0.95;
      if(inY>0){
        let up=null; for(const p of M.platforms){ if(M.x>=p.x0&&M.x<=p.x1){ const d=p.y-M.y; if(d>0.05&&d<=ST){ if(up===null||p.y<up) up=p.y; } } }
        if(up!==null){ M.y=up; M.moving=true; }
      } else {
        let dn=null; for(const p of M.platforms){ if(M.x>=p.x0&&M.x<=p.x1){ const d=p.y-M.y; if(d<-0.05&&d>=-1.25){ if(dn===null||p.y>dn) dn=p.y; } } }
        if(dn!==null){ M.y=dn; M.moving=true; }
      }
    }
  };
  return M;
}

/* ================= 입력 (키보드 + 터치 조이스틱) ================= */
const Input={
  jx:0, jy:0, keys:{}, handlers:[],
  ax(){ const k=((Input.keys['d']||Input.keys['arrowright'])?1:0)-((Input.keys['a']||Input.keys['arrowleft'])?1:0); return Math.max(-1,Math.min(1,Input.jx+k)); },
  ay(){ const k=((Input.keys['w']||Input.keys['arrowup'])?1:0)-((Input.keys['s']||Input.keys['arrowdown'])?1:0); return Math.max(-1,Math.min(1,Input.jy+k)); },
  sprint(){ return !!Input.keys['shift']; },
  onKey(fn){ Input.handlers.push(fn); }
};
function attachJoystick(){
  const zone=document.getElementById('joyZone'), joy=document.getElementById('joy'), knob=document.getElementById('joyKnob');
  if(!zone||!joy||!knob) return;
  let id=null, ox=0, oy=0; const R=34;
  const place=(px,py)=>{ const zr=zone.getBoundingClientRect(); joy.style.left=(px-zr.left-48)+'px'; joy.style.top=(py-zr.top-48)+'px'; };
  const setKnob=(dx,dy)=>{ knob.style.transform='translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px))'; };
  const down=e=>{ if(id!==null) return; id=e.pointerId; ox=e.clientX; oy=e.clientY; try{zone.setPointerCapture(id);}catch(_){}; joy.classList.add('on'); place(ox,oy); setKnob(0,0); e.preventDefault(); };
  const move=e=>{ if(e.pointerId!==id) return; let dx=e.clientX-ox, dy=e.clientY-oy; const m=Math.hypot(dx,dy)||1; if(m>R){ dx=dx/m*R; dy=dy/m*R; } setKnob(dx,dy); Input.jx=dx/R; Input.jy=-dy/R; e.preventDefault(); };
  const up=e=>{ if(e.pointerId!==id) return; id=null; Input.jx=0; Input.jy=0; setKnob(0,0); joy.classList.remove('on'); joy.style.left=''; joy.style.top=''; };
  zone.addEventListener('pointerdown',down); zone.addEventListener('pointermove',move); zone.addEventListener('pointerup',up); zone.addEventListener('pointercancel',up);
  window.addEventListener('keydown',e=>{
    const k=e.key.length===1?e.key.toLowerCase():e.key.toLowerCase();
    if(['arrowleft','arrowright','arrowup','arrowdown',' '].indexOf(k)>=0 && document.body.dataset.mode && document.body.dataset.mode!=='panel') e.preventDefault();
    if(!Input.keys[k]) Input.handlers.forEach(f=>{ try{f(k,true,e);}catch(_){} });
    Input.keys[k]=true;
  });
  window.addEventListener('keyup',e=>{ const k=e.key.length===1?e.key.toLowerCase():e.key.toLowerCase(); Input.keys[k]=false; Input.handlers.forEach(f=>{ try{f(k,false,e);}catch(_){} }); });
  window.addEventListener('blur',()=>{ Input.keys={}; Input.jx=0; Input.jy=0; });
}
/* 하단 중앙 상호작용 알약 */
const Prompt={text:null,
  set(t){ if(t===Prompt.text) return; Prompt.text=t; const el=document.getElementById('interactPill'); if(!el) return; if(t){ document.getElementById('ipTxt').textContent=t; el.classList.add('show'); } else el.classList.remove('show'); }
};
/* 황동 부적 계기판: 12칸 세그먼트 게이지 */
const Gauge={
  built:false, segs:[],
  build(){ if(Gauge.built) return; const g=document.getElementById('gSegs'); if(!g) return; let h='';
    for(let i=0;i<12;i++){ const a=-90+i*30; h+='<rect x="39.6" y="4.6" width="4.8" height="8" rx="0.8" transform="rotate('+a+' 42 42)"/>'; }
    g.innerHTML=h; Gauge.segs=Array.prototype.slice.call(g.querySelectorAll('rect')); Gauge.built=true; },
  set(ratio, low, num, label){
    Gauge.build();
    const on=Math.max(0,Math.min(12,Math.ceil(ratio*12)));
    Gauge.segs.forEach((r,i)=>{ r.classList.toggle('off', i>=on); });
    const d=document.getElementById('gaugeDial'); if(d) d.classList.toggle('low', !!low);
    const n=document.getElementById('gNum'); if(n && String(n.textContent)!==String(num)) n.textContent=num;
    const l=document.getElementById('gLbl'); if(l && label && l.textContent!==label) l.textContent=label;
  }
};
function setMode(m){ document.body.dataset.mode=m; if(m==='panel') Prompt.set(null); const j=document.getElementById('joyZone'); if(j) j.style.display=(m==='day')?'block':(m==='night-run'?'block':'none'); }

window.G3={U:U,WW:WW,WH:WH,BG_W:BG_W,BG_H:BG_H,PX:X=>X,PX2X:PX2X,PX2Y:PX2Y,SPR_SIZE:SPR_SIZE,Input:Input,Prompt:Prompt,
  canvasTex:canvasTex,imgTex:imgTex,repTex:repTex,textTex:textTex,glowTex:glowTex,beamTex:beamTex,shadowTex:shadowTex,
  talismanTex:talismanTex,runeTex:runeTex,rainTex:rainTex,shade:shade,
  plane:plane,bgPlane:bgPlane,makeSprite:makeSprite,makeMatrixSprite:makeMatrixSprite,makeAnimSprite:makeAnimSprite,attachShadows:attachShadows,
  camFit:camFit,visHFor:visHFor,camDist:camDist,createMover:createMover,attachJoystick:attachJoystick,setMode:setMode,Gauge:Gauge
};
})();
