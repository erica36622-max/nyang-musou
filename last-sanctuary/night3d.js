/* night3d.js — 밤 창궐 구역: 통합 배경판(bg-night-villa-grid.png · 480×270 NEAREST) 위 1:1 좌표 매칭 2.5D
   · 1F/2F 바닥 걷기 · 왼쪽 대각선 철제 계단(스위치백) 1F-2F · 오른쪽 수직 사다리 1F-2F
   · 1F/2F 부적 철문 E → 201호 숨은 방(bg-room201-grid.png)
   · 바닥 청록 물웅덩이 반사 + 깜빡이는 형광등 + 청록 비네트 + 부유 먼지 */
(function(){
'use strict';
const A=window.LSAPP, PX=window.PX, G=A.G, SND=A.SND, G3=window.G3;
const U=G3.U, X=G3.PX2X, Y=G3.PX2Y, WW=G3.WW, WH=G3.WH;
const TALI_KEYS=A.TALI_KEYS;
/* ================= 배경 그림 실측 좌표(px) ================= */
const PY_1F=247, PY_2F=128;               // 1층 / 2층 바닥선
const Y_1F=Y(PY_1F), Y_2F=Y(PY_2F);
const PY_LAND=177;                        // 계단 중간 착지대(왼쪽) 바닥
const PX_LAND0=20, PX_LAND1=88;
const PX_STAIR_TOP=190;                   // 1F 쪽 계단 시작
const PX_STAIR_2F=179;                    // 2F 쪽 계단 도착
const PX_2F_LEFT=177;                     // 2F 바닥 시작
const PX_LADDER=405.5;                    // 오른쪽 수직 사다리
const PX_LEFT=8, PX_RIGHT=474;
const ROOM_FLOOR_PY=244; const Y_ROOM=Y(ROOM_FLOOR_PY);

/* ================= 구역 설정 (모든 좌표는 배경 px 기준) ================= */
function pal(accent,accentHex,tint,fogHex,bgHex){ return {accent:accent,accentHex:accentHex,tint:tint,fog:fogHex,bg:bgHex}; }
const ZCFG={
  villa201:{
    name:'빌라 201~301호', depth:['1층 복도','2층 복도'], bg:'assets/bg-night-villa-grid.png',
    pal:pal('140,216,204',0x8fd8cc,0xffffff,0x0f262c,0x0b1a1e),
    tubes:[[112,31],[326,32],[326,152]], puddle:[318,252,70,14],
    ghosts:[{id:'yanari',px:104,f:0},{id:'chwujun',px:318,f:1},{id:'eoduk',px:372,f:1}],
    chests:[{px:58,f:0},{px:300,f:0},{px:392,f:1}],
    notes:[{px:466,f:0,txt:'찢긴 관리실 일지 — "봉인문은 모든 원혼이 잠든 뒤에야 열린다."'},{px:226,f:1,txt:'301호 벽에 새겨진 글씨 — "관리인이 밤마다 주민의 수를 센다."'}],
    curse:[{px:356,f:0},{px:205,f:1}],
    doors:[{px:275,f:0,label:'지하 창고'},{px:275,f:1,label:'201호'}],
    sealPx:443, spawn:{px:32,f:0}, exitPx:14,
    items:[[72,0],[140,0],[188,0],[250,0],[420,0],[186,1],[430,1],[456,1]],
    hidden:[[30,0],[345,1],[468,1]]
  },
  hospital:{
    name:'폐병원', depth:['1층 외래','2층 입원실'], bg:'assets/bg-night-villa-grid.png',
    pal:pal('120,196,224',0x78c4e0,0xa6cfe0,0x0e2230,0x0a1820),
    tubes:[[112,31],[326,32],[326,152]], puddle:[318,252,70,14],
    ghosts:[{id:'dalgyal',px:300,f:0},{id:'mul',px:200,f:0},{id:'hongkong',px:340,f:1}],
    chests:[{px:58,f:0},{px:300,f:0},{px:392,f:1}],
    notes:[{px:466,f:0,txt:'204호 차트 — "아직 식지 않은 체온. 붉은 도장을 찍어 주길 기다린다."'},{px:226,f:1,txt:'수술실 메모 — "물은 어둠을 타고 번진다. 소금선이 유일한 경계."'}],
    curse:[{px:356,f:0},{px:205,f:1}],
    doors:[{px:275,f:0,label:'영안실'},{px:275,f:1,label:'201 병동'}],
    sealPx:443, spawn:{px:32,f:0}, exitPx:14,
    items:[[72,0],[140,0],[188,0],[250,0],[420,0],[186,1],[430,1],[456,1]],
    hidden:[[30,0],[345,1],[468,1]]
  },
  church:{
    name:'폐교회', depth:['예배당','종탑'], bg:'assets/bg-night-villa-grid.png',
    pal:pal('150,152,232',0x9698e0,0xaab0e4,0x14162c,0x0d1020),
    tubes:[[112,31],[326,32],[326,152]], puddle:[318,252,70,14],
    ghosts:[{id:'hongkong',px:320,f:0},{id:'yanari',px:300,f:1},{id:'dalgyal',px:430,f:1}],
    chests:[{px:58,f:0},{px:300,f:0},{px:392,f:1}],
    notes:[{px:466,f:0,txt:'예배당 벽면 — "종은 한 번만 울려라."'},{px:226,f:1,txt:'관리인 수첩 — "뒤돌아보는 사람을 그녀는 데려간다."'}],
    curse:[{px:356,f:0},{px:205,f:1}],
    doors:[{px:275,f:0,label:'납골당'},{px:275,f:1,label:'관리인실'}],
    sealPx:443, spawn:{px:32,f:0}, exitPx:14,
    items:[[72,0],[140,0],[188,0],[250,0],[420,0],[186,1],[430,1],[456,1]],
    hidden:[[30,0],[345,1],[468,1]]
  },
  jangsan:{
    name:'장산범 봉인 제단', depth:['여울','산길'], bg:'assets/bg-night-villa-grid.png',
    pal:pal('232,184,106',0xe0b46e,0xf0cc98,0x1c1810,0x120f0a),
    tubes:[[112,31],[326,32],[326,152]], puddle:[318,252,70,14],
    ghosts:[{id:'jangsan',px:330,f:1}],
    chests:[{px:58,f:0},{px:392,f:1}],
    notes:[{px:466,f:0,txt:'무당의 부적 — "두 번 부르면 대답하지 마라. 세 번째에 돌을 던져라."'}],
    curse:[{px:300,f:1}],
    doors:[{px:275,f:1,label:'무당집'}],
    sealPx:443, spawn:{px:32,f:0}, exitPx:14,
    items:[[72,0],[150,0],[250,0],[420,0],[186,1],[440,1]],
    hidden:[[30,0],[345,1]]
  }
};
const ZORDER=['villa201','hospital','church','jangsan'];

const GHD={
  eoduk:{name:'어둑시니',url:'assets/ghost-eoduk-v2.png',h:3.15,tint:0x9dbcc2,rank:5},
  dalgyal:{name:'달걀귀신',url:'assets/ghost-dalgyal.png',h:2.15,tint:0xaec4c4,rank:3},
  mul:{name:'물귀신',url:'assets/ghost-mul.png',h:2.45,tint:0x86b4bc,rank:4},
  jangsan:{name:'장산범',url:'assets/ghost-jangsan.png',h:3.6,tint:0xaab6bc,rank:6},
  hongkong:{name:'홍콩할매',mat:'hongkong',h:2.2,tint:0x9cb4b4,rank:4},
  yanari:{name:'야나리',mat:'yanari',h:1.7,tint:0x92c2bc,rank:3},
  chwujun:{name:'201호 취준생',url:'assets/ghost-chwujun.png',h:2.2,tint:0x9db6be,rank:3}
};
const WMAP={salt:0.5,wax:0.4,mugwort:0.3,ink:0.8,hanji:0.2,dark:1.0,white:0.9,vib:0.4,doll:0.6,knot:0.5,bandage:0.2,ward:0.2,brass:0.8,glass:0.6,shard:0.8,key:0.4,pass:0.1,hair:0.3,crystal:1.2};
const MATNAME={salt:'소금 결정',wax:'촛농',mugwort:'쑥향',ink:'먹물',hanji:'한지',dark:'어둠 조각',white:'백자 파편',vib:'진동 파편',doll:'낡은 인형',knot:'젖은 매듭',bandage:'하얀 붕대',ward:'대보름 부적',brass:'녹슨 놋쇠',glass:'깨진 거울',shard:'검은 부적 조각',key:'오래된 열쇠',pass:'합격 증명',hair:'장산범 백발 털',crystal:'공명 결정'};
const FRAGNAME={basic:'기본 부적 조각',stun:'속박 부적 조각',fire:'화부 조각',thunder:'번개 조각'};
function wOf(kind,id){ return kind==='frag'?0.1:(WMAP[id]||0.5); }

/* ================= 상태 ================= */
const N={
  active:false, mounted:false, inRun:false, zone:null, cfg:null, last:0, t:0,
  px:0, py:0, dir:1, walk:0, moving:false,
  flashOn:true, battery:100, maxBat:100, stamina:100, sprinting:false,
  bag:[], bagCap:6, weightCap:12,
  ofuda:{basic:6,stun:0,fire:0,thunder:0}, sel:'basic', salt:4,
  ghosts:[], chests:[], notes:[], wisps:[], projs:[], saltLines:[], floats:[], parts:[],
  sealCount:0, totalG:0, allSealed:false, sealPulse:0,
  shake:0, white:0, vigT:0, hitCd:0, lastLoot:null,
  nearInter:null, camX:0, camY:5.5, initialized:false,
  sway:[], embers:[], flickT:0, flickNext:2.0, rippleT:0,
  inRoom:null, roomInters:[], roomState:[], sucks:[], animT:0, hitstop:0,
  items:[], hidden:[], curses:[], sealedDoors:[],
  visH:11, visW:19.556, aspect:16/9
};
let renderer, scene, camera, canvas, zoneGroup, fxGroup, roomGroup, mover, sealObj=null, sealLight=null, sealGlow=null, sealDisc=null, sealCore=null;
let mistRing=null, ripplePool=[], playerSpr=null, beam=null, pLight=null, motes=[], ghostRings=[];
let bgMesh=null, tubeGlows=[], puddleGlow=null, puddleTops=[], roomBg=null, roomTubeGlow=null;
let resized=false;
const claw={w:0,h:0};

/* ================= 헬퍼 ================= */
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function disposeGroup(gr){
  gr.traverse(o=>{ if(o.geometry)o.geometry.dispose(); if(o.material){ const ms=Array.isArray(o.material)?o.material:[o.material]; ms.forEach(m=>{ if(m.map && m.map.userData && m.map.userData.own) m.map.dispose(); m.dispose(); }); } });
  if(gr.parent) gr.parent.remove(gr);
}
function snd(name){ try{ SND.sfx(name); }catch(e){} }
function flt(txt,x,y,color,size){
  const tex=G3.textTex(txt,{w:256,h:32,size:size||16,color:color||'#d9b678',bold:true});
  const m=G3.plane(Math.min(4.2,0.3*Math.max(6,txt.length)),0.55,tex,x,y+0.5,0.7,{transparent:true,depthWrite:false});
  fxGroup.add(m); N.floats.push({m:m,t:0,life:1.1,vy:1.0});
}
function burst(x,y,color,n,spd){
  n=n||10;
  for(let i=0;i<n;i++){
    const m=G3.plane(0.09,0.09,G3.glowTex('burst'+color,cssRgb(color)),0,0,0,{transparent:true,additive:true,depthWrite:false});
    m.material.color.setHex(color===0xffffff?0xffffff:color);
    m.position.set(x,y,0.75);
    fxGroup.add(m);
    const a=Math.random()*6.283, s=(spd||2)*(0.4+Math.random());
    N.parts.push({m:m,vx:Math.cos(a)*s,vy:Math.sin(a)*s+0.8,t:0,life:0.5+Math.random()*0.3});
  }
}
function cssRgb(hex){ return ((hex>>16)&255)+','+((hex>>8)&255)+','+(hex&255); }
function setTxt(id,v){ const el=document.getElementById(id); if(el && el.textContent!==String(v)) el.textContent=v; }
function floorY(f){ return f===0?Y_1F:Y_2F; }

/* ================= 구역 빌드 ================= */
function buildZone(zid){
  const z=ZCFG[zid]; N.cfg=z;
  if(zoneGroup) disposeGroup(zoneGroup);
  zoneGroup=new THREE.Group(); scene.add(zoneGroup);
  puddleTops=[]; tubeGlows=[]; sealObj=null; sealLight=null; sealGlow=null; sealDisc=null; sealCore=null; puddleGlow=null;
  N.sway=[]; N.embers=[]; N.flickT=0; N.flickNext=2.0;
  N.inRoom=null; N.roomInters=[]; N.roomState=[]; N.sucks=[]; N.hitstop=0;
  N.items=[]; N.hidden=[]; N.curses=[]; N.sealedDoors=[];
  if(roomGroup){ disposeGroup(roomGroup); roomGroup=null; }
  const P=z.pal;
  scene.background=new THREE.Color(P.bg);
  scene.fog=new THREE.FogExp2(P.fog,0.006);
  /* --- 통합 배경판(480×270 NEAREST) + 구역 색조 --- */
  bgMesh=G3.bgPlane(z.bg); bgMesh.material.color.setHex(P.tint); zoneGroup.add(bgMesh);
  if(bgMesh.material.map && bgMesh.material.map.userData && bgMesh.material.map.userData.img){ bgMesh.material.map.colorSpace=THREE.SRGBColorSpace; }

  /* --- 깜빡이는 형광등 --- */
  (z.tubes||[]).forEach((t,i)=>{
    const g=G3.plane(3.4,1.7,G3.glowTex('tube',cssRgb(0xd0f0e4)),X(t[0]),Y(t[1])-0.1,0.22,{transparent:true,additive:true,depthWrite:false,fog:false});
    g.material.opacity=0.26; zoneGroup.add(g);
    tubeGlows.push({m:g,base:0.26,ph:i*1.9,sp:5.5+i*1.3});
  });
  /* --- 1F 바닥 청록 물웅덩이 반사 --- */
  { const pd=z.puddle; const cx=X(pd[0]), cy=Y(pd[1]);
    puddleGlow=G3.plane(X(pd[2]),X(pd[3])*2.4,G3.glowTex('pud',P.accent),cx,cy,0.16,{transparent:true,additive:true,depthWrite:false,fog:false});
    puddleGlow.material.opacity=0.30; zoneGroup.add(puddleGlow);
    const wt=G3.rainTex().clone(); wt.wrapS=wt.wrapT=THREE.RepeatWrapping; wt.repeat.set(X(pd[2])/2.4,0.8); wt.needsUpdate=true;
    const top=G3.plane(X(pd[2]),0.9,wt,cx,cy+0.06,0.17,{transparent:true,depthWrite:false,fog:false,opacity:0.22}); zoneGroup.add(top); puddleTops.push(wt);
  }
  /* --- 부적 종이 흔들림 (문 근처) --- */
  z.doors.forEach((d,i)=>{
    const ly=floorY(d.f);
    const tal=G3.plane(0.3,0.7,G3.talismanTex('nd'+i,'#8f3232'),X(d.px+16),ly+1.55,0.2,{transparent:true,depthWrite:false});
    zoneGroup.add(tal); N.sway.push({m:tal,base:0.04,ph:i*1.7});
    // 부적 철문 표식 (문틀 위 작은 금빛 점)
    const dot=G3.plane(0.34,0.34,G3.glowTex('doorDot',cssRgb(0xd9b678)),X(d.px),ly+2.45,0.22,{transparent:true,additive:true,depthWrite:false});
    dot.material.opacity=0.75; zoneGroup.add(dot); N.sway.push({m:dot,base:0,ph:i,dot:true,baseY:ly+2.45});
  });

  /* --- 눈에 띄는 파밍 아이템 (통일 도트 아이콘 + 미세 부유 + 발광 링) --- */
  const addItem=(k,px,f,hidden)=>{
    const ly=floorY(f); const x=X(px);
    const g=new THREE.Group(); g.position.set(x,ly+0.9,0.35);
    const tex=PX.itemTex(k,32);
    const ic=G3.plane(0.92,0.92,tex,0,0,0,{transparent:true,depthWrite:false}); ic.material.alphaTest=0.4; g.add(ic);
    const ringTex=G3.canvasTex('iring_'+k,32,32,(xx)=>{ xx.clearRect(0,0,32,32); xx.strokeStyle='rgba(217,182,120,0.95)'; xx.lineWidth=2; xx.beginPath(); xx.ellipse(16,16,12,7,0,0,7); xx.stroke(); });
    const ring=G3.plane(1.30,0.52,ringTex,0,-1.05,0,{transparent:true,additive:true,depthWrite:false,opacity:0.75}); g.add(ring);
    const glow=G3.plane(1.55,1.55,G3.glowTex('iglow_'+k,hidden?'140,216,204':'217,182,120'),0,0,-0.02,{transparent:true,additive:true,opacity:hidden?0.42:0.30,depthWrite:false}); g.add(glow);
    g.visible=!hidden; zoneGroup.add(g);
    const rec={k:k,x:x,y:ly,g:g,ic:ic,ring:ring,glow:glow,hidden:!!hidden,taken:false,ph:Math.random()*6};
    (hidden?N.hidden:N.items).push(rec); return rec;
  };
  const IT=['mugwort','wax','ink','salt','mugwort','hanji','wax','salt','salt','wax'];
  (z.items||[]).forEach((p,i)=>addItem(IT[i%IT.length], p[0], p[1], false));
  (z.hidden||[]).forEach((p,i)=>addItem(i%2?'frag_basic':'hanji', p[0], p[1], true));

  /* --- 저주받은 통로 (소금으로 정화) --- */
  (z.curse||[]).forEach((cd,i)=>{
    const ly=floorY(cd.f); const x=X(cd.px);
    const g=new THREE.Group(); g.position.set(x,ly,0.3);
    const tex=G3.canvasTex('curse'+i,24,48,(xx,w,h)=>{ xx.clearRect(0,0,w,h); const gr=xx.createLinearGradient(0,0,0,h); gr.addColorStop(0,'rgba(143,50,50,0)'); gr.addColorStop(0.4,'rgba(143,50,50,0.62)'); gr.addColorStop(1,'rgba(94,32,36,0.16)'); xx.fillStyle=gr; xx.fillRect(0,0,w,h); for(let k=0;k<16;k++){ xx.fillStyle='rgba(224,160,140,'+(0.2+((k*7)%4)*0.08)+')'; xx.fillRect((k*11+3)%22,(k*13+5)%46,1,2); } });
    const m=G3.plane(1.0,2.4,tex,0,1.2,0,{transparent:true,depthWrite:false}); g.add(m);
    const gl=G3.plane(2.4,3.2,G3.glowTex('curseg','190,60,90'),0,1.4,-0.05,{transparent:true,additive:true,opacity:0.30,depthWrite:false}); g.add(gl);
    zoneGroup.add(g);
    N.curses.push({x:x,y:ly,cleared:false,g:g,m:m,gl:gl,px:cd.px,f:cd.f,i:i});
  });

  /* --- 봉인문 (1F 오른쪽 철문) --- */
  const SX=X(z.sealPx), SY=Y(PY_1F)+2.15, SR=1.15;
  sealObj=new THREE.Group(); sealObj.position.set(SX,SY,0.28); zoneGroup.add(sealObj);
  const ringTex=G3.canvasTex('sealring',64,64,(xx)=>{ xx.clearRect(0,0,64,64); xx.strokeStyle='#527277'; xx.lineWidth=3; xx.beginPath(); xx.arc(32,32,28,0,7); xx.stroke(); xx.strokeStyle='#8f3232'; xx.lineWidth=2; xx.beginPath(); xx.arc(32,32,21,0,7); xx.stroke(); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; xx.fillStyle='#8f3232'; xx.fillRect(Math.round(32+Math.cos(a)*24)-1,Math.round(32+Math.sin(a)*24)-1,3,3); } });
  const ringM=G3.plane(SR*2.5,SR*2.5,ringTex,0,0,0.02,{transparent:true,depthWrite:false}); sealObj.add(ringM);
  sealDisc=G3.plane(SR*1.5,SR*1.5,G3.runeTex(false),0,0,0.04,{transparent:true,depthWrite:false}); sealObj.add(sealDisc);
  sealCore=G3.plane(SR*0.42,SR*0.42,G3.glowTex('sealCore','255,90,70'),0,0,0.06,{transparent:true,additive:true,depthWrite:false}); sealObj.add(sealCore);
  sealGlow=G3.plane(SR*5.2,SR*5.2,G3.glowTex('sealGlow','255,70,60'),0,0,0.0,{transparent:true,additive:true,opacity:0.45,depthWrite:false}); sealObj.add(sealGlow);
  sealLight=new THREE.PointLight(0xff5a4a,1.4,9,1.7); sealLight.position.set(SX,SY,1.4); scene.add(sealLight);

  /* --- 전리품 상자 · 단서 · 원혼 --- */
  N.chests=[]; N.notes=[]; N.wisps=[];
  const chestPool=['salt','wax','hanji','mugwort','ward','brass','glass','vib','doll','knot','bandage','white','ink'];
  const rnd=(seed=>()=>{ seed=(seed*1103515245+12345)&0x7fffffff; return seed/0x7fffffff; })(zid.length*7919+13);
  const chestIcon=PX.itemTex('chest',32);
  const addChest=(px,ly,pool,big)=>{
    const x=X(px); const g=new THREE.Group(); g.position.set(x,ly,0.36);
    const sc=big?1.15:1;
    const ic=G3.plane(1.05*sc,1.05*sc,chestIcon,0,0.55*sc,0,{transparent:true,depthWrite:false}); ic.material.alphaTest=0.4; g.add(ic);
    const glow=G3.plane(1.9*sc,1.9*sc,G3.glowTex('chest','217,182,120'),0,0.5*sc,-0.02,{transparent:true,additive:true,opacity:big?0.55:0.40,depthWrite:false}); g.add(glow);
    const ringT=TALI_KEYS[0];
    const bubTex=G3.canvasTex('chestbub_'+pool[0]+(big?'B':''),24,24,(xx)=>{ xx.fillStyle='rgba(10,20,22,0.86)'; xx.fillRect(1,1,22,17); xx.fillStyle=big?'#8fd8cc':'#d9b678'; xx.fillRect(1,1,22,1); xx.fillRect(1,17,22,1); xx.fillStyle='rgba(10,20,22,0.86)'; xx.fillRect(10,18,4,3); PX.drawSpr(xx,PX.mats[pool[0]]||PX.goods.curtain,0,0,1); });
    const bub=G3.plane(0.78,0.78,bubTex,0,1.45*sc,0.2,{transparent:true,depthWrite:false}); bub.__by=1.45*sc; g.add(bub);
    zoneGroup.add(g);
    N.chests.push({x:x,y:ly,g:g,ic:ic,glow:glow,bub:bub,open:false,pool:pool,dead:false,big:!!big});
  };
  z.chests.forEach(c=>{ addChest(c.px, floorY(c.f), chestPool.slice().sort(()=>rnd()-0.5).slice(0,2), false); });
  const noteIcon=G3.canvasTex('noteIco',24,24,(xx)=>{ PX.drawSpr(xx,PX.iconMap.note,0,0,1); });
  z.notes.forEach((n,i)=>{
    const ly=floorY(n.f); const x=X(n.px); const g=new THREE.Group(); g.position.set(x,ly,0.36);
    const paper=G3.plane(0.95,0.95,noteIcon,0,0.95,0,{transparent:true,depthWrite:false}); paper.material.alphaTest=0.4; g.add(paper);
    const glow=G3.plane(1.5,1.5,G3.glowTex('note','190,230,220'),0,0.95,0.02,{transparent:true,additive:true,opacity:0.40,depthWrite:false}); g.add(glow);
    zoneGroup.add(g);
    N.notes.push({x:x,y:ly,g:g,paper:paper,txt:n.txt,'taken':false,dead:false,ph:i*1.7});
  });
  for(let i=0;i<(z.wisps||3);i++){
    const f=i%2; const ly=floorY(f);
    const px=(f===0)? (24+rnd()*120) : (200+rnd()*240);
    const x=X(px);
    const g=new THREE.Group(); g.position.set(x,ly,0.36);
    const orb=G3.plane(0.9,0.9,G3.glowTex('wisp','140,240,220'),0,1.25,0,{transparent:true,additive:true,opacity:0.9,depthWrite:false}); g.add(orb);
    const core=G3.plane(0.2,0.2,G3.glowTex('wcore','240,255,250'),0,1.25,0.02,{transparent:true,additive:true,depthWrite:false}); g.add(core);
    zoneGroup.add(g);
    N.wisps.push({x:x,home:x,y:ly,g:g,orb:orb,ph:i*2.1,taken:false});
  }

  /* --- 고스트 --- */
  if(ghostRings.length){ ghostRings.forEach(r=>{ if(r.mesh&&r.mesh.parent) r.mesh.parent.remove(r.mesh); }); }
  ghostRings=[];
  N.ghosts=[]; N.sealCount=0; N.totalG=z.ghosts.length; N.allSealed=false;
  z.ghosts.forEach((gc)=>{
    const def=GHD[gc.id]; const ly=floorY(gc.f); const gx=X(gc.px);
    let spr;
    if(def.url) spr=G3.makeSprite(def.url,def.h,{tint:def.tint,reflOp:0.18});
    else spr=G3.makeMatrixSprite(PX.ghosts[def.mat],def.h,{tint:def.tint,reflOp:0.18});
    spr.setPos(gx,ly,0.3); zoneGroup.add(spr.root);
    const g={id:gc.id,def:def,spr:spr,x:gx,y:ly,home:gx,minX:Math.max(X(12),gx-4.5),maxX:Math.min(X(468),gx+4.5),
      alive:true,stun:0,burn:0,rage:0,maxRage:0,touched:false,cd:0,hp:gc.id==='jangsan'?3:1,
      behind:0,looked:false,ring:0,hits:0,miss:0,sealedT:0,phase:Math.random()*6,hitFlash:0,floor:gc.f};
    { const wr=G3.plane(1.7,0.55,G3.canvasTex('warn',32,32,(x)=>{ x.clearRect(0,0,32,32); x.strokeStyle='rgba(220,80,70,0.95)'; x.lineWidth=3; x.beginPath(); x.ellipse(16,16,13,8,0,0,7); x.stroke(); }),gx,ly+0.14,0.5,{transparent:true,additive:true,depthWrite:false}); wr.visible=false; wr.renderOrder=4; zoneGroup.add(wr); g.warn=wr; }
    if(gc.id==='eoduk'){
      const eye=G3.plane(3.4,3.4,G3.glowTex('eye','255,70,50'),gx,ly+2.1,0.28,{transparent:true,additive:true,opacity:0.30,depthWrite:false}); zoneGroup.add(eye); g.eyeGlow=eye;
    }
    if(gc.id==='yanari'){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1,0.05,5,28),new THREE.MeshBasicMaterial({color:0x8fd8cc,transparent:true,opacity:0.8}));
      ring.position.set(gx,ly+1.0,0.42); zoneGroup.add(ring); g.ringMesh=ring; ghostRings.push({mesh:ring});
    }
    if(gc.id==='mul'){
      const glow=G3.plane(2.8,1.8,G3.glowTex('mul','90,200,210'),gx,ly+0.5,0.24,{transparent:true,additive:true,opacity:0.38,depthWrite:false}); zoneGroup.add(glow); g.mulGlow=glow;
    }
    N.ghosts.push(g);
  });
  if(playerSpr) fxGroup.add(playerSpr.root);
  rebuildInters();
  updateSealVisual();
  /* 구역 진입 시 자동 2F 표기용 */
  updateNightHud(true);
}
function rebuildInters(){
  const z=N.cfg; if(!z) return;
  N.inters=[];
  N.inters.push({type:'exit',x:X(z.exitPx),y:Y_1F,r:1.5});
  N.inters.push({type:'seal',x:X(z.sealPx),y:Y_1F,r:1.5});
  N.chests.forEach(c=>{ if(!c.open) N.inters.push({type:'chest',x:c.x,y:c.y,r:1.5,ref:c}); });
  N.notes.forEach(n=>{ if(!n.taken) N.inters.push({type:'note',x:n.x,y:n.y,r:1.4,ref:n}); });
  N.ghosts.forEach(g=>{ if(g.alive && g.id==='chwujun') N.inters.push({type:'talk',x:g.x,y:g.y,r:2.0,ref:g}); });
  (z.doors||[]).forEach((d,i)=>{ N.inters.push({type:'door',x:X(d.px),y:floorY(d.f),r:1.4,ref:{room:d,idx:i}}); });
}
function updateSealVisual(){
  const open=N.allSealed;
  if(sealDisc){ sealDisc.material.map=G3.runeTex(open); sealDisc.material.needsUpdate=true; }
  if(sealCore){ sealCore.material.map=G3.glowTex(open?'sealCoreO':'sealCore',open?'120,230,220':'255,90,70'); sealCore.material.needsUpdate=true; }
  if(sealGlow){ sealGlow.material.map=G3.glowTex(open?'sealGlowO':'sealGlow',open?'110,220,210':'255,70,60'); sealGlow.material.needsUpdate=true; sealGlow.material.opacity=open?0.70:0.45; }
  if(sealLight){ sealLight.color.setHex(open?0x8fd8cc:0xff5a4a); sealLight.intensity=open?2.2:1.3; }
}

/* ================= 로비 ================= */
function renderLobby(){
  const el=document.getElementById('zoneList'); if(!el) return;
  let html='<div class="lobby-head">창궐 구역 · 밤의 단면도</div>';
  A.ZONES.forEach(z=>{
    const cleared=G.clear[z.id]; const cfg=ZCFG[z.id]; const gnames=(z.ghosts||[]).map(k=>GHOSTS_NAME(k)).join(' · ');
    const thumb=(z.ghosts||[])[0]||'eoduk';
    html+='<button class="zone-card '+(z.locked?'locked':'')+'" data-zone="'+z.id+'">'+
      '<span class="zc-thumb">'+thumbSvg(thumb)+'</span>'+
      '<span class="zc-body"><b>'+z.name+(cleared?' <span style="color:#8fd8cc;font-size:11px">정화 완료</span>':'')+'</b>'+
      '<small>'+z.desc+'</small><small style="color:#d9b678">출몰: '+(gnames||'—')+' · '+(cfg?cfg.depth.join(' / '):'')+'</small></span>'+
      '<span class="zc-tag">'+(z.locked?'봉인':'잠입')+'</span></button>';
  });
  el.innerHTML=html;
  el.querySelectorAll('.zone-card').forEach(b=>{ b.onclick=()=>{ const zid=b.dataset.zone; const z=A.ZONES.find(q=>q.id===zid); if(z.locked){ snd('deny'); A.toast('아직 봉인된 구역이다'); return; } startRun(zid); }; });
}
function GHOSTS_NAME(k){ return (GHD[k]&&GHD[k].name)||(A.GHOSTS[k]&&A.GHOSTS[k].name)||k; }
function thumbSvg(k){
  const d=GHD[k]; if(!d) return PX.svg('unknown');
  if(d.url) return '<img src="'+d.url+'" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated">';
  return PX.svgSpr(PX.ghosts[d.mat]||PX.ghosts.unknown);
}

/* ================= RUN ================= */
function setZoneMover(zid){
  const z=ZCFG[zid];
  mover.platforms=[
    {x0:X(PX_LEFT),x1:X(PX_RIGHT),y:Y_1F},
    {x0:X(PX_2F_LEFT),x1:X(PX_RIGHT),y:Y_2F},
    {x0:X(PX_LAND0),x1:X(PX_LAND1+1),y:Y(PY_LAND)}
  ];
  mover.stairs=[
    {x0:X(PX_LAND1),x1:X(PX_STAIR_2F),y0:Y(PY_LAND),y1:Y_2F,gate:'up'},
    {x0:X(PX_LAND1),x1:X(PX_STAIR_TOP),y0:Y(PY_LAND),y1:Y_1F}
  ];
  mover.ladders=[{x:X(PX_LADDER),w:0.5,y0:Y_1F,y1:Y_2F}];
  mover.blockers=[{x0:X(z.sealPx)-0.55,x1:WW+5,y0:-4,y1:30}].concat(N.curses.map(c=>({x0:c.x-0.38,x1:c.x+0.38,y0:c.y,y1:c.y+2.2})));
  mover.minX=X(PX_LEFT); mover.maxX=X(PX_RIGHT-2); mover.stepUp=1.05;
}
function startRun(zid){
  if(!ZCFG[zid]) return;
  SND.resume(); snd('siren');
  flashFade(()=>{
    const z=ZCFG[zid];
    N.zone=zid; N.t=0; N.px=X(z.spawn.px); N.py=floorY(z.spawn.f); N.dir=1; N.walk=0; N.moving=false;
    N.flashOn=true; N.maxBat=A.maxBattery(); N.battery=N.maxBat; N.stamina=100;
    N.bag=[]; N.bagCap=A.bagCap(); N.weightCap=12+(G.up.bag-1)*2;
    const kit=A.orudaKit();
    N.ofuda={basic:kit.ofuda+G.tali.basic,stun:G.tali.stun,fire:G.tali.fire,thunder:G.tali.thunder};
    N.sel='basic'; N.salt=kit.salt;
    N.projs.forEach(p=>{ if(p.mesh.parent) p.mesh.parent.remove(p.mesh); }); N.projs=[];
    N.saltLines.forEach(s=>{ if(s.mesh.parent) s.mesh.parent.remove(s.mesh); if(s.glow&&s.glow.parent) s.glow.parent.remove(s.glow); }); N.saltLines=[];
    N.floats.forEach(f=>{ if(f.m.parent) f.m.parent.remove(f.m); }); N.floats=[];
    N.parts.forEach(p=>{ if(p.m.parent) p.m.parent.remove(p.m); }); N.parts=[];
    N.shake=0; N.white=0; N.vigT=0; N.hitCd=0; N.lastLoot=null; N.nearInter=null; N.sealPulse=0; N.animT=0; N.hitstop=0; N.sucks=[];
    buildZone(zid);
    if(!mover) mover=G3.createMover({platforms:[],stairs:[],blockers:[],ladders:[],minX:0.6,maxX:WW-0.6,stepUp:1.05});
    setZoneMover(zid);
    mover.reset(N.px,N.py);
    document.getElementById('nightLobby').style.display='none';
    document.getElementById('nightPlay').hidden=false;
    N.inRun=true;
    G3.setMode('night-run');
    SND.setSpace('night');
    N.camX=clampCamX(N.px); N.camY=camYFor();
    const nv=document.getElementById('nightVig'); if(nv) nv.style.display='block';
    updateQuickSlots(); refreshLootCard(); updateNightHud(true); drawMinimap();
    resized=false; resize();
    A.toast(ZCFG[zid].name+' — 원혼을 봉인하고 봉인문으로 가라',2200);
    N.last=performance.now();
  });
}
function clampCamX(x){ const cw=clampCamX.w||WW; return WW<=cw ? WW/2 : Math.max(cw/2, Math.min(WW-cw/2, x)); }
function camYFor(){ return (N.visH>=WH)? WH/2 : Math.max(N.visH/2, Math.min(WH-N.visH/2, 3.2)); }
function flashFade(mid){
  const f=document.getElementById('fade'); if(!f){ try{mid();}catch(e){console.error(e);} return; }
  f.classList.add('on');
  setTimeout(()=>{ try{ mid(); }catch(e){ console.error(e); } setTimeout(()=>f.classList.remove('on'),140); }, 360);
}
function exitToLobby(){
  N.inRun=false; N.active=false; G3.onInteract=null; G3.Prompt.set(null);
  document.getElementById('nightPlay').hidden=true;
  document.getElementById('nightLobby').style.display='block';
  const nv=document.getElementById('nightVig'); if(nv) nv.style.display='none';
  if(document.body.dataset.mode==='night-run'||document.body.dataset.mode==='night-lobby') G3.setMode('night-lobby');
  renderLobby(); SND.setSpace('day');
}
function nextZoneId(){
  const i=ZORDER.indexOf(N.zone); for(let k=i+1;k<ZORDER.length;k++){ const zz=A.ZONES.find(q=>q.id===ZORDER[k]); if(zz && !zz.locked && ZCFG[ZORDER[k]]) return ZORDER[k]; } return null;
}
function finishRun(collapsed, manual){
  if(!N.inRun) return;
  N.inRun=false; G3.onInteract=null; G3.Prompt.set(null);
  if(N.inRoom){ N.inRoom=null; if(roomGroup){ disposeGroup(roomGroup); roomGroup=null; } }
  const kept=[], lost=[];
  N.bag.forEach((it,i)=>{ if(!collapsed || i===0) kept.push(it); else lost.push(it); });
  const gains={};
  kept.forEach(it=>{ const k=it.kind==='frag'?'frag_'+it.id:it.id; gains[k]=(gains[k]||0)+(it.n||1); });
  Object.keys(gains).forEach(k=>{ if(k.indexOf('frag_')===0){ const id=k.slice(5); G.frag[id]+=gains[k]; G.sv.frag(id); } else A.addMat(k,gains[k]); });
  ['stun','fire','thunder'].forEach(k=>{ G.tali[k]=N.ofuda[k]; G.sv.tali(k); });
  const allSealed=N.ghosts.every(g=>!g.alive);
  if(allSealed){ G.clear[N.zone]=true; G.sv.clear(N.zone); }
  G.stat.runs++; G.sv.stat();
  SND.setSpace('day'); snd(allSealed?'fanfare':'back');
  renderResultModal(kept,lost,allSealed,collapsed,manual);
}
function starIcons(n){ let s=''; for(let i=0;i<3;i++) s+=PX.icon(i<n?'star':'star0'); return s; }
function nameOf(it){ if(it.kind==='frag') return FRAGNAME[it.id]||'부적 조각'; return MATNAME[it.id]||it.id; }
function renderResultModal(kept,lost,allSealed,collapsed,manual){
  const zname=ZCFG[N.zone].name;
  const ghtml=N.ghosts.map(g=>'<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.12);font-size:12.5px"><span>'+g.def.name+'</span><span>'+(g.alive?'미봉인':'<span style="display:inline-flex;width:18px;height:18px;vertical-align:middle">'+starIcons(g.star||1)+'</span> '+(g.star===3?'3성 성불':g.star===2?'2성 봉인':'1성 퇴치'))+'</span></div>').join('');
  const lootHtml=kept.length? kept.map(it=>'<span class="mat-chip ok">'+nameOf(it)+(it.n>1?' x'+it.n:'')+'</span>').join('') : '<span style="color:#93b3b0">없음</span>';
  const lostHtml=lost.length? lost.map(it=>'<span class="mat-chip lack">'+nameOf(it)+(it.n>1?' x'+it.n:'')+'</span>').join('') : '';
  const html='<div style="text-align:center;margin-bottom:6px"><img src="assets/seongji-front.png" style="height:92px;image-rendering:pixelated;object-fit:contain">'+
    '<h3 style="margin:4px 0 2px;color:'+(collapsed?'#ff8a8a':'#ffe4b5')+'">'+(collapsed?'배터리 방전 — 기절 복귀':(allSealed?'구역 정화 완료!':(manual?'철수 완료':'탐색 종료')))+'</h3>'+
    '<p style="margin:0">'+zname+'</p></div>'+ghtml+
    '<p style="margin-top:8px;font-size:11.5px;color:#93b3b0">'+(collapsed?'전리품 1개만 챙기고 돌아왔다. 도감·돈·진행도는 그대로 — 다시 들어가면 된다.':'오싹한 밤이었다.')+'</p>'+
    '<div class="mats" style="margin-top:6px">'+lootHtml+'</div>'+(lostHtml?'<p style="font-size:11px;margin-top:6px">유실:</p><div class="mats">'+lostHtml+'</div>':'')+
    '<div class="mrow"><button class="btn btn-gold" id="resBack">복덕방으로 돌아가기</button></div>';
  const m=A.openModal(html,{cls:'p-wood',title:'밤 · 창궐 구역 결과'});
  m.body.parentElement.querySelector('#resBack').onclick=()=>{ A.closeModal(); flashFade(()=>{ exitToLobby(); A.UI.show('day'); }); };
}

/* ================= 액션: 부적 · 손전등 · 소금 ================= */
function cycleSel(){
  const own=TALI_KEYS.filter(k=>k==='basic'||N.ofuda[k]>0);
  let i=own.indexOf(N.sel); i=(i+1)%own.length; N.sel=own[i];
  snd('tap'); A.toast('부적 선택: '+A.TALI[N.sel].name); updateQuickSlots();
}
function selectSel(k){ if(N.ofuda[k]<=0){ snd('deny'); return; } N.sel=k; snd('tap'); updateQuickSlots(); }
function throwOfuda(){
  if(!N.inRun) return;
  const type=N.sel;
  if(N.ofuda[type]<=0){ snd('deny'); if(type!=='basic'){ N.sel='basic'; updateQuickSlots(); } return; }
  N.ofuda[type]--;
  const tex=G3.canvasTex('proj_'+type+'_'+((N.t*10)|0),PX.tali[type].w*2,PX.tali[type].h*2,(x)=>{ PX.drawSpr(x,PX.tali[type],0,0,2); });
  const m=G3.plane(0.72,0.72,tex,0,0,0.62,{transparent:true,depthWrite:false});
  fxGroup.add(m);
  N.projs.push({x:N.px+N.dir*0.5,y:N.py+1.15,vx:N.dir*12.5,vy:0,ttl:0.8,type:type,mesh:m,rot:0});
  snd('throw'); burst(N.px+N.dir*0.45,N.py+1.15,0xd9b678,5,1.6);
  updateQuickSlots();
}
function actionSalt(){
  if(!N.inRun) return;
  if(N.salt<=0){ snd('deny'); A.toast('소금이 다 떨어졌다'); return; }
  const cu=(N.curses||[]).find(c=>!c.cleared && Math.abs(c.y-N.py)<1.6 && Math.abs(c.x-N.px)<2.4);
  if(cu){
    N.salt--; cu.cleared=true; snd('seal2'); burst(cu.x,cu.y+1.2,0xfff0d0,18,2.6);
    cu.g.visible=false;
    mover.blockers=mover.blockers.filter(b=>Math.abs(b.x0-(cu.x-0.38))>0.05);
    A.toast('소금 정화! 저주가 걷히고 통로가 열렸다'); flt('정화!',cu.x,cu.y+1.8,'#e6e2ce',16);
    updateQuickSlots(); return;
  }
  N.salt--; snd('collect');
  const x=N.px+N.dir*1.6; const y=N.py;
  const m=G3.plane(0.24,1.7,0xe6e2ce,x,y+0.85,0.3,{transparent:true,depthWrite:false}); m.material.opacity=0.9; fxGroup.add(m);
  const glow=G3.plane(1.6,2.4,G3.glowTex('salt','255,250,235'),x,y+0.8,0.5,{transparent:true,additive:true,opacity:0.5,depthWrite:false}); fxGroup.add(glow);
  N.saltLines.push({x:x,y:y,ttl:14,mesh:m,glow:glow});
  flt('소금선',N.px,N.py+1.7,'#e6e2ce',14);
  updateQuickSlots();
}
function toggleFlash(){
  if(!N.inRun) return; N.flashOn=!N.flashOn; snd('flash'); updateQuickSlots();
}
function hitPlayer(dmg,fromX,msg){
  if(N.hitCd>0) return; N.hitCd=0.9;
  N.battery=Math.max(0,N.battery-dmg); N.shake=1; N.white=0.8; N.vigT=1.6;
  const d=(N.px>=fromX)?1:-1; mover.x=clamp(mover.x+d*0.9,X(PX_LEFT),X(PX_RIGHT)); N.px=mover.x;
  snd('hit'); flt(msg||'피격!',N.px,N.py+1.8,'#ff5a4a',16);
  if(N.battery<=0) collapse();
}
function collapse(){ if(!N.inRun) return; finishRun(true); }

/* ================= 봉인 ================= */
function addToBag(kind,id,n){
  n=n||1; const w=wOf(kind,id)*n;
  const cur=bagWeight();
  if(cur+w>N.weightCap+0.001){
    const cash=Math.round((kind==='frag'?2500:3500)*n);
    A.addMoney(cash); A.toast('가방 초과 — '+nameOf({kind:kind,id:id})+' x'+n+' 현금 '+A.fmt(cash)+' 환전');
    return {cash:cash};
  }
  N.bag.push({kind:kind,id:id,n:n}); return {added:true};
}
function bagWeight(){ let s=0; N.bag.forEach(it=>{ s+=wOf(it.kind,it.id)*(it.n||1); }); return Math.round(s*10)/10; }
function bagCount(kind,id){ let n=0; N.bag.forEach(it=>{ if(it.kind===kind&&it.id===id) n+=it.n||1; }); return n; }
function consumeBag(kind,id,n){ for(const it of N.bag){ if(it.kind===kind&&it.id===id){ const d=Math.min(it.n||1,n); it.n-=d; n-=d; if(it.n<=0) N.bag=N.bag.filter(q=>q!==it); if(n<=0) break; } } }
function seal(g,star,how){
  if(!g.alive) return;
  g.alive=false; g.star=star; g.sealedT=0.001; N.sealCount++;
  N.white=1; N.shake=1; N.hitstop=star===3?0.09:0.06; snd(star===3?'seal3':star===2?'seal2':'seal1');
  for(let i=0;i<12;i++){
    const pm=G3.plane(0.16,0.16,G3.glowTex('suck',star===3?'255,220,140':'120,240,220'),0,0,0,{transparent:true,additive:true,depthWrite:false});
    pm.position.set(g.x+(Math.random()-0.5)*0.9, g.y+g.def.h*0.5+(Math.random()-0.5)*0.9, 0.6);
    fxGroup.add(pm);
    N.sucks.push({m:pm, x0:pm.position.x, y0:pm.position.y, t:0, life:0.38+Math.random()*0.22});
  }
  flt((star===3?'3성 성불! ':star===2?'2성 봉인! ':'1성 퇴치! ')+g.def.name,g.x,g.y+g.def.h*0.8,star===3?'#d9b678':star===2?'#8fd8cc':'#ff8a8a',16);
  burst(g.x,g.y+g.def.h*0.55,star===3?0xd9b678:0x8fd8cc,16,3);
  const before=G.codex[g.id]||0;
  if(star>=3) A.setCodex(g.id,3); else if(star>=2){ if(before<2) A.setCodex(g.id,2); } else if(before===0) A.setCodex(g.id,1);
  const drops=Object.assign({},A.GHOSTS[g.id].drop||{});
  let added=[]; let wt=0;
  Object.keys(drops).forEach(k=>{ let n=drops[k]; if(star===3)n+=1; if(star===1)n=Math.max(1,Math.floor(n/2)); const r=addToBag('mat',k,n); if(r.added){ added.push((MATNAME[k]||k)+' x'+n); wt+=wOf('mat',k)*n; } });
  const fk=TALI_KEYS[Math.floor(Math.random()*4)]; const rf=addToBag('frag',fk,1); if(rf.added){ added.push('부적 조각'); wt+=0.1; }
  g.dropped=added;
  A.toast(g.def.name+' — '+(star===3?'3성 성불':star===2?'2성 봉인':'1성 퇴치')+(added.length?' ('+added.join(', ')+')':''));
  const loot={name:g.def.name,thumb:g.def.url?('<img src="'+g.def.url+'">'):PX.svgSpr(PX.ghosts[g.def.mat]),rank:g.def.rank,stars:star,weight:Math.max(0.1,Math.round(wt*10)/10)};
  showLoot(loot);
  rebuildInters();
  if(N.ghosts.every(q=>!q.alive)){ N.allSealed=true; updateSealVisual(); snd('fanfare'); A.toast('모든 원혼을 봉인했다 — 봉인문이 열린다!',2600); }
}
function resolveHit(g,type){
  if(!g.alive) return;
  g.hitFlash=0.22; N.white=0.45; N.hitstop=Math.max(N.hitstop,0.04);
  if(g.id==='mul'){ snd('deny'); flt('부적이 통하지 않는다!',g.x,g.y+1.9,'#ff9a9a',14); A.toast('물귀신 — 소금(G)을 그어라!'); return; }
  if(g.id==='hongkong'){ snd('deny'); flt('닿지 않는다…',g.x,g.y+2.0,'#ff9a9a',14); A.toast('홍콩할매 — 등을 보이고 6초를 버텨라'); return; }
  if(g.id==='chwujun'){ flt('말을 걸어 달라…',g.x,g.y+1.8,'#d9b678',12); A.toast('201호 취준생 — 부적 대신 말을 걸어요'); return; }
  if(g.id==='jangsan'){
    if(type==='stun'){ g.stun=4; snd('seal2'); flt('속박!',g.x,g.y+2.4,'#b8a6d8',16); return; }
    if(type==='fire'){ g.burn=4.5; snd('hit'); flt('화상!',g.x,g.y+2.4,'#e3a35e',16); return; }
    g.hp--; g.stun=0.7; snd('hit');
    if(g.hp<=0){ seal(g, g.hitCount>=3?2:3); }
    else { flt('흔들린다! 남은 '+g.hp+'발',g.x,g.y+2.4,'#d9b678',15); }
    return;
  }
  if(g.id==='yanari'){
    if(g.ring>0.34 && g.ring<0.68){ g.hits++; snd('pick'); flt('딱! ('+g.hits+'/3)',g.x,g.y+1.5,'#8fd8cc',14);
      if(g.hits>=3) seal(g, g.miss===0?3:2); }
    else { g.miss++; N.battery=Math.max(0,N.battery-4); snd('deny'); flt('박자 놓침',g.x,g.y+1.5,'#ff8a8a',12); N.vigT=1; if(N.battery<=0) collapse(); }
    return;
  }
  if(type==='stun'){ g.stun=6; snd('seal2'); flt('속박!',g.x,g.y+1.6,'#b8a6d8',16); A.toast(g.def.name+' 속박 — 다음 부적으로 3성!'); return; }
  if(type==='fire'){ g.burn=2.5; snd('hit'); flt('화상!',g.x,g.y+1.6,'#e3a35e',16); return; }
  if(type==='thunder'){
    N.ghosts.forEach(q=>{ if(q.alive && ['mul','hongkong','chwujun'].indexOf(q.id)<0 && Math.abs(q.x-g.x)<3.6 && Math.abs(q.y-g.y)<2.4 && q.id!=='jangsan'){ seal(q, q.stun>0?3:2); } });
    snd('seal2'); return;
  }
  if(g.id==='eoduk'){ const star=g.stun>0?3:(g.maxRage<0.25?3:(g.rage>0.65?1:2)); seal(g,star); }
  else if(g.id==='dalgyal'){ const star=g.stun>0?3:(g.touched?1:(!N.flashOn?3:2)); if(g.touched) g.hitCount=1; seal(g,star); }
}
function talkChwujun(g){
  A.DLG.play([
    {who:'seongji',name:'유성지',port:'seongji',voice:'seongji',text:'…여기 있었어요. 201호. 계속 같은 화면만 보고 있던데.'},
    {who:'chwujun',name:'201호 취준생',port:'surviving',voice:'ghost',text:'…문자가 와야 하는데. 몇 년째 안 와요. 읽어 주실 수 있어요?'},
    {who:'seongji',name:'유성지',port:'seongji',voice:'seongji',text:'"합격입니다." …한 줄이네요. 들었어요? 합격이래요.'},
    {who:'chwujun',name:'201호 취준생',port:'surviving',voice:'ghost',text:'…아. 다행이다. 이제 좀 자도 되겠네요. 고맙습니다.'}
  ], ()=>{ if(g.alive){ seal(g,3); A.setCodex('chwujun',3); } });
}

/* ================= 201호 숨은 방 (bg-room201-grid.png · 480×270) ================= */
const ROOM_PX={ exit:52, clue1:205, clue2:368, safe:433 };
function roomPoolFor(ri){ const pool=['salt','wax','hanji','mugwort','ward','brass','glass','vib','doll','knot','bandage','white','ink']; const zi=ZORDER.indexOf(N.zone); return [pool[(zi*7+ri*3)%pool.length], pool[(zi*5+ri*5+2)%pool.length]]; }
function roomNoteTxt(zi, idx, label, which){ const hints=['창궐 0일차 — 마을의 불이 하나씩 꺼지고, 이 빌라의 붉은 등만 남았다.','결계등은 귀신을 쫓는 불이 아니라, 밖의 것들이 너를 못 보게 가려 주는 불이다.','성불은 쫓아내는 게 아니다. 못 다 한 말을 끝내 주는 것이다.','봉인문은 모든 원혼이 잠든 뒤에야 열린다.','장산범은 산의 이름을 먹고 자란다. 두 번 부르면 대답하지 마라.']; const i=(zi*2+idx+(which||0))%hints.length; return '['+label+' 단서] '+hints[i]; }
function enterRoom(rm, idx){
  if(N.inRoom) return;
  snd('open');
  flashFade(()=>{
    const retX=N.px, retY=N.py;
    N.inRoom={label:rm.label, idx:idx, retX:retX, retY:retY};
    if(zoneGroup) zoneGroup.visible=false;
    buildRoom(rm, idx);
    mover.platforms=[{x0:X(20),x1:X(468),y:Y_ROOM}]; mover.stairs=[]; mover.ladders=[]; mover.blockers=[];
    mover.minX=X(24); mover.maxX=X(466); mover.stepUp=1.05; mover.reset(X(96), Y_ROOM);
    N.px=X(96); N.py=Y_ROOM; N.camX=clampCamX(N.px); N.camY=camYFor(); N.dir=1;
    A.toast(rm.label+' — 철문이 열렸다', 1800);
    updateNightHud(true);
  });
}
function leaveRoom(){
  if(!N.inRoom) return;
  const r=N.inRoom;
  flashFade(()=>{
    N.inRoom=null;
    if(roomGroup){ disposeGroup(roomGroup); roomGroup=null; }
    if(zoneGroup) zoneGroup.visible=true;
    setZoneMover(N.zone);
    mover.reset(r.retX, r.retY);
    N.px=r.retX; N.py=r.retY; N.camX=clampCamX(N.px); N.camY=camYFor();
    N.roomInters=[]; N.roomState=[];
    rebuildInters();
  });
}
function roomMarker(kind, px, py){
  const col = kind==='exit' ? '140,216,204' : '217,182,120';
  const tex=G3.canvasTex('rmmk_'+kind,16,16,(x)=>{ x.clearRect(0,0,16,16); x.fillStyle='rgba('+col+',0.95)'; x.fillRect(7,1,2,2); x.fillRect(6,3,4,2); x.fillRect(5,5,6,2); x.fillRect(4,7,8,2); x.fillRect(5,9,6,2); x.fillRect(6,11,4,2); x.fillRect(7,13,2,2); x.fillStyle='rgba(255,255,255,0.9)'; x.fillRect(7,6,2,4); });
  const m=G3.plane(0.55,0.55,tex,X(px),Y(py),0.45,{transparent:true,depthWrite:false,additive:true});
  roomGroup.add(m); return m;
}
function buildRoom(rm, idx){
  if(roomGroup) disposeGroup(roomGroup);
  roomGroup=new THREE.Group(); scene.add(roomGroup);
  const zi=ZORDER.indexOf(N.zone); const P=N.cfg.pal;
  roomBg=G3.bgPlane('assets/bg-room201-grid.png'); roomBg.material.color.setHex(P.tint); roomGroup.add(roomBg);
  /* 형광등 글로우 (천장 형광등 px 190..290, y≈64) */
  roomTubeGlow=G3.plane(4.6,1.8,G3.glowTex('rtube','208,240,230'),X(240),Y(64)-0.2,0.22,{transparent:true,additive:true,depthWrite:false,fog:false});
  roomTubeGlow.material.opacity=0.42; roomGroup.add(roomTubeGlow);
  /* 조명 */
  const rl=new THREE.PointLight(0xc8ece4,1.6,12,1.5); rl.position.set(X(240),Y(110),3.0); roomGroup.add(rl);
  const rl2=new THREE.PointLight(0xffe0b0,0.9,6,1.7); rl2.position.set(X(388),Y(160),2.4); roomGroup.add(rl2);
  N.roomState=[]; N.roomInters=[];
  /* 왼쪽 철문 — E 나가기 */
  const ex={type:'rmexit',px:ROOM_PX.exit,py:ROOM_FLOOR_PY,x:X(ROOM_PX.exit),y:Y_ROOM,r:1.3,marker:roomMarker('exit',ROOM_PX.exit,128)};
  N.roomState.push(ex); N.roomInters.push(ex);
  /* 중앙 매트리스 / 거울 — 단서 */
  const c1={type:'rmnote',key:'mattress',px:ROOM_PX.clue1,py:196,x:X(ROOM_PX.clue1),y:Y_ROOM,r:1.5,taken:false,txt:roomNoteTxt(zi,idx,rm.label,0),marker:roomMarker('clue',ROOM_PX.clue1,166)};
  N.roomState.push(c1); N.roomInters.push(c1);
  /* 책상 노트북 — 수첩/단서 (+오래된 열쇠) */
  const c2={type:'rmchest',key:'laptop',px:ROOM_PX.clue2,py:160,x:X(ROOM_PX.clue2),y:Y_ROOM,r:1.5,taken:false,txt:roomNoteTxt(zi,idx,rm.label,1),marker:roomMarker('clue',ROOM_PX.clue2,128)};
  N.roomState.push(c2); N.roomInters.push(c2);
  /* 우측 하단 쇠사슬 금고 — 열쇠/보물 */
  const sf={type:'rmsafe',px:ROOM_PX.safe,py:214,x:X(ROOM_PX.safe),y:Y_ROOM,r:1.5,open:false,marker:roomMarker('clue',ROOM_PX.safe,176)};
  N.roomState.push(sf); N.roomInters.push(sf);
  updateNightHud(true);
}

/* ================= 상호작용 ================= */
function findInter(){
  const list=N.inRoom?N.roomInters:(N.inters||[]);
  let best=null,bd=1e9;
  for(const it of list){
    if(it.y===undefined||it.dead) continue;
    if(Math.abs(it.y-N.py)>1.6) continue;
    const d=Math.abs(it.x-N.px);
    if(d<it.r && d<bd){ bd=d; best=it; }
  }
  return best;
}
function interactLabel(it){
  if(!it) return null;
  if(it.type==='door'){ const rm=it.ref.room; return rm.label+' — 부적 철문 열기'; }
  if(it.type==='rmexit') return '철문 열고 나가기';
  if(it.type==='rmnote') return it.taken ? null : '매트리스·거울 — 단서 조사';
  if(it.type==='rmchest') return it.taken ? null : '책상 노트북 — 수첩 확인';
  if(it.type==='rmsafe') return it.open ? null : ((G.mat.key||0)>0||bagCount('mat','key')>0?'쇠사슬 금고 열기 — 오래된 열쇠 사용':'쇠사슬 금고 — 오래된 열쇠 필요');
  if(it.type==='exit') return '철수 — 복덕방으로';
  if(it.type==='seal'){ if(!N.allSealed){ const rem=N.ghosts.filter(g=>g.alive).length; return '봉인문 — 남은 원혼 '+rem; } const nz=nextZoneId(); return nz?('봉인문 — '+ZCFG[nz].name+'로'):'봉인문 — 정산'; }
  if(it.type==='chest') return it.ref&&it.ref.big?'침수 보물함 열기 — 대박!':'전리품 상자 열기';
  if(it.type==='note') return '빛나는 단서 줍기';
  if(it.type==='talk') return it.ref.def.name+' — 말 걸기';
  return null;
}
function doInteract(){
  const it=N.nearInter; if(!it||!N.inRun) return;
  if(it.type==='door'){
    const rm=it.ref.room; snd('open'); enterRoom(rm, it.ref.idx); return;
  }
  if(it.type==='rmexit'){ snd('back'); leaveRoom(); return; }
  if(it.type==='rmnote'){ if(it.taken) return; it.taken=true; it.dead=true; if(it.marker) it.marker.visible=false;
    snd('collect'); burst(it.x,it.y+1.0,0xd6cfb8,10,1.8);
    const fk=TALI_KEYS[Math.floor(Math.random()*4)]; addToBag('frag',fk,1);
    A.toast(it.txt,3600);
    showLoot({name:'매트리스 속 쪽지',thumb:PX.svgSpr(PX.mats.hanji),rank:3,stars:1,weight:0.1});
    N.roomInters=N.roomInters.filter(q=>q!==it); updateNightHud(); return; }
  if(it.type==='rmchest'){ if(it.taken) return; it.taken=true; it.dead=true; if(it.marker) it.marker.visible=false;
    snd('fanfare'); burst(it.x,it.y+1.5,0xd9b678,14,2.2);
    const fk=TALI_KEYS[Math.floor(Math.random()*4)]; addToBag('frag',fk,1); addToBag('mat','key',1);
    A.toast(it.txt+' — 오래된 열쇠를 챙겼다',3800);
    showLoot({name:'노트북 속 수첩',thumb:PX.svgSpr(PX.iconMap.note),rank:3,stars:2,weight:0.4});
    N.roomInters=N.roomInters.filter(q=>q!==it); updateNightHud(); return; }
  if(it.type==='rmsafe'){ if(it.open) return;
    if(bagCount('mat','key')>0){ consumeBag('mat','key',1); }
    else if((G.mat.key||0)>0){ A.addMat('key',-1); }
    else { snd('deny'); A.toast('금고가 잠겨 있다 — 오래된 열쇠가 필요하다'); return; }
    it.open=true; it.dead=true; if(it.marker) it.marker.visible=false; snd('fanfare'); burst(it.x,it.y+1.2,0xd9b678,22,3);
    let got=[]; ['crystal','ward','brass'].forEach(k=>{ if(addToBag('mat',k,2).added) got.push(MATNAME[k]+' x2'); });
    addToBag('frag',TALI_KEYS[Math.floor(Math.random()*4)],2); A.addMoney(25000);
    A.toast('금고 개방! — '+(got.join(', ')||'환전')+' · 현금 ₩25,000');
    showLoot({name:'쇠사슬 금고의 보물',thumb:PX.svgSpr(PX.mats.crystal),rank:5,stars:3,weight:2.0});
    N.roomInters=N.roomInters.filter(q=>q!==it); updateNightHud(); return; }
  if(it.type==='exit'){ snd('back'); finishRun(false,true); return; }
  if(it.type==='seal'){
    if(!N.allSealed){ snd('deny'); N.sealPulse=1; A.toast('봉인문이 굳게 닫혀 있다 — 남은 원혼 '+N.ghosts.filter(g=>g.alive).length); return; }
    const nz=nextZoneId(); snd('open');
    if(nz){ flashFade(()=>{ A.toast('봉인문이 열렸다 — '+ZCFG[nz].name,2200); startRun(nz); }); }
    else finishRun(false,false);
    return;
  }
  if(it.type==='chest'){
    const c=it.ref; if(c.open) return; c.open=true; c.dead=true; if(c.bub) c.bub.visible=false;
    c.glow.material.opacity=0.15; if(c.ic) c.ic.material.opacity=0.45;
    snd('open'); burst(c.x,c.y+0.9,0xd9b678,12,2.2);
    let got=[]; let wt=0;
    c.pool.forEach((k,i)=>{ const n=1+(i===0?1:0); const r=addToBag('mat',k,n); if(r.added){ got.push((MATNAME[k]||k)+' x'+n); wt+=wOf('mat',k)*n; } });
    if(Math.random()<0.5){ const fk=TALI_KEYS[Math.floor(Math.random()*4)]; if(addToBag('frag',fk,1).added){ got.push('부적 조각'); wt+=0.1; } }
    A.toast('상자 개방 — '+(got.join(', ')||'환전'));
    if(got.length) showLoot({name:c.big?'침수 보물함':(MATNAME[c.pool[0]]||'전리품'),thumb:PX.svgSpr(PX.mats[c.pool[0]]),rank:c.big?5:2,stars:c.big?3:2,weight:Math.max(0.1,Math.round(wt*10)/10)});
    rebuildInters(); updateNightHud();
    return;
  }
  if(it.type==='note'){
    const n=it.ref; n.taken=true; n.dead=true; n.g.visible=false;
    snd('collect'); burst(n.x,n.y+1.0,0xcfe8e0,10,1.8);
    const fk=TALI_KEYS[Math.floor(Math.random()*4)]; addToBag('frag',fk,1);
    A.toast('단서 — '+n.txt,3400);
    showLoot({name:'빛나는 단서',thumb:PX.svgSpr(PX.mats['frag_'+fk]),rank:3,stars:1,weight:0.1});
    rebuildInters(); updateNightHud();
    return;
  }
  if(it.type==='talk'){ const g=it.ref; if(g.alive){ snd('open'); talkChwujun(g); } return; }
}

/* ================= 프레임 업데이트 ================= */
function update(dt){
  N.t+=dt; if(N.hitCd>0) N.hitCd-=dt; if(N.vigT>0) N.vigT-=dt;
  if(N.hitstop>0){ N.hitstop-=dt; return; }
  const inX=G3.Input.ax(), inY=G3.Input.ay();
  const sp0=clamp(Math.hypot(inX,inY),0,1);
  const wantSprint=(G3.Input.sprint()||sp0>0.92) && sp0>0.3 && N.stamina>1;
  N.sprinting=wantSprint && N.stamina>1;
  if(N.sprinting){ N.stamina=Math.max(0,N.stamina-24*dt); } else { N.stamina=Math.min(100,N.stamina+17*dt); }
  const speed=(N.sprinting?4.3:2.65)*(mover.onRamp?0.92:1);
  mover.step(dt, inX, inY, speed);
  N.px=mover.x; N.py=mover.y; N.dir=mover.dir; N.moving=mover.moving;
  if(N.moving) N.walk+=dt*(N.sprinting?11:7.5);
  const bounce=N.moving?Math.abs(Math.sin(N.walk))*0.07:0;
  const breath=1+0.012*Math.sin(N.t*2.2);
  playerSpr.setPos(N.px,N.py+(N.sprinting?-0.01:0),0.42);
  playerSpr.plane.position.y=playerSpr.h/2+bounce;
  playerSpr.plane.scale.y=breath;
  playerSpr.plane.rotation.z=N.moving?Math.sin(N.walk)*0.035:Math.sin(N.t*1.3)*0.004;
  playerSpr.setFlip(N.dir<0);
  if(N.moving) N.animT+=dt*(N.sprinting?10:8);
  playerSpr.setFrame(N.moving?(Math.floor(N.animT)%4):0);
  playerSpr.shadows.out.scale.setScalar(1-bounce*1.4); playerSpr.shadows.inn.scale.setScalar(1-bounce*1.8);
  // battery
  N.battery-=dt*(N.flashOn?0.33:0.11);
  if(N.battery<=0){ N.battery=0; updateNightHud(); collapse(); return; }
  const flick=N.flashOn?(0.92+0.08*Math.sin(N.t*31)+ (Math.sin(N.t*7.3)>0.97?-0.25:0)):0;
  if(pLight){ pLight.position.set(N.px,N.py+1.35,1.8); pLight.intensity=N.flashOn?2.4*flick:0.7; pLight.distance=N.flashOn?9:3.6; }
  if(beam){ beam.visible=N.flashOn&&!N.inRoom; beam.position.set(N.px+N.dir*3.9,N.py+1.25,0.68); beam.scale.x=N.dir; beam.material.opacity=0.36*flick; }
  // camera (배경판 꽉 채우기)
  const visH=N.visH, visW=N.visW;
  clampCamX.w=visW; const tx=clampCamX(N.px+N.dir*0.4); const ty=camYFor();
  const lx=1-Math.pow(1-0.085,dt*60), ly2=1-Math.pow(1-0.07,dt*60);
  N.camX+=(tx-N.camX)*lx; N.camY+=(ty-N.camY)*ly2;
  N.shake=Math.max(0,N.shake-dt*5); const sh=N.shake*N.shake*0.25;
  const dist=G3.camDist(26,visH);
  camera.position.set(N.camX+(Math.random()-0.5)*sh, N.camY+(Math.random()-0.5)*sh, dist);
  camera.lookAt(N.camX,N.camY,0);
  // 물웅덩이 반사 · 잔물결
  if(puddleGlow) puddleGlow.material.opacity=0.24+0.10*Math.sin(N.t*1.7);
  puddleTops.forEach(t=>{ t.offset.x=(N.t*0.08)%1; });
  if(N.inRoom && roomTubeGlow) roomTubeGlow.material.opacity=(Math.floor(N.t*24)%17===0)?0.12:0.40+0.05*Math.sin(N.t*13);
  // 형광등 깜빡임
  for(const g of tubeGlows){ g.m.material.opacity=g.base*(0.78+0.22*Math.sin(N.t*g.sp+g.ph)); }
  if(N.flickT>0){ N.flickT-=dt; if(N.flickT<=0){ tubeGlows.forEach(o=>{ o.m.material.opacity=o.base; }); } }
  else { N.flickNext-=dt; if(N.flickNext<=0){ N.flickNext=1.8+Math.random()*3.4; N.flickT=0.07; tubeGlows.forEach(o=>{ o.m.material.opacity=o.base*0.18; }); } }
  // 부적 흔들림 · 문 표식 맥동
  for(const sw of N.sway){ if(sw.dot){ sw.m.material.opacity=0.55+0.3*Math.sin(N.t*2.8+sw.ph); sw.m.position.y=sw.baseY+Math.sin(N.t*2.8+sw.ph)*0.04; } else sw.m.rotation.z=sw.base+Math.sin(N.t*1.5+sw.ph)*0.055; }
  if(sealDisc) sealObj.rotation.z=Math.sin(N.t*0.8)*0.04;
  if(sealGlow) sealGlow.material.opacity=(N.allSealed?0.62:0.40)+Math.sin(N.t*(N.allSealed?3:6))*0.10;
  if(N.sealPulse>0){ N.sealPulse-=dt*2.5; if(sealLight) sealLight.intensity=1.3+N.sealPulse*4; }
  if(mistRing){ mistRing.position.set(N.px,N.py+0.10,0.62); mistRing.material.opacity=0.10+Math.sin(N.t*2.1)*0.04; }
  if(!N.inRoom && Math.abs(N.py-Y_1F)<0.55){ N.rippleT-=dt; if(N.rippleT<=0){ N.rippleT=0.42; const rp=ripplePool.find(r=>r.t>=r.life); if(rp){ rp.t=0; rp.life=1.1; rp.x=N.px+(Math.random()-0.5)*0.5; rp.y=N.py+0.25; rp.m.visible=true; rp.m.position.set(rp.x,rp.y,0.2); } } }
  ripplePool.forEach(rp=>{ if(rp.t<rp.life){ rp.t+=dt; const p=rp.t/rp.life; rp.m.scale.setScalar(0.5+p*2.4); rp.m.material.opacity=0.55*(1-p); if(rp.t>=rp.life) rp.m.visible=false; } });
  // dust motes
  motes.forEach(m=>{ m.mesh.position.x+=m.vx*dt; m.mesh.position.y+=m.vy*dt+Math.sin(N.t*1.3+m.ph)*0.15*dt; if(m.mesh.position.y>N.camY+visH/2+1) m.mesh.position.y=N.camY-visH/2-0.5; if(m.mesh.position.x>N.camX+visW/2+2) m.mesh.position.x-=visW+4; if(m.mesh.position.x<N.camX-visW/2-2) m.mesh.position.x+=visW+4; });
  // ghosts
  if(!N.inRoom) updateGhosts(dt);
  // projectiles
  for(const p of N.projs.slice()){
    p.ttl-=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.rot+=dt*13;
    p.mesh.position.set(p.x,p.y,0.6); p.mesh.rotation.z=p.rot;
    if(p.x<X(PX_LEFT)||p.x>X(PX_RIGHT)) p.ttl=0;
    if(p.ttl>0 && !N.inRoom){ for(const g of N.ghosts){ const hw=(g.spr&&g.spr.w?g.spr.w*0.5:0.6)+0.45; if(g.alive && Math.abs(g.x-p.x)<hw && p.y>g.y+0.1 && p.y<g.y+g.def.h+0.3){ resolveHit(g,p.type); p.ttl=0; break; } } }
    if(p.ttl<=0){ if(p.mesh.parent) p.mesh.parent.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.material.dispose(); N.projs=N.projs.filter(q=>q!==p); }
  }
  // salt lines
  for(const s of N.saltLines.slice()){
    s.ttl-=dt; const life=clamp(s.ttl/2,0,1); s.glow.material.opacity=0.5*life; s.mesh.material.opacity=life;
    if(s.ttl<=0){ if(s.mesh.parent) s.mesh.parent.remove(s.mesh); if(s.glow.parent) s.glow.parent.remove(s.glow); N.saltLines=N.saltLines.filter(q=>q!==s); }
  }
  // chests/notes bob
  N.chests.forEach(c=>{ if(!c.open){ c.glow.material.opacity=0.30+Math.sin(N.t*3+c.x)*0.12; c.g.position.y=c.y+Math.sin(N.t*2.2+c.x)*0.05; if(c.bub) c.bub.position.y=Math.sin(N.t*2.8+c.x)*0.06+c.bub.__by; } });
  N.notes.forEach(n=>{ if(!n.taken){ n.g.position.y=n.y+Math.sin(N.t*2.4+n.ph)*0.08; } });
  // 파밍 아이템
  const pickup=(it)=>{ it.taken=true; it.g.visible=false; snd('pick'); burst(it.x,it.y+0.9,0x9fe8e0,8,1.8);
    if(it.k==='frag_basic'){ addToBag('frag',TALI_KEYS[Math.floor(Math.random()*4)],1); showLoot({name:'숨겨진 부적 조각',thumb:PX.svgSpr(PX.mats.frag_basic),rank:3,stars:1,weight:0.1}); }
    else { addToBag('mat',it.k,1); flt('+'+(MATNAME[it.k]||it.k),it.x,it.y+1.3,'#d9b678',12); showLoot({name:MATNAME[it.k]||it.k,thumb:PX.svgSpr(PX.mats[it.k]),rank:2,stars:1,weight:wOf('mat',it.k)}); }
    updateNightHud(); };
  N.items.forEach(it=>{ if(it.taken) return; it.g.position.y=it.y+0.9+Math.sin(N.t*2.6+it.ph)*0.07; it.ring.rotation.z=Math.sin(N.t*1.3+it.ph)*0.25; it.ring.scale.setScalar(1+0.12*Math.sin(N.t*3.4+it.ph));
    if(Math.abs(it.x-N.px)<0.75 && Math.abs(it.y-N.py)<1.3) pickup(it); });
  N.hidden.forEach(it=>{ if(it.taken) return; it.g.visible=N.flashOn; it.g.position.y=it.y+0.9+Math.sin(N.t*2.4+it.ph)*0.09; it.ring.scale.setScalar(1+0.16*Math.sin(N.t*4+it.ph));
    if(N.flashOn && Math.abs(it.x-N.px)<0.8 && Math.abs(it.y-N.py)<1.3) pickup(it); });
  N.curses.forEach(c=>{ if(!c.cleared){ c.gl.material.opacity=0.30+Math.sin(N.t*3.2+c.i)*0.12; } });
  // room markers pulse
  if(N.inRoom){ (N.roomState||[]).forEach((it,i)=>{ if(!it.marker||!it.marker.visible) return; const s=1+0.16*Math.sin(N.t*4+i*1.3); it.marker.scale.set(s,s,1); it.marker.material.opacity=0.70+0.25*Math.sin(N.t*4+i*1.3); }); }
  for(const sp of N.sucks.slice()){ sp.t+=dt; const p=Math.min(1,sp.t/sp.life); const e=p*p; sp.m.position.x=sp.x0+(N.px-sp.x0)*e; sp.m.position.y=sp.y0+(N.py+1.15-sp.y0)*e+Math.sin(p*3.14)*0.5; sp.m.material.opacity=Math.max(0,1-p*0.8); sp.m.scale.setScalar(1-p*0.45); if(p>=1){ if(sp.m.parent) sp.m.parent.remove(sp.m); sp.m.geometry.dispose(); sp.m.material.dispose(); N.sucks=N.sucks.filter(q=>q!==sp); } }
  // wisps
  N.wisps.forEach(w=>{
    if(w.taken || N.inRoom) return;
    w.g.position.x=w.home+Math.sin(N.t*0.8+w.ph)*1.2; w.g.position.y=w.y+Math.sin(N.t*2.6+w.ph)*0.12;
    if(Math.abs(w.g.position.x-N.px)<0.8 && Math.abs(w.y-N.py)<1.4){
      w.taken=true; w.g.visible=false; snd('collect'); burst(w.g.position.x,w.y+1.2,0x8fd8cc,12,2.2);
      const fk=TALI_KEYS[Math.floor(Math.random()*4)];
      addToBag('frag',fk,1); flt('원혼 포획!',N.px,N.py+1.8,'#8fd8cc',15);
      showLoot({name:'떠도는 원혼',thumb:PX.svgSpr(PX.mats['frag_'+fk]),rank:3,stars:2,weight:0.1});
      updateNightHud();
    }
  });
  // floats & particles
  for(const f of N.floats.slice()){ f.t+=dt; f.m.position.y+=f.vy*dt; f.m.material.opacity=Math.max(0,1-f.t/f.life); if(f.t>=f.life){ if(f.m.parent) f.m.parent.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); N.floats=N.floats.filter(k=>k!==f); } }
  for(const s of N.parts.slice()){ s.t+=dt; s.vy-=3*dt; s.m.position.x+=s.vx*dt; s.m.position.y+=s.vy*dt; s.m.material.opacity=Math.max(0,1-s.t/s.life); if(s.t>=s.life){ if(s.m.parent) s.m.parent.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); N.parts=N.parts.filter(k=>k!==s); } }
  // interactions & prompt
  const it=findInter(); N.nearInter=it;
  G3.Prompt.set(interactLabel(it));
  // vignette
  const ratio=N.battery/N.maxBat; const danger=ratio<0.3||N.vigT>0;
  const vg=document.getElementById('vignette'); if(vg) vg.classList.toggle('on',danger);
  if(N.white>0){ N.white=Math.max(0,N.white-dt*4); const fw=document.getElementById('flashWhite'); if(fw) fw.style.opacity=(N.white*0.42).toFixed(3); }
  updateNightHud();
  if((N.t*100|0)%6===0) drawMinimap();
}
function updateGhosts(dt){
  const sf=(g)=>Math.abs(g.y-N.py)<2.2 && Math.abs(g.x-N.px)<9;
  for(const g of N.ghosts){
    g.phase+=dt;
    if(!g.alive){
      if(g.sealedT>0){ g.sealedT+=dt; const p=Math.min(1,g.sealedT/0.5); const sc=Math.max(0.01,1-p); g.spr.plane.scale.set(sc*g.spr.flip,sc); g.spr.plane.position.y=g.spr.h/2+p*0.8; g.spr.shadows.out.material.opacity=0.3*(1-p); if(p>=1){ g.spr.root.visible=false; g.sealedT=0; if(g.ringMesh)g.ringMesh.visible=false; if(g.eyeGlow)g.eyeGlow.visible=false; if(g.mulGlow)g.mulGlow.visible=false; } }
      continue;
    }
    if(g.hitFlash>0){ g.hitFlash-=dt; const sc=1+g.hitFlash*0.9; g.spr.plane.scale.set(sc*g.spr.flip,sc); }
    const dx=N.px-g.x, adx=Math.abs(dx), dirToP=dx>0?1:-1;
    const sameF=Math.abs(g.y-N.py)<2.2;
    const facingHim = sameF && adx<8 && ((N.dir>0&&dx>0)||(N.dir<0&&dx<0));
    const inBeam=N.flashOn && facingHim && adx<7.2;
    if(adx<6 && sameF && (G.codex[g.id]||0)<1){ A.setCodex(g.id,1); A.toast('목격 — '+g.def.name); }
    if(g.stun>0){ g.stun-=dt; }
    else if(g.burn>0){ g.burn-=dt; if(g.burn<=0){ seal(g,2); continue; } }
    else {
      switch(g.id){
        case 'eoduk':
          g.x=clamp(g.home+Math.sin(g.phase*0.55)*3.2,g.minX,g.maxX);
          if(inBeam){ g.rage+=dt*0.72; if(g.rage>g.maxRage) g.maxRage=g.rage; if(g.rage>=1){ g.rage=0.25; hitPlayer(16,g.x,'시선 반격!'); } }
          else g.rage=Math.max(0,g.rage-dt*0.3);
          if(inBeam || g.rage>0.4){ g.x=clamp(g.x+dirToP*(inBeam?1.5:0.8)*dt,g.minX,g.maxX); }
          if(g.eyeGlow) g.eyeGlow.material.opacity=0.22+g.rage*0.55;
          { const gs=(1+g.rage*0.28)*(1+0.02*Math.sin(g.phase*2.2)); g.spr.plane.scale.set(g.spr.flip*gs, gs); }
          break;
        case 'dalgyal':
          if(N.flashOn && sameF && adx<6.5 && adx>0.5){ g.x=clamp(g.x+dirToP*2.15*dt,g.minX,g.maxX); }
          else if(!N.flashOn && sameF && adx<3.4 && adx>0.45){ g.x=clamp(g.x-dirToP*1.6*dt,g.minX,g.maxX); }
          else if(adx>2.5){ g.x=clamp(g.x+(g.home-g.x)*dt*0.8,g.minX,g.maxX); }
          if(sameF && adx<0.78 && g.cd<=0){ g.cd=1.8; g.touched=true; hitPlayer(10,g.x,'덥석!'); }
          if(g.cd>0) g.cd-=dt;
          break;
        case 'yanari':
          g.x=clamp(g.home+Math.sin(g.phase*0.5)*0.9,g.minX,g.maxX);
          g.ring=(g.ring+dt*0.95)%1;
          if(g.ringMesh){ g.ringMesh.position.set(g.x,g.y+1.0,0.42); const sc=0.35+g.ring*2.2; g.ringMesh.scale.setScalar(sc); const sweet=(g.ring>0.34&&g.ring<0.68); g.ringMesh.material.color.setHex(sweet?0xd9b678:0x3f7f84); g.ringMesh.material.opacity=sweet?0.95:0.55; }
          break;
        case 'mul':
          if(sameF && adx<7 && adx>0.7){ g.x=clamp(g.x+dirToP*1.15*dt,g.minX,g.maxX); }
          else { g.x=clamp(g.home+Math.sin(g.phase*0.35)*2.6,g.minX,g.maxX); }
          if(sameF && adx<0.75){ g.grabbed=true; N.battery-=7*dt; N.vigT=1.0; if(!g.graspT||N.t-g.graspT>1.1){ g.graspT=N.t; snd('hit'); flt('붙잡혔다!',N.px,N.py+1.7,'#8fd8cc',14); } if(N.battery<=0){ collapse(); return; } }
          else g.grabbed=false;
          for(const ln of N.saltLines){ if(Math.abs(g.x-ln.x)<0.55 && Math.abs(g.y-ln.y)<1.6){ seal(g,g.grabbed?2:3); break; } }
          if(g.mulGlow){ g.mulGlow.position.set(g.x,g.y+0.45,0.24); }
          break;
        case 'hongkong':
          if(sameF && adx<6.0){
            if(facingHim && adx<5.5){ g.looked=true; g.behind=0; hitPlayer(14,g.x,'뒤돌아봤다!'); g.x=clamp(g.home+(Math.random()-0.5)*6,g.minX,g.maxX); }
            else if(!facingHim){ g.behind+=dt; if(g.behind>5.2 && adx<6){ seal(g,g.looked?2:3); } }
          } else g.behind=Math.max(0,g.behind-dt*0.5);
          if(!facingHim && sameF && adx<6.5 && adx>0.9){ g.x=clamp(g.x+dirToP*0.7*dt,g.minX,g.maxX); }
          break;
        case 'jangsan':
          if(sameF && adx<11){ g.x=clamp(g.x+dirToP*1.45*dt,g.minX,g.maxX); }
          if(sameF && adx<1.15 && g.cd<=0){ g.cd=2.0; hitPlayer(18,g.x,'덮쳤다!!'); }
          if(g.cd>0) g.cd-=dt;
          break;
        case 'chwujun': break;
      }
    }
    if(g.warn){ const wv=g.alive && sameF && adx<5.6 && g.stun<=0 && !N.inRoom; g.warn.visible=wv; if(wv){ g.warn.position.set(g.x,g.y+0.14,0.5); const wp=1+0.14*Math.sin(N.t*9+g.phase); g.warn.scale.set(wp,wp,1); g.warn.material.opacity=0.5+Math.sin(N.t*9)*0.28; } }
    if(g.alive || g.sealedT>0){
      g.spr.setPos(g.x, g.y, 0.3);
      if(!(g.hitFlash>0)){ g.spr.plane.position.y=g.def.h/2+Math.sin(g.phase*1.8)*0.05; g.spr.plane.scale.y=1+0.012*Math.sin(g.phase*2.1); g.spr.plane.scale.x=g.spr.flip; }
      g.spr.setFlip(false);
      if(g.eyeGlow) g.eyeGlow.position.set(g.x,g.y+2.1,0.28);
    }
  }
}

/* ================= HUD ================= */
function showLoot(loot){
  N.lastLoot=loot;
  const card=document.getElementById('lootCard'); if(!card) return;
  document.getElementById('lcName').textContent=loot.name;
  document.getElementById('lcThumb').innerHTML=loot.thumb||'';
  document.getElementById('lcRank').textContent='Rank '+loot.rank;
  let st=''; for(let i=0;i<3;i++) st+='<span class="pico">'+PX.icon(i<loot.stars?'star':'star0')+'</span>';
  document.getElementById('lcStars').innerHTML=st;
  document.getElementById('lcWeight').textContent='무게 '+loot.weight.toFixed(1)+' kg';
  card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
}
function refreshLootCard(){ const card=document.getElementById('lootCard'); if(card&&!N.lastLoot) card.classList.remove('show'); }
function updateQuickSlots(){
  setTxt('qsOfudaN','x'+N.ofuda[N.sel]);
  setTxt('qsOfudaLb',N.sel==='basic'?'기본':N.sel==='stun'?'속박':N.sel==='fire'?'화부':'번개');
  const ic=document.getElementById('qsOfudaIco'); if(ic) ic.innerHTML=PX.svgSpr(PX.tali[N.sel]||PX.tali.basic);
  setTxt('qsFlashN',N.flashOn?'ON':'OFF');
  document.getElementById('qsFlash').classList.toggle('on',N.flashOn);
  setTxt('qsSaltN','x'+N.salt);
  document.getElementById('qsOfuda').classList.toggle('empty',N.ofuda[N.sel]<=0);
}
function updateNightHud(force){
  const bat=Math.max(0,N.battery), r=N.maxBat?bat/N.maxBat:0;
  G3.Gauge.set(r, r<0.3, Math.ceil(bat), '결계');
  const sf2=document.getElementById('stamFill'); if(sf2) sf2.style.width=Math.round(N.stamina)+'%';
  const fl=(N.py>=Y_2F-0.6)?1:0;
  setTxt('ibZone', N.inRoom ? ('201호 숨은 방'+(N.inRoom.label&&N.inRoom.label!=='201호'?' · '+N.inRoom.label:'')) : (N.cfg.name+' · '+N.cfg.depth[fl]));
  setTxt('ibWeight','무게 '+bagWeight().toFixed(1)+'/'+N.weightCap.toFixed(1)+'kg');
  setTxt('qsFlashN',N.flashOn?'ON':'OFF');
}
function drawMinimap(){
  const cv=document.getElementById('miniMap'); if(!cv||!N.cfg) return; const x=cv.getContext('2d'); const W=96,H=96;
  x.clearRect(0,0,W,H); x.fillStyle='rgba(6,16,20,0.92)'; x.fillRect(0,0,W,H);
  if(N.inRoom){
    x.fillStyle='#2e4a4e'; x.fillRect(8,55,80,3);
    (N.roomState||[]).forEach(it=>{ if(!it.marker||!it.marker.visible) return; x.fillStyle=it.type==='rmexit'?'#8fd8cc':(it.type==='rmsafe'?'#d9b678':'#c8a860'); x.fillRect(8+(it.px/480)*80-2,44,4,4); });
    const px2=8+(N.px/U/480)*80, py2=52;
    x.fillStyle='#fff'; x.beginPath(); x.arc(px2,py2,2.6,0,7); x.fill();
    return;
  }
  const sx=W/480, sy=H/270; const mx=(px)=>px*sx, my=(py)=>py*sy;
  // 1F / 2F 바닥
  x.fillStyle='#2e4a4e'; x.fillRect(mx(PX_LEFT),my(PY_1F)-1,mx(PX_RIGHT)-mx(PX_LEFT),2);
  x.fillStyle='#527277'; x.fillRect(mx(PX_2F_LEFT),my(PY_2F)-1,mx(PX_RIGHT)-mx(PX_2F_LEFT),2);
  // 착지대 · 계단 · 사다리
  x.fillStyle='#3d6066'; x.fillRect(mx(PX_LAND0),my(PY_LAND)-1,mx(PX_LAND1)-mx(PX_LAND0),2);
  x.strokeStyle='#7fa9a2'; x.lineWidth=1.5; x.beginPath(); x.moveTo(mx(PX_LAND1),my(PY_LAND)); x.lineTo(mx(PX_STAIR_TOP),my(PY_1F)); x.stroke();
  x.beginPath(); x.moveTo(mx(PX_LAND1),my(PY_LAND)); x.lineTo(mx(PX_STAIR_2F),my(PY_2F)); x.stroke();
  x.beginPath(); x.moveTo(mx(PX_LADDER),my(PY_1F)); x.lineTo(mx(PX_LADDER),my(PY_2F)); x.stroke();
  // 문
  (N.cfg.doors||[]).forEach(d=>{ x.fillStyle='#d9b678'; x.fillRect(mx(d.px)-1.5,my(d.f===0?PY_1F:PY_2F)-6,3,5); });
  // 봉인문
  x.strokeStyle=N.allSealed?'#8fd8cc':'#b3544a'; x.lineWidth=2; x.beginPath(); x.arc(mx(N.cfg.sealPx),my(PY_1F)-5,4,0,7); x.stroke();
  // 저주 통로
  (N.curses||[]).forEach(c=>{ if(!c.cleared){ x.fillStyle='#b3544a'; x.fillRect(mx(c.px)-1,my(c.f===0?PY_1F:PY_2F)-8,2,8); } });
  // 상자
  N.chests.forEach(c=>{ if(c.open) return; x.fillStyle='#d9b678'; x.fillRect(mx(c.x/U)-1.5,my(c.y/U)-4,3,3); });
  // 고스트
  N.ghosts.forEach(g=>{ x.fillStyle=g.alive?'#e06050':'#3a6a6a'; x.fillRect(mx(g.x/U)-2,my(g.y/U)-7,4,4); });
  // 원혼
  N.wisps.forEach(w=>{ if(w.taken) return; x.fillStyle='#8fd8cc'; x.fillRect(mx(w.g.position.x/U)-1,my(w.y/U)-5,2,2); });
  // 플레이어
  const px2=mx(N.px/U), py2=my(N.py/U)-6;
  x.fillStyle='#ffffff'; x.beginPath(); x.arc(px2,py2,2.6,0,7); x.fill();
  x.fillStyle='#8fd8cc'; x.fillRect(px2+(N.dir>0?2:-4),py2-1,2,2);
}

/* ================= 카메라 리사이즈 / 마운트 ================= */
function resize(){
  if(!renderer||!canvas) return;
  const st=document.getElementById('nightStage'); if(!st) return;
  const cw=st.clientWidth, ch=st.clientHeight; if(cw<2||ch<2) return;
  if(claw.w===cw&&claw.h===ch) return; claw.w=cw; claw.h=ch;
  renderer.setPixelRatio(1); renderer.setSize(cw,ch,false);
  N.aspect=cw/ch; const f=G3.camFit(N.aspect); N.visH=f.visH; N.visW=f.visW;
  camera.aspect=N.aspect; camera.fov=26; camera.updateProjectionMatrix();
}
function frame(now){
  if(!N.active||!N.inRun||!N.mounted){ N.last=now; return; }
  const dt=Math.min(0.05,Math.max(0.001,(now-N.last)/1000||0.016)); N.last=now;
  if(claw.w===0) resize();
  try{ update(dt); renderer.render(scene,camera); }catch(e){ console.error(e); }
}
function mount(){
  if(N.mounted) return;
  canvas=document.getElementById('nightCv');
  renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:false,alpha:false});
  renderer.setPixelRatio(1); renderer.setSize(720,405,false); renderer.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene(); scene.background=new THREE.Color(0x0b1a1e);
  camera=new THREE.PerspectiveCamera(26,16/9,0.1,120);
  scene.add(new THREE.AmbientLight(0x9fc4c8,0.95));
  scene.add(new THREE.HemisphereLight(0xa4d0d4,0x1e3a40,0.85));
  const cxLight=new THREE.PointLight(0xcfe8e0,1.6,14,1.5); cxLight.position.set(WW/2,WH*0.6,3.2); scene.add(cxLight);
  fxGroup=new THREE.Group(); scene.add(fxGroup);
  playerSpr=G3.makeAnimSprite(['assets/walk0.png','assets/walk1.png','assets/walk2.png','assets/walk3.png'],2.1,{tint:0xb8d4d8,reflOp:0.20}); fxGroup.add(playerSpr.root);
  pLight=new THREE.PointLight(0xffedc0,2.0,9,1.8); scene.add(pLight);
  beam=G3.plane(7.6,2.5,G3.beamTex(),0,0,0.68,{transparent:true,additive:true,depthWrite:false}); beam.material.opacity=0.36; fxGroup.add(beam);
  // 부유 먼지 (청록)
  motes=[];
  for(let i=0;i<56;i++){
    const m=G3.plane(0.10,0.10,G3.glowTex('mote','190,235,230'),0,0,0.9,{transparent:true,additive:true,opacity:0.5,depthWrite:false});
    m.position.set(Math.random()*WW,Math.random()*WH,0.9+Math.random()*0.4);
    fxGroup.add(m); motes.push({mesh:m,vx:(Math.random()-0.5)*0.26,vy:0.08+Math.random()*0.16,ph:Math.random()*6});
  }
  mistRing=G3.plane(2.6,1.2,G3.glowTex('mist','130,210,205'),0,0,0.62,{transparent:true,additive:true,depthWrite:false}); mistRing.material.opacity=0.12; mistRing.renderOrder=4; fxGroup.add(mistRing);
  ripplePool=[];
  for(let i=0;i<4;i++){
    const rp=G3.plane(1,1,G3.canvasTex('ripple',32,32,(x)=>{ x.clearRect(0,0,32,32); x.strokeStyle='rgba(190,245,240,0.9)'; x.lineWidth=2; x.beginPath(); x.ellipse(16,16,12,7,0,0,7); x.stroke(); }),0,0,0.2,{transparent:true,depthWrite:false});
    rp.visible=false; rp.renderOrder=3; fxGroup.add(rp); ripplePool.push({m:rp,t:1,life:1.1,x:0,y:0});
  }
  // 퀵슬롯 바인딩
  const qsOfuda=document.getElementById('qsOfuda'), qsFlash=document.getElementById('qsFlash'), qsSalt=document.getElementById('qsSalt');
  let lp=null, longFired=false;
  qsOfuda.addEventListener('pointerdown',e=>{ e.preventDefault(); longFired=false; clearTimeout(lp); lp=setTimeout(()=>{ longFired=true; cycleSel(); },450); });
  qsOfuda.addEventListener('pointerup',e=>{ e.preventDefault(); clearTimeout(lp); if(!longFired){ SND.resume(); throwOfuda(); } });
  qsOfuda.addEventListener('pointercancel',()=>clearTimeout(lp));
  qsOfuda.addEventListener('pointerleave',()=>clearTimeout(lp));
  qsOfuda.addEventListener('contextmenu',e=>{ e.preventDefault(); cycleSel(); });
  qsFlash.addEventListener('click',()=>{ SND.resume(); toggleFlash(); });
  qsSalt.addEventListener('click',()=>{ SND.resume(); actionSalt(); });
  G3.Input.onKey((k,down)=>{
    if(!N.active||!N.inRun||!down) return;
    if(k===' '||k==='e'||k==='enter'){ if(k===' '){ if(!N.inRoom){ SND.resume(); throwOfuda(); } } else doInteract(); }
    else if(k==='f') toggleFlash();
    else if(k==='g') actionSalt();
    else if(k==='q') cycleSel();
    else if(k==='1') selectSel('basic'); else if(k==='2') selectSel('stun'); else if(k==='3') selectSel('fire'); else if(k==='4') selectSel('thunder');
  });
  canvas.addEventListener('pointerdown',e=>{ if(!N.active||!N.inRun) return; if(N.nearInter){ doInteract(); } });
  G3.onInteract=null;
  window.addEventListener('resize',()=>{ claw.w=0; resize(); });
  if(window.ResizeObserver){ new ResizeObserver(()=>{ claw.w=0; resize(); }).observe(document.getElementById('nightStage')); }
  N.mounted=true;
  renderLobby();
}
function setActive(on){
  N.active=on;
  if(on){
    if(!N.inRun){ document.getElementById('nightPlay').hidden=true; document.getElementById('nightLobby').style.display='block'; renderLobby(); }
    claw.w=0; resize();
    N.last=performance.now();
    G3.onInteract=()=>{ if(N.inRun) doInteract(); };
  } else { G3.Prompt.set(null); }
}
window.Night3D={mount:mount,setActive:setActive,frame:frame,renderLobby:renderLobby,startRun:startRun,bagCount:bagCount,
  ZCFG:ZCFG, ROOM_PX:ROOM_PX, PY_1F:PY_1F, PY_2F:PY_2F, PY_LAND:PY_LAND, PX_LADDER:PX_LADDER, PX_LAND1:PX_LAND1, PX_STAIR_TOP:PX_STAIR_TOP, PX_STAIR_2F:PX_STAIR_2F,
  get state(){ return N; }, _test:{ closeResult(){ A.closeModal(); exitToLobby(); A.UI.show('day'); }, interact(){ doInteract(); }, tp(x,y){ if(!mover) return; mover.reset(x,y); N.px=x; N.py=y; N.camX=clampCamX(x); N.camY=camYFor(); N.dir=1; }, release(){ if(N.inRun){ N.inRun=false; document.getElementById('nightPlay').hidden=true; document.getElementById('nightLobby').style.display='block'; G3.setMode('night-lobby'); } } }};
})();
