/* day3d.js — 낮 복덕방: 통합 배경판(bg-day-bokdeokbang-grid.png · 480×270 · NEAREST) 위 좌표 정밀 2.5D
   좌→우: 왼쪽 골목(빗줄기·등롱) → 유리문 입구 → 진열대(게시판) · 책상/카운터(문경관·정화수) → 오른쪽 붉은 커튼 지하 계단
   캐릭터 이중 접지 그림자 · 젖은 바닥 반사 · 조명 틴팅 · 등롱/백열등 깜빡임 · 부유 먼지 */
(function(){
'use strict';
const A=window.LSAPP, PX=window.PX, G=A.G, SND=A.SND, GOODMAP=A.GOODMAP, G3=window.G3;
const U=G3.U, X=G3.PX2X, Y=G3.PX2Y, WW=G3.WW, WH=G3.WH;
const BG_W=G3.BG_W, BG_H=G3.BG_H;
/* --- 배경 그림 실측 좌표(px) → 월드 좌표 --- */
const PY_ALLEY=252, PY_SHOP=240;                 // 바닥선(골목 / 상점)
const Y_ALLEY=Y(PY_ALLEY), Y_SHOP=Y(PY_SHOP);
const PX_DOOR_L=165, PX_DOOR_R=170;              // 문턱(단차) 좌표
const PX_MGK=368, PX_PURIFY=265, PX_STAIRS=452, PX_BOARD=315, PY_BOARD=128;
const PX_LANTERNS=[[74,130],[109,135],[123,107],[145,110]];
const PX_LAMPS=[[261,92],[368,92]];
const PX_CURTAIN=[445,96];
const SPOTS=[278,296,314,332];                   // 손님 대기 좌표(px)
const D={
  active:false, mounted:false, phase:'idle', t:0, timeLeft:0, last:0,
  px:X(252), py:Y_SHOP, dir:1, walk:0, moving:false,
  held:null, selSlot:-1, custs:[], session:null, spawnT:0, tickT:0,
  stamina:100, sprinting:false, shake:0, nearInter:null, nearCust:null,
  camX:0, camY:5.5, visH:11, visW:19.556, aspect:16/9,
  flickT:0, flickNext:2.4, motes:[], animT:0, floats:[], splats:[], ripples:[]
};
let renderer,scene,camera,canvas,mover,fxGroup,playerSpr,heldMesh=null,heldTexCache={};
const CL={slots:[],mgk:null};
let bgMesh=null, rainA=null, rainB=null, glows=[], lampGlow=[], curtains=[], spans=null, resizePending=true;
const claw={w:0,h:0};
const CTYPE={
  survivor:{name:'생존자',url:'assets/npc-survivor.png',h:2.02,tint:0xc4cdc6,fame:1,len:26,weight:34,goods:['curtain','water','mat','vase','plaque']},
  streamer:{name:'스트리머',url:'assets/npc-streamer.png',h:2.12,tint:0xc4cdc6,fame:2,len:24,weight:22,goods:['device','speaker','frame','neon']},
  exorcist:{name:'퇴마사',url:'assets/npc-vip.png',h:2.08,tint:0xbfc8c4,fame:2,len:26,weight:16,goods:['plaque','neon','bandage','bell']},
  shibuya:{name:'시부야 걸',url:'assets/npc-shibuya-girl.png',h:2.12,tint:0xd0d6ce,fame:3,len:25,weight:14,goods:['vase','water','frame','device','neon'],special:'특별 의뢰인'},
  princess:{name:'공주',url:'assets/npc-princess-girl-v2.png',h:2.08,tint:0xd4d4ca,fame:4,len:30,weight:10,goods:['relic','bell','neon','plaque','frame'],special:'VIP 고액 의뢰인'}
};
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function snd(n){ try{ SND.sfx(n); }catch(e){} }
function setTxt(id,v){ const el=document.getElementById(id); if(el && el.textContent!==String(v)) el.textContent=v; }
function goodsTex(id){ return PX.itemTex(id||'curtain',32); }
function flt(txt,x,y,color,size){
  const tex=G3.textTex(txt,{w:256,h:32,size:size||16,color:color||'#d9b678',bold:true});
  const m=G3.plane(Math.min(4.2,0.3*Math.max(6,txt.length)),0.55,tex,x,y,0.75,{transparent:true,depthWrite:false});
  fxGroup.add(m); D.floats=D.floats||[]; D.floats.push({m:m,t:0,life:1.0,vy:1.0});
}
function burst(x,y,color,n){
  n=n||10;
  for(let i=0;i<n;i++){
    const m=G3.plane(0.09,0.09,G3.glowTex('b',((color>>16)&255)+','+((color>>8)&255)+','+(color&255)),0,0,0,{transparent:true,additive:true,depthWrite:false});
    m.material.color.setHex(color); m.position.set(x,y,0.75); fxGroup.add(m);
    const a=Math.random()*6.283, s=1.2+Math.random()*2.2;
    D.splats=D.splats||[]; D.splats.push({m:m,vx:Math.cos(a)*s,vy:Math.sin(a)*s+1.2,t:0,life:0.5+Math.random()*0.3});
  }
}

/* ================= 상점 빌드 (통합 배경판 + 실시간 환경 레이어) ================= */
function buildShop(){
  scene.background=new THREE.Color(0x0a1417);
  /* --- 1판짜리 통합 배경 (NEAREST · 칼각) --- */
  bgMesh=G3.bgPlane('assets/bg-day-bokdeokbang-grid.png'); scene.add(bgMesh);

  /* --- 골목 빗줄기 (왼쪽 골목 + 유리문/창) --- */
  const rw=X(PX_DOOR_L+3);
  const rtA=G3.rainTex(); const tA=rtA.clone(); tA.wrapS=tA.wrapT=THREE.RepeatWrapping; tA.repeat.set(rw/1.3, (WH-Y_ALLEY+0.6)/2.6); tA.needsUpdate=true;
  rainA=G3.plane(rw, WH-Y_ALLEY+0.6, tA, rw/2, (WH-Y_ALLEY+0.6)/2+Y_ALLEY-0.3, 0.18, {transparent:true,depthWrite:false,opacity:0.62}); scene.add(rainA);
  const gl1=X(158), gl2=X(216);
  const tB=rtA.clone(); tB.wrapS=tB.wrapT=THREE.RepeatWrapping; tB.repeat.set((gl2-gl1)/1.25, 6.2/2.6); tB.needsUpdate=true;
  rainB=G3.plane(gl2-gl1, 6.2, tB, (gl1+gl2)/2, Y(60)-3.1, 0.22, {transparent:true,depthWrite:false,opacity:0.34}); scene.add(rainB);

  /* --- 등롱·백열등 은은한 깜빡임 글로우 --- */
  glows=[];
  PX_LANTERNS.forEach((c,i)=>{
    const g=G3.plane(2.3,2.3,G3.glowTex('lan','255,176,96'),X(c[0]),Y(c[1]),0.26,{transparent:true,additive:true,depthWrite:false});
    g.material.opacity=0.34; scene.add(g); glows.push({m:g,base:0.34,ph:i*1.7,amp:0.10,sp:5.2+i});
  });
  lampGlow=[];
  PX_LAMPS.forEach((c,i)=>{
    const g=G3.plane(3.6,3.6,G3.glowTex('lamp','255,226,170'),X(c[0]),Y(c[1])-0.35,0.24,{transparent:true,additive:true,depthWrite:false});
    g.material.opacity=0.30; scene.add(g); lampGlow.push({m:g,base:0.30,ph:i*2.3,amp:0.06,sp:7.5});
    const core=G3.plane(1.5,0.7,G3.glowTex('lampc','255,244,214'),X(c[0]),Y(c[1])+0.1,0.25,{transparent:true,additive:true,depthWrite:false});
    core.material.opacity=0.75; scene.add(core); lampGlow.push({m:core,base:0.75,ph:i*1.1,amp:0.10,sp:11});
  });
  /* 붉은 커튼(지하 계단) 은은한 붉은 숨결 */
  const cg=G3.plane(3.0,3.0,G3.glowTex('curt','190,80,62'),X(PX_CURTAIN[0]),Y(PX_CURTAIN[1]),0.24,{transparent:true,additive:true,depthWrite:false});
  cg.material.opacity=0.20; scene.add(cg); glows.push({m:cg,base:0.20,ph:0.7,amp:0.06,sp:2.2});

  /* --- 지하 계단 입구 표시(작은 붉은 화살·발광) --- */
  const stairMark=G3.plane(0.9,0.9,G3.canvasTex('stairMark',16,16,(x,w,h)=>{ x.clearRect(0,0,w,h); x.fillStyle='#d9b678'; x.fillRect(6,2,4,7); x.fillStyle='#8f3232'; x.fillRect(7,3,2,5); x.fillStyle='#d9b678'; x.fillRect(4,9,8,2); x.fillRect(6,11,4,2); }),X(PX_STAIRS),Y(214),0.3,{transparent:true,depthWrite:false});
  stairMark.material.opacity=0.85; scene.add(stairMark); D.stairMark=stairMark;

  /* --- 젖은 아스팔트 물웅덩이 잔물결 --- */
  D.ripples=[];
  const ringT=G3.canvasTex('pud',24,12,(x)=>{ x.clearRect(0,0,24,12); x.strokeStyle='rgba(180,225,230,0.9)'; x.lineWidth=1; x.beginPath(); x.ellipse(12,6,10,4.4,0,0,7); x.stroke(); });
  for(let i=0;i<7;i++){
    const px=22+Math.random()*140, py=250+Math.random()*16;
    const r=G3.plane(1.1,0.55,ringT,X(px),Y(py),0.2,{transparent:true,depthWrite:false});
    r.material.opacity=0; scene.add(r);
    D.ripples.push({m:r,ph:Math.random()*3,sp:0.55+Math.random()*0.5,x:X(px),y:Y(py)});
  }

  /* --- 부유 먼지(상점 내부) --- */
  D.motes=[];
  for(let i=0;i<28;i++){
    const m=G3.plane(0.10,0.10,G3.glowTex('moted','240,228,196'),0,0,0.6,{transparent:true,additive:true,depthWrite:false});
    m.material.opacity=0.42; m.position.set(X(230)+Math.random()*X(200), Y(205)+Math.random()*(Y(70)-Y(205)), 0.5+Math.random()*0.3);
    scene.add(m); D.motes.push({m:m,vx:(Math.random()-0.5)*0.18,vy:0.05+Math.random()*0.10,ph:Math.random()*6,base:0.30+Math.random()*0.22});
  }
  /* --- 조명 틴팅(스프라이트 Lambert에만 적용 · 배경은 Basic) --- */
  scene.add(new THREE.AmbientLight(0x9fb6b8,0.95));
  scene.add(new THREE.HemisphereLight(0xa8c4c4,0x2a3c3e,0.85));
  const warmShop=new THREE.PointLight(0xffdca6,2.6,9,1.6); warmShop.position.set(X(315),Y(110),2.2); scene.add(warmShop);
  const lampL=new THREE.PointLight(0xffe0b0,1.8,6,1.7); lampL.position.set(X(261),Y(95),1.8); scene.add(lampL);
  const lanternL=new THREE.PointLight(0xffb060,2.4,6.5,1.6); lanternL.position.set(X(110),Y(118),1.6); scene.add(lanternL);
  const alleyCool=new THREE.PointLight(0x8fb4c4,1.1,7,1.8); alleyCool.position.set(X(40),Y(150),1.8); scene.add(alleyCool);
  const curtainL=new THREE.PointLight(0xd0563e,1.4,5,1.8); curtainL.position.set(X(448),Y(105),1.6); scene.add(curtainL);
  const lampRed=new THREE.PointLight(0xc04848,0.8,4,1.8); lampRed.position.set(X(300),Y(190),1.4); scene.add(lampRed);
  D.lights={warmShop:warmShop,lampL:lampL,lanternL:lanternL,curtainL:curtainL};

  /* --- 문경관 (책상 옆 동업자 NPC) --- */
  const mgkSpr=G3.makeSprite('assets/npc-mgk.png',2.16,{tint:0xbcc8c4,reflOp:0.08,shOp:0.9}); mgkSpr.setPos(X(PX_MGK),Y_SHOP,0.32); mgkSpr.setFlip(true); scene.add(mgkSpr.root);
  CL.mgk={x:X(PX_MGK),y:Y_SHOP,spr:mgkSpr};

  /* --- 진열대 슬롯(게시판 위 도트 카드) --- */
  rebuildSlots(true);
  PX.onItemsReady(()=>{ try{ rebuildSlots(true); D.custs.forEach(c=>{ c.bStep=-1; if(c.tex) c.tex.dispose(); c.tex=drawBubble(c); c.bub.material.map=c.tex; c.bub.material.needsUpdate=true; }); }catch(e){} });
  heldMesh=G3.plane(0.95,0.95,null,0,0,0.9,{transparent:true,depthWrite:false}); heldMesh.visible=false; scene.add(heldMesh);
}
function slotX(i,n){ return X(PX_BOARD + (i-(n-1)/2)*17.5); }
const SLOT_Y=Y(PY_BOARD), SLOT_W=17*U, SLOT_H=44*U;
/* 픽셀 폰트 텍스트가 박스 밖으로 넘치지 않도록 실측 폭 기준으로 폰트 크기를 줄인다 */
function priceTxt(p){ p=Math.round(p); return p>=100000 ? Math.round(p/10000)+'만' : Math.round(p/1000)+'천'; }
function fitFont(x,text,maxW,size,bold){
  let s=size; const pre=bold?'bold ':'';
  x.font=pre+s+'px Galmuri11,sans-serif';
  while(s>6 && x.measureText(text).width>maxW){ s-=1; x.font=pre+s+'px Galmuri11,sans-serif'; }
  return s;
}
function drawSlotTex(i){
  const n=A.shelfSlots(); const id=G.slots[i]; const cnt=id?A.stockCount(id):0;
  const c=document.createElement('canvas'); c.width=34; c.height=88; const x=c.getContext('2d'); x.imageSmoothingEnabled=false;
  if(!id){
    x.fillStyle='rgba(10,20,22,0.55)'; x.fillRect(0,0,34,88);
    x.strokeStyle='#3f5a60'; x.setLineDash([3,3]); x.lineWidth=1.5; x.strokeRect(1.5,1.5,31,85); x.setLineDash([]);
    x.fillStyle='#6f8a8c'; x.textAlign='center'; x.textBaseline='middle'; fitFont(x,'빈칸',26,10,false); x.fillText('빈칸',17,44);
  } else {
    /* 못 박힌 종이 카드 */
    x.fillStyle='#0d1517'; x.fillRect(0,0,34,88);
    x.fillStyle= cnt>0 ? '#bfb696' : '#8a8270'; x.fillRect(1,1,32,86);
    x.fillStyle='#8a7853'; x.fillRect(1,1,32,2); x.fillRect(1,84,32,3); x.fillRect(1,1,2,86); x.fillRect(31,1,2,86);
    x.fillStyle='#8f3232'; x.fillRect(16,0,3,4); x.fillStyle='#d9b678'; x.fillRect(16,0,1,1);
    PX.drawItem(x,id||'curtain',1,5,32,32);
    if(cnt>0){
      x.fillStyle='#1a1614'; x.textAlign='left'; x.textBaseline='alphabetic'; const ct='x'+cnt; fitFont(x,ct,25,11,true); x.fillText(ct,4,66);
      const p=(G.stock[id]||[])[0]||GOODMAP[id].price; const pt=priceTxt(p); x.fillStyle='#5e2024'; x.textAlign='right'; fitFont(x,pt,25,10,false); x.fillText(pt,29,79);
    } else {
      x.fillStyle='rgba(94,32,36,0.86)'; x.fillRect(3,28,28,12);
      x.fillStyle='#e6d2c0'; x.textAlign='center'; x.textBaseline='alphabetic'; fitFont(x,'품절',24,10,false); x.fillText('품절',17,35);
      x.fillStyle='#1a1614'; fitFont(x,'x0',25,10,false); x.fillText('x0',17,72);
    }
  }
  if(D.selSlot===i){ x.strokeStyle='#d9b678'; x.lineWidth=2.5; x.strokeRect(1.2,1.2,31.6,85.6); }
  const t=new THREE.CanvasTexture(c); t.magFilter=THREE.NearestFilter; t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; t.colorSpace=THREE.SRGBColorSpace; return t;
}
function rebuildSlots(force){
  const n=A.shelfSlots();
  if(force || CL.slots.length!==n){
    CL.slots.forEach(s=>{ if(s.mesh.parent) s.mesh.parent.remove(s.mesh); s.tex.dispose(); });
    CL.slots=[];
    for(let i=0;i<n;i++){
      const tex=drawSlotTex(i);
      const m=G3.plane(SLOT_W,SLOT_H,tex,slotX(i,n),SLOT_Y,0.30,{transparent:true,depthWrite:false});
      scene.add(m); CL.slots.push({mesh:m,tex:tex,i:i});
    }
  } else {
    CL.slots.forEach((s,i)=>{ const nt=drawSlotTex(i); s.tex.dispose(); s.tex=nt; s.mesh.material.map=nt; s.mesh.material.needsUpdate=true; });
  }
}
function refreshSlots(){ rebuildSlots(false); updateHeldMesh(); }

/* ================= 손님 ================= */
function pickNeed(type){
  const t=CTYPE[type]; const av=t.goods.filter(id=>A.recipeUnlocked(GOODMAP[id]));
  if(!av.length) return 'curtain';
  const stocked=av.filter(id=>A.stockCount(id)>0);
  if(stocked.length && Math.random()<0.68) return stocked[Math.floor(Math.random()*stocked.length)];
  return av[Math.floor(Math.random()*av.length)];
}
function pickType(){ const keys=Object.keys(CTYPE); let tot=0; keys.forEach(k=>tot+=CTYPE[k].weight); let r=Math.random()*tot; for(const k of keys){ r-=CTYPE[k].weight; if(r<=0) return k; } return 'survivor'; }
function drawBubble(c){
  const w=100,h=56; const cv=document.createElement('canvas'); cv.width=w;cv.height=h; const x=cv.getContext('2d'); x.imageSmoothingEnabled=false;
  x.fillStyle='#0a1214'; x.fillRect(2,2,w-4,40); x.fillStyle='#132428'; x.fillRect(4,4,w-8,36);
  x.fillStyle='#0a1214'; x.fillRect(w/2-5,42,10,5); x.fillRect(w/2-3,47,6,4); x.fillRect(w/2-1,51,2,3);
  x.fillStyle='#d9b678'; x.fillRect(4,4,w-8,1); x.fillRect(4,4,1,36); x.fillRect(w-5,4,1,36);
  PX.drawItem(x,c.need,4,8,32,32);
  const TX=38, MAXTW=w-TX-5;   /* 텍스트 시작 x · 박스(내부 테두리 w-5) 안쪽 가용 폭 */
  const nameTxt=CTYPE[c.type].name;
  x.fillStyle='#e8f2ea'; x.textAlign='left'; x.textBaseline='middle'; fitFont(x,nameTxt,MAXTW,11,false); x.fillText(nameTxt,TX,15);
  const prTxt=priceTxt(GOODMAP[c.need].price);
  x.fillStyle='#d9b678'; fitFont(x,prTxt,MAXTW,11,false); x.fillText(prTxt,TX,29);
  if(c.tea){ x.fillStyle='#8fd8cc'; fitFont(x,'차+',MAXTW,9,false); x.fillText('차+',TX,39); }
  const r=Math.max(0,Math.min(1,c.patience/c.len)); const bw=w-16;
  x.fillStyle='#0a1214'; x.fillRect(8,45,bw,5);
  const low=r<0.3; x.fillStyle=low?((Math.floor(D.t*8)%2)?'#b3544a':'#e0a090'):'#527277';
  x.fillRect(9,46,Math.round((bw-2)*r),3);
  const t=new THREE.CanvasTexture(cv); t.magFilter=THREE.NearestFilter; t.minFilter=THREE.NearestFilter; t.generateMipmaps=false; t.colorSpace=THREE.SRGBColorSpace; return t;
}
function freeSpot(){ const used=D.custs.map(c=>c.spot); for(let i=0;i<SPOTS.length;i++) if(used.indexOf(i)<0) return i; return -1; }
function custY(x){ return x < X(PX_DOOR_L+2) ? Y_ALLEY : Y_SHOP; }
function addCustomer(type,need,spot,x0){
  const ct=CTYPE[type]; const sx=X(SPOTS[spot]); const startX=(x0!==undefined)?x0:X(-22);
  const spr=G3.makeSprite(ct.url,ct.h,{tint:ct.tint,reflOp:0.14}); spr.setPos(startX,custY(startX),0.30); scene.add(spr.root);
  const bub=G3.plane(1.50,0.84,null,0,0,0.62,{transparent:true,depthWrite:false}); scene.add(bub);
  const c={type:type,need:need,spot:spot,x:startX,y:custY(startX),patience:ct.len,len:ct.len,state:'enter',t:0,spr:spr,bub:bub,tea:false,bStep:-1,shake:0,blipT:0,hi:0};
  c.tex=drawBubble(c); bub.material.map=c.tex; bub.material.needsUpdate=true;
  D.custs.push(c); updateCustVisual(c); return c;
}
function removeCustomer(c){
  if(c.spr.root.parent) c.spr.root.parent.remove(c.spr.root); if(c.bub.parent) c.bub.parent.remove(c.bub); c.spr.dispose(); if(c.tex)c.tex.dispose();
  D.custs=D.custs.filter(k=>k!==c);
}
function updateCustVisual(c){
  c.spr.setPos(c.x,c.y,0.30);
  c.spr.plane.position.y=c.spr.h/2+(c.state==='happy'?Math.abs(Math.sin(c.t*9))*0.16:0)+Math.sin(D.t*2+c.x)*0.008;
  c.spr.plane.scale.y=1+0.012*Math.sin(D.t*2.3+c.x);
  c.spr.setFlip(c.dir<0);
  c.bub.position.set(c.x,c.y+c.spr.h+0.52,0.62);
  c.bub.visible=c.state!=='happy'&&c.state!=='angry';
}
function delivereFail(c,msg){ if(c){ c.patience=Math.max(2,c.patience-c.len*0.15); c.shake=0.4; } snd('deny'); A.toast(msg); }
function deliverTo(c){
  if(!c||c.state!=='wait') return;
  if(!D.held){ snd('tap'); A.toast(CTYPE[c.type].name+': 원하는 물건은 "'+GOODMAP[c.need].name+'"'); return; }
  if(D.held!==c.need){ delivereFail(c,'다른 물건이에요! 원하는 건 "'+GOODMAP[c.need].name+'"'); return; }
  const arr=G.stock[c.need]; const price=arr.length?arr.pop():GOODMAP[c.need].price; G.sv.stock(c.need);
  const tip=c.tea?1500:0;
  A.addMoney(price+tip); A.addFame(CTYPE[c.type].fame+(c.tea?1:0));
  if(D.session){ D.session.sales+=(price+tip); D.session.served++; D.session.tip+=tip; if(CTYPE[c.type].special) D.session.vip=(D.session.vip||0)+1; if(!D.session.top||price>D.session.topPrice){ D.session.top=GOODMAP[c.need].name; D.session.topPrice=price; } }
  c.state='happy'; c.t=0; D.held=null; D.selSlot=-1; heldMesh.visible=false;
  snd('stamp'); setTimeout(()=>snd('coin'),80);
  flt('+'+A.fmt(price+tip).replace('\u20a9',''),c.x,c.y+c.spr.h+0.55,'#d9b678',18);
  flt('쿵!',c.x-0.55,c.y+c.spr.h+0.1,'#b3544a',20);
  burst(c.x,c.y+c.spr.h+0.5,0xd9b678,14); D.shake=1; refreshSlots(); updateHud(true);
}
function kettleClick(){
  const cands=D.custs.filter(c=>c.state==='wait' && !c.tea);
  snd('collect');
  D.steamBurst=1.2;
  if(!cands.length){ A.toast('차를 기다리는 손님이 없다'); return; }
  const c=cands[0]; c.tea=true; c.patience=Math.min(c.len,c.patience+c.len*0.4); A.addFame(1);
  if(D.session) D.session.tea=(D.session.tea||0)+1;
  c.bStep=-1; c.tex.dispose(); c.tex=drawBubble(c); c.bub.material.map=c.tex; c.bub.material.needsUpdate=true;
  flt('차 +',c.x,c.y+c.spr.h+0.3,'#8fd8cc',14); A.toast(CTYPE[c.type].name+'에게 정화수 차를 따랐다 — 인내심 회복!');
}
function talkMgk(){
  snd('open');
  A.DLG.play([
    {who:'mgk',name:'문경관',port:'mgk',voice:'customer',text:'…왔나. 손님은 왼쪽 골목으로 들어와. 게시판에 걸린 물건을 집어 건네면 도장을 찍지.'},
    {who:'seongji',name:'유성지',port:'seongji',voice:'seongji',text:'정수기 옆에서 정화수도 우려 둘게요. 기다리다 지친 손님에겐 차 한 잔이 약이죠.'},
    {who:'mgk',name:'문경관',port:'mgk',voice:'customer',text:'오른쪽 붉은 커튼 아래 계단으로 내려가면 지하 제단이 있다. 시간이 지나면 재료가 고이지.'}
  ], null);
}

/* ================= 슬롯 집기 / 세션 ================= */
function slotClick(i){
  const id=G.slots[i];
  if(!id){ if(A.openShelfModal) A.openShelfModal(i); return; }
  if(A.stockCount(id)<=0){ snd('deny'); A.toast('품절! 공방(성지폰)에서 제작하세요'); return; }
  if(D.held===id && D.selSlot===i){ D.held=null; D.selSlot=-1; refreshSlots(); snd('tap'); A.toast('내려놓았다'); return; }
  D.held=id; D.selSlot=i; snd('pick'); refreshSlots();
  A.toast('"'+GOODMAP[id].name+'" 들었다 — 손님에게 건네자');
  updateHud(true);
}
function updateHeldMesh(){
  if(D.held){ heldMesh.visible=true; heldMesh.material.map=goodsTex(D.held); heldMesh.material.needsUpdate=true; }
  else heldMesh.visible=false;
}
function startSession(){
  if(D.phase==='live') return;
  D.phase='live'; D.timeLeft=180; D.session={sales:0,served:0,lost:0,top:null,topPrice:0,tip:0,tea:0,vip:0,fame0:G.fame};
  SND.resume(); snd('open'); snd('siren');
  const b=document.getElementById('cornerOpen'); if(b) b.classList.add('live');
  let rent=0; Object.keys(G.rooms).forEach(k=>{ const r=G.rooms[k]; if(r&&r.route&&A.ROUTEMAP[r.route].rent) rent+=A.ROUTEMAP[r.route].rent; });
  if(rent>0){ A.addMoney(rent); A.toast('월세 '+A.fmt(rent)+' 입금'); }
  D.spawnT=0.3; D.tickT=0;
  for(let k=0;k<2;k++){ const sl=freeSpot(); if(sl>=0){ const ty=pickType(); addCustomer(ty,pickNeed(ty),sl, k===0?X(-22):X(-48)); } }
  A.toast('OPEN! 3분 영업 시작 — 손님이 골목으로 들어온다',2200);
  updateHud(true);
}
function endSession(){
  if(D.phase!=='live') return;
  D.phase='done'; D.held=null; D.selSlot=-1; heldMesh.visible=false;
  D.custs.slice().forEach(c=>removeCustomer(c));
  const b=document.getElementById('cornerOpen'); if(b) b.classList.remove('live');
  const s=D.session; D.session=null;
  const flame=1+(s.served>=4?1:0)+(s.sales>=80000?1:0);
  G.stat.sales+=s.sales; G.stat.served+=s.served; G.stat.runs++; if(s.sales>G.stat.best) G.stat.best=s.sales; G.sv.stat();
  A.addFame(s.served>=3?2:0);
  D.phase='idle'; refreshSlots();
  updateHud(true);
  if(A.showReceipt) A.showReceipt(s,flame);
}

/* ================= 상호작용 ================= */
function nearSlot(){ let best=-1,bd=0.50; const n=A.shelfSlots(); for(let i=0;i<n;i++){ const d=Math.abs(slotX(i,n)-D.px); if(d<bd && Math.abs(D.py-Y_SHOP)<0.7){ bd=d; best=i; } } return best; }
function findInter(){
  if(!D.active) return null;
  const cands=[];
  for(const c of D.custs){ if(c.state!=='wait') continue; const d=Math.abs(c.x-D.px); if(d<1.7 && Math.abs(c.y-D.py)<1.2) cands.push({k:d/1.7,type:'cust',x:c.x,y:c.y,ref:c}); }
  const n=A.shelfSlots();
  for(let i=0;i<n;i++){ const d=Math.abs(slotX(i,n)-D.px); if(d<0.50 && Math.abs(D.py-Y_SHOP)<0.7) cands.push({k:d/0.50*1.05,type:'slot',x:slotX(i,n),y:SLOT_Y,ref:i}); }
  { const d=Math.abs(D.px-X(PX_PURIFY)); if(d<0.60 && Math.abs(D.py-Y_SHOP)<0.8) cands.push({k:d/0.60*0.8+0.45,type:'purify',x:X(PX_PURIFY),y:Y_SHOP}); }
  { const d=Math.abs(D.px-CL.mgk.x); if(d<1.45 && Math.abs(D.py-Y_SHOP)<1.0) cands.push({k:d/1.45*1.2,type:'mgk',x:CL.mgk.x,y:Y_SHOP}); }
  { const d=Math.abs(D.px-X(PX_STAIRS)); if(d<1.45 && Math.abs(D.py-Y_SHOP)<1.0) cands.push({k:d/1.45*1.3,type:'altar',x:X(PX_STAIRS),y:Y_SHOP}); }
  if(!cands.length) return null;
  cands.sort((a,b)=>a.k-b.k); const b=cands[0]; return {type:b.type,x:b.x,y:b.y,ref:b.ref};
}
function labelFor(it){
  if(!it) return null;
  if(it.type==='cust'){ const c=it.ref; if(D.held===c.need) return '건네기 — '+GOODMAP[c.need].name; if(D.held) return '원하는 물건: '+GOODMAP[c.need].name; return CTYPE[c.type].name+' — 원하는 물건: '+GOODMAP[c.need].name; }
  if(it.type==='slot'){ const i=it.ref,id=G.slots[i]; if(!id) return '진열대 '+(i+1)+'번 — 세팅'; if(A.stockCount(id)<=0) return GOODMAP[id].name+' — 품절'; if(D.selSlot===i && D.held===id) return '내려놓기 — '+GOODMAP[id].name; return GOODMAP[id].name+' 집기 (재고 '+A.stockCount(id)+')'; }
  if(it.type==='purify') return '정화수 차 우려내기';
  if(it.type==='mgk') return '문경관 — 대화';
  if(it.type==='altar') return '지하 제단으로 내려가기';
  return null;
}
function doInteract(){
  const it=D.nearInter; if(!it) return;
  if(it.type==='cust') deliverTo(it.ref);
  else if(it.type==='slot') slotClick(it.ref);
  else if(it.type==='purify') kettleClick();
  else if(it.type==='mgk') talkMgk();
  else if(it.type==='altar'){ snd('open'); A.UI.show('altar'); }
}
function pickTap(e){
  if(!D.active) return;
  const st=document.getElementById('dayStage'); const r=st.getBoundingClientRect();
  const nx=((e.clientX-r.left)/r.width)*2-1, ny=-((e.clientY-r.top)/r.height)*2+1;
  const cands=[];
  D.custs.forEach(c=>{ if(c.state==='wait') cands.push({k:'cust',ref:c,x:c.x,y:c.y+c.spr.h*0.5}); });
  CL.slots.forEach((s,i)=>{ cands.push({k:'slot',ref:i,x:slotX(i,A.shelfSlots()),y:SLOT_Y}); });
  cands.push({k:'purify',x:X(PX_PURIFY),y:Y(165)});
  cands.push({k:'mgk',x:CL.mgk.x,y:Y_SHOP+1.2});
  cands.push({k:'altar',x:X(PX_STAIRS),y:Y(190)});
  let best=null,bd=0.075;
  cands.forEach(c=>{ const v=new THREE.Vector3(c.x,c.y,0.2).project(camera); const d=Math.hypot((v.x-nx)*D.aspect*0.55, v.y-ny); if(d<bd){ bd=d; best=c; } });
  if(!best) return;
  if(best.k==='cust'){ deliverTo(best.ref); }
  else if(best.k==='slot'){ slotClick(best.ref); }
  else if(best.k==='purify'){ kettleClick(); }
  else if(best.k==='mgk'){ talkMgk(); }
  else if(best.k==='altar'){ snd('open'); A.UI.show('altar'); }
}

/* ================= UPDATE ================= */
function update(dt){
  D.t+=dt;
  const inX=G3.Input.ax(), inY=G3.Input.ay(); const sp0=clamp(Math.hypot(inX,inY),0,1);
  const wantSprint=(G3.Input.sprint()||sp0>0.92) && sp0>0.3 && D.stamina>1;
  D.sprinting=wantSprint;
  if(D.sprinting) D.stamina=Math.max(0,D.stamina-24*dt); else D.stamina=Math.min(100,D.stamina+17*dt);
  const speed=D.sprinting?4.2:2.6;
  mover.step(dt,inX,inY,speed);
  D.px=mover.x; D.py=mover.y; D.dir=mover.dir; D.moving=mover.moving;
  if(D.moving) D.walk+=dt*(D.sprinting?11:7.5);
  // player sprite
  const bounce=D.moving?Math.abs(Math.sin(D.walk))*0.07:0;
  playerSpr.setPos(D.px,D.py,0.42);
  playerSpr.plane.position.y=playerSpr.h/2+bounce;
  playerSpr.plane.scale.y=1+0.012*Math.sin(D.t*2.2);
  playerSpr.plane.rotation.z=D.moving?Math.sin(D.walk)*0.035:Math.sin(D.t*1.3)*0.004;
  playerSpr.setFlip(D.dir<0);
  if(D.moving) D.animT+=dt*(D.sprinting?10:8);
  playerSpr.setFrame(D.moving?(Math.floor(D.animT)%4):0);
  playerSpr.shadows.out.scale.setScalar(1-bounce*1.4); playerSpr.shadows.inn.scale.setScalar(1-bounce*1.8);
  if(D.held){ heldMesh.position.set(D.px+D.dir*0.55,D.py+1.85+Math.sin(D.t*4)*0.04,0.9); heldMesh.rotation.z=Math.sin(D.t*3)*0.08; }
  // camera (배경판 꽉 채우기 · 가로 스크롤)
  const visH=D.visH, visW=D.visW;
  let tx=(WW<=visW)? WW/2 : clamp(D.px+D.dir*0.4, visW/2, WW-visW/2);
  let ty = (visH>=WH) ? WH/2 : Math.max(visH/2, Math.min(WH-visH/2, 3.6));
  const lx=1-Math.pow(1-0.085,dt*60), ly2=1-Math.pow(1-0.07,dt*60);
  D.camX+=(tx-D.camX)*lx; D.camY+=(ty-D.camY)*ly2;
  D.shake=Math.max(0,D.shake-dt*5); const sh=D.shake*D.shake*0.22;
  const dist=G3.camDist(26,visH);
  camera.position.set(D.camX+(Math.random()-0.5)*sh, D.camY+(Math.random()-0.5)*sh, dist);
  camera.lookAt(D.camX,D.camY,0);
  // rain (골목 · 유리문/창 빗줄기)
  if(rainA) rainA.material.map.offset.y=(rainA.material.map.offset.y - 2.6*dt)%1;
  if(rainB) rainB.material.map.offset.y=(rainB.material.map.offset.y - 1.9*dt)%1;
  // 등롱·백열등 깜빡임
  for(const g of glows){ g.m.material.opacity=g.base+Math.sin(D.t*g.sp+g.ph)*g.amp; }
  for(const g of lampGlow){ g.m.material.opacity=g.base+Math.sin(D.t*g.sp+g.ph)*g.amp*(0.6+0.4*Math.sin(D.t*1.7+g.ph)); }
  if(D.flickT>0){ D.flickT-=dt; if(D.flickT<=0){ lampGlow.forEach(o=>{ o.m.material.opacity=o.base*0.35; }); if(D.lights){ D.lights.warmShop.intensity=2.0; } } }
  else { D.flickNext-=dt; if(D.flickNext<=0){ D.flickNext=2.2+Math.random()*3.8; D.flickT=0.07; lampGlow.forEach(o=>{ o.m.material.opacity=o.base*0.2; }); if(D.lights){ D.lights.warmShop.intensity=1.3; } } else if(D.lights){ D.lights.warmShop.intensity=2.6+Math.sin(D.t*13)*0.08; } }
  // 물웅덩이 잔물결
  for(const rp of D.ripples){ rp.ph+=dt*rp.sp; const p=rp.ph%1; rp.m.scale.setScalar(0.35+p*1.5); rp.m.material.opacity=Math.max(0,0.55*(1-p)*(1-p)); }
  // 부유 먼지
  for(const m of D.motes){ const p=m.m.position; p.x+=m.vx*dt; p.y+=m.vy*dt+Math.sin(D.t*1.4+m.ph)*0.12*dt; if(p.y>Y(60)){ p.y=Y(206); p.x=X(228)+Math.random()*X(204); } if(p.x>X(432)) p.x=X(228); if(p.x<X(226)) p.x=X(432); m.m.material.opacity=m.base*(0.6+0.4*Math.sin(D.t*1.9+m.ph)); }
  // 지하 계단 표시 맥동
  if(D.stairMark){ D.stairMark.material.opacity=0.55+0.35*Math.sin(D.t*2.6); D.stairMark.position.y=Y(214)+Math.sin(D.t*2.6)*0.05; }
  // customers
  let danger=0;
  for(const c of D.custs.slice()){
    c.t+=dt;
    if(c.state==='enter'){
      const tx2=X(SPOTS[c.spot]); c.dir=1;
      c.x+=2.4*dt; c.y=custY(c.x);
      if(c.x>=tx2){ c.x=tx2; c.state='wait'; c.t=0; c.blipT=0.05; const ct=CTYPE[c.type]; if(ct.special){ A.toast(ct.name+' 등장 — '+ct.special,1800); snd('open'); } }
    } else if(c.state==='wait'){
      c.patience-=dt; if(c.shake>0) c.shake-=dt;
      const r=c.patience/c.len; if(r<0.3) danger=Math.max(danger,1-r/0.3);
      const step=Math.round(r*16);
      if(step!==c.bStep){ c.bStep=step; c.tex.dispose(); c.tex=drawBubble(c); c.bub.material.map=c.tex; c.bub.material.needsUpdate=true; }
      if(c.blipT>0){ c.blipT-=dt; if(c.blipT<=0) SND.blip('customer'); }
      if(c.patience<=0){
        c.state='angry'; c.t=0; A.addFame(-1); if(D.session) D.session.lost++; snd('deny');
        flt('-평판',c.x,c.y+c.spr.h+0.4,'#b3544a',14); A.toast(CTYPE[c.type].name+'이 화를 내며 떠났다');
      }
    } else if(c.state==='happy'||c.state==='angry'){
      c.dir=-1; c.x-=2.8*dt; c.y=custY(c.x);
      if(c.state==='happy') c.spr.setTint(0xffedc8);
      if(c.x<X(-28)){ removeCustomer(c); if(D.phase==='live'&&c.state==='happy') D.spawnT=Math.min(D.spawnT,0.5); continue; }
    }
    updateCustVisual(c);
  }
  // session timers
  if(D.phase==='live'){
    D.timeLeft-=dt; if(D.timeLeft<=0){ D.timeLeft=0; endSession(); }
    D.spawnT-=dt;
    if(D.spawnT<=0 && D.custs.filter(c=>c.state!=='happy'&&c.state!=='angry').length<4){
      const sl=freeSpot(); if(sl>=0){ const ty=pickType(); addCustomer(ty,pickNeed(ty),sl, (D.custs.length%2)?X(-34):X(-22)); SND.blip('customer'); }
      D.spawnT=2.6+Math.random()*2.4;
    }
    if(danger>0){ D.tickT-=dt; if(D.tickT<=0){ snd('tick'); D.tickT=0.62-0.38*danger; } } else D.tickT=0;
  }
  // fx
  (D.floats||[]).slice().forEach(f=>{ f.t+=dt; f.m.position.y+=f.vy*dt; f.m.material.opacity=Math.max(0,1-f.t/f.life); if(f.t>=f.life){ if(f.m.parent) f.m.parent.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); D.floats=D.floats.filter(k=>k!==f); } });
  (D.splats||[]).slice().forEach(s=>{ s.t+=dt; s.vy-=3*dt; s.m.position.x+=s.vx*dt; s.m.position.y+=s.vy*dt; s.m.material.opacity=Math.max(0,1-s.t/s.life); if(s.t>=s.life){ if(s.m.parent) s.m.parent.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); D.splats=D.splats.filter(k=>k!==s); } });
  if(D.steamBurst>0){ D.steamBurst-=dt; D.steamT=(D.steamT||0)-dt; if(D.steamT<=0){ D.steamT=0.08; burst(X(PX_PURIFY),Y(150),0xbfe8f0,1); } }
  // interactions
  const it=findInter(); D.nearInter=it; G3.Prompt.set(labelFor(it));
  updateHud(false);
  if((D.t*100|0)%8===0) drawMinimap();
}
function updateHud(force){
  if(D.phase==='live'){
    const r=Math.max(0,D.timeLeft/180);
    G3.Gauge.set(r, D.timeLeft<30, Math.ceil(D.timeLeft), '영업');
    const b=document.getElementById('cornerOpen'); if(b){ b.classList.add('live'); const t=String(Math.floor(D.timeLeft/60)).padStart(2,'0')+':'+String(Math.floor(D.timeLeft%60)).padStart(2,'0'); setTxt('cornerOpenTxt',t); }
  } else {
    G3.Gauge.set(1, false, '100', '결계');
    const b=document.getElementById('cornerOpen'); if(b){ b.classList.remove('live'); setTxt('cornerOpenTxt','OPEN'); }
  }
  const sf2=document.getElementById('stamFill'); if(sf2) sf2.style.width=Math.round(D.stamina)+'%';
  setTxt('ibZone', D.px < X(PX_DOOR_L) ? '복덕방 골목 · 봉천동' : '복덕방 카운터 · 봉천동');
  let wt=0; Object.keys(A.MATS).forEach(k=>{ if(A.MATS[k]&&A.MATS[k].cap) wt+=(G.mat[k]||0)*0.1; });
  if(D.held) wt+=0.8;
  setTxt('ibWeight','무게 '+wt.toFixed(1)+'/12.0kg');
  const live=D.phase==='live'; const served=G.stat.served+(D.session?D.session.served:0);
  const q0={t: live?('영업 중 — '+String(Math.floor(D.timeLeft/60)).padStart(2,'0')+':'+String(Math.floor(D.timeLeft%60)).padStart(2,'0')) : '복덕방 문 열기 (OPEN)', done: live||G.stat.runs>0};
  const q1={t: served>0?('손님 응대 완료 ('+served+'명)'):'손님에게 굿즈 건네기', done: served>0};
  let alto=0; A.ALTAR_RES.forEach(k=>{ if(Math.floor(A.altarAmount(k))>=1) alto++; });
  const q2={t: (alto>0||G.candle>1)?'지하 제단 재료 수거 완료':'지하 제단에서 재료 수거', done: alto>0||G.candle>1};
  [q0,q1,q2].forEach((q,i)=>{ const el=document.getElementById('qLine'+i); if(!el) return; el.classList.toggle('done',q.done); el.classList.toggle('now',!q.done&&i===0); const sp=el.querySelector('span'); if(sp&&sp.textContent!==q.t) sp.textContent=q.t; });
}
function drawMinimap(){
  const cv=document.getElementById('miniMap'); if(!cv) return; const x=cv.getContext('2d'); const W=96,H=96;
  x.clearRect(0,0,W,H); x.fillStyle='rgba(6,16,20,0.92)'; x.fillRect(0,0,W,H);
  const sx=W/BG_W, sy=H/BG_H; const mx=(px)=>px*sx, my=(py)=>py*sy;
  // 골목 · 상점 바닥
  x.fillStyle='#2e4a4e'; x.fillRect(0,my(PY_ALLEY)-1,BG_W*sx,3);
  x.fillStyle='#527277'; x.fillRect(mx(PX_DOOR_L),my(PY_SHOP)-1,(BG_W-PX_DOOR_L)*sx,3);
  // 게시판(진열대)
  x.fillStyle='#8b6c4a'; x.fillRect(mx(280),my(106),(70)*sx,4);
  A.shelfSlots && (function(){ const n=A.shelfSlots(); for(let i=0;i<n;i++){ const cx=315+(i-(n-1)/2)*17.5; x.fillStyle=G.slots[i]?'#d9b678':'#3f4a47'; x.fillRect(mx(cx)-1.5,my(112),3,3); } })();
  // 문경관
  x.fillStyle='#9a8cb8'; x.fillRect(mx(PX_MGK)-2,my(PY_SHOP)-10,4,5);
  // 정수기
  x.fillStyle='#8fd8cc'; x.fillRect(mx(PX_PURIFY)-1.5,my(PY_SHOP)-8,3,4);
  // 지하 제단 계단
  x.fillStyle='#b3544a'; x.fillRect(mx(PX_STAIRS)-2,my(PY_SHOP)-10,4,5);
  // 손님
  D.custs.forEach(c=>{ if(c.state==='wait'){ x.fillStyle=c.tea?'#8fd8cc':'#d9b678'; x.fillRect(mx(c.x/U)-1.5,my(c.y/U)-7,3,5); } });
  // 플레이어
  const pxx=mx(D.px/U), pyy=my(D.py/U)-6;
  x.fillStyle='#ffffff'; x.beginPath(); x.arc(pxx,pyy,2.6,0,7); x.fill();
  x.fillStyle='#8fd8cc'; x.fillRect(pxx+(D.dir>0?2:-4),pyy-1,2,2);
}

/* ================= 프레임 / 마운트 ================= */
function resize(){
  if(!renderer||!canvas) return;
  const st=document.getElementById('dayStage'); if(!st) return;
  const cw=st.clientWidth, ch=st.clientHeight; if(cw<2||ch<2) return;
  if(claw.w===cw&&claw.h===ch) return; claw.w=cw; claw.h=ch;
  renderer.setPixelRatio(1); renderer.setSize(cw,ch,false);
  D.aspect=cw/ch; const f=G3.camFit(D.aspect); D.visH=f.visH; D.visW=f.visW;
  camera.aspect=D.aspect; camera.fov=26; camera.updateProjectionMatrix();
  if(D.camX===0) D.camX=Math.min(WW-D.visW/2, Math.max(D.visW/2, D.px));
}
function frame(now){
  if(!D.active||!D.mounted){ D.last=now; return; }
  const dt=Math.min(0.05,Math.max(0.001,(now-D.last)/1000||0.016)); D.last=now;
  if(claw.w===0) resize();
  try{ update(dt); renderer.render(scene,camera); }catch(e){ console.error(e); }
}
function mount(){
  if(D.mounted) return;
  canvas=document.getElementById('dayCv');
  renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:false,alpha:false});
  renderer.setPixelRatio(1); renderer.setSize(760,428,false); renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();
  camera=new THREE.PerspectiveCamera(26,16/9,0.1,120);
  fxGroup=new THREE.Group(); scene.add(fxGroup);
  playerSpr=G3.makeAnimSprite(['assets/walk0.png','assets/walk1.png','assets/walk2.png','assets/walk3.png'],2.1,{tint:0xd0d8d2,reflOp:0.14}); fxGroup.add(playerSpr.root);
  buildShop();
  mover=G3.createMover({platforms:[{x0:0,x1:X(PX_DOOR_R),y:Y_ALLEY},{x0:X(PX_DOOR_L),x1:WW+1,y:Y_SHOP}],stairs:[],blockers:[],minX:X(8),maxX:X(469),stepUp:0.95});
  mover.reset(D.px,D.py); D.camX=D.px; D.camY=5.5;
  canvas.addEventListener('pointerdown',e=>{ if(D.active) pickTap(e); });
  G3.Input.onKey((k,down)=>{ if(!D.active||!down) return; if(k==='e'||k==='enter') doInteract(); });
  window.addEventListener('resize',()=>{ claw.w=0; resize(); });
  if(window.ResizeObserver){ new ResizeObserver(()=>{ claw.w=0; resize(); }).observe(document.getElementById('dayStage')); }
  const btn=document.getElementById('cornerOpen'); if(btn) btn.addEventListener('click',()=>{ SND.resume(); SND.playBgm(); if(D.phase!=='live') startSession(); });
  D.mounted=true; D.last=performance.now();
}
function setActive(on){
  D.active=on;
  if(on){ claw.w=0; resize(); resizePending=true; D.last=performance.now(); refreshSlots(); updateHud(true); G3.onInteract=()=>{ if(D.active) doInteract(); }; }
  else G3.Prompt.set(null);
}
window.Day3D={mount:mount,setActive:setActive,frame:frame,refreshSlots:refreshSlots,startSession:startSession,slotClick:slotClick,updateHud:updateHud,
  CTYPE:CTYPE, SPOTS:SPOTS, PX_DOOR_L:PX_DOOR_L, PX_MGK:PX_MGK, PX_PURIFY:PX_PURIFY, PX_STAIRS:PX_STAIRS,
  get state(){ return D; },
  _t:{slotClick:slotClick,deliverTo:deliverTo,kettleClick:kettleClick,addCustomer:addCustomer,freeSpot:freeSpot,pickNeed:pickNeed,pickType:pickType,endSession:endSession,startSession:startSession,talkMgk:talkMgk,tp:(x,y)=>{ mover.reset(x,y); D.px=x;D.py=y;D.camX=Math.min(WW-D.visW/2, Math.max(D.visW/2, x));D.camY=5.5; }}};
})();
