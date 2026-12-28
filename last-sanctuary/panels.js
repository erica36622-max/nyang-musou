/* panels.js — 제단 · 공방(제작/하숙방/장비) · 도감/수첩 · 계약/진열대/설정/성지폰/영수증 (전부 9-slice 픽셀 프레임) */
(function(){
'use strict';
const A=window.LSAPP, PX=window.PX, G=A.G, SND=A.SND;
const P={ tab:'day', sub:'craft', region:0, noteT:0, cache:{} };
function $(id){ return document.getElementById(id); }
function lvDots(cur,max){ let s='<span class="lvdot">'; for(let i=1;i<=max;i++) s+='<i class="'+(i<=cur?'on':'')+'"></i>'; return s+'</span>'; }
function ghostImg(id, cls){
  const g=A.GHOSTS[id]; if(!g) return PX.svg('unknown');
  const img={eoduk:'ghost-eoduk-v2',dalgyal:'ghost-dalgyal',mul:'ghost-mul',jangsan:'ghost-jangsan',chwujun:'ghost-chwujun'}[id];
  if(img) return '<img src="assets/'+img+'.png" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated">';
  return PX.svgSpr(PX.ghosts[g.spr]||PX.ghosts.unknown);
}
/* ================= ALTAR ================= */
function renderAltar(){
  const grid=$('altarList'); if(!grid) return;
  grid.innerHTML=A.ALTAR_RES.map(k=>{
    const m=A.MATS[k]; const amt=Math.floor(A.altarAmount(k)); const cap=m.cap+G.candle*2; const sec=Math.round(A.altarRateSec(k));
    return '<div class="res-card"><span class="ico">'+PX.svgSpr(PX.mats[k])+'</span><span class="rc-body"><b>'+m.n+' '+G.mat[k]+'</b><small>고임 '+amt+'/'+cap+' · '+sec+'초마다 +1</small></span>'+
      '<button class="btn btn-gold" data-col="'+k+'" '+(amt>=1?'':'disabled')+'>수거</button></div>';
  }).join('');
  grid.querySelectorAll('[data-col]').forEach(b=>{ b.onclick=()=>{
    const k=b.dataset.col; const amt=Math.floor(A.altarAmount(k)); if(amt<1) return;
    const left=A.altarAmount(k)-amt;
    G.mat[k]=(G.mat[k]||0)+amt; A.sv.mat(k); G.altar[k]={s:left,t:Date.now()}; A.sv.altar(k);
    SND.sfx('collect'); A.toast(m0(k)+' x'+amt+' 수거'); renderAltar(); A.hud(); A.UI.refreshDots();
  }; });
  const up=$('altarUp');
  const lv=G.candle, max=6, next=lv<max?A.CANDLE_COSTS[lv]:0;
  up.innerHTML='<h3>촛대 업그레이드 '+lvDots(lv,max)+'</h3><p>촛대가 늘수록 재료가 더 빨리, 더 많이 고인다. (수거 속도 +25%/Lv · 최대 보관 +2/Lv)</p>'+
    '<div class="row"><span class="cost">'+(lv<max?A.fmt(next):'최대 레벨')+'</span>'+(lv<max?'<button class="btn btn-gold sm" id="btnCandle" '+(G.money>=next?'':'disabled')+'>촛대 Lv.'+(lv+1)+'</button>':'')+'</div>';
  const bc=$('btnCandle'); if(bc) bc.onclick=()=>{ if(G.money<A.CANDLE_COSTS[G.candle]) return; A.addMoney(-A.CANDLE_COSTS[G.candle]); G.candle++; A.sv.candle(); SND.sfx('up'); A.toast('촛대 Lv.'+G.candle+' — 촛불이 늘었다'); renderAltar(); A.UI.refreshDots(); };
  $('altarSub').textContent='촛대 Lv.'+G.candle+' · 시간이 지나면 재료가 고인다 (지금 '+Math.floor(A.altarAmount('salt'))+'/… 대기)';
  drawAltarCanvas(P.noteT);
}
function m0(k){ return A.MATS[k].n; }
function drawAltarCanvas(t){
  const cv=$('altarCv'); if(!cv) return; const x=cv.getContext('2d'); const W=240,H=104;
  x.fillStyle='#0b1a20'; x.fillRect(0,0,W,H);
  for(let row=0;row<6;row++) for(let col=0;col<16;col++){ const bx=col*16-(row%2)*8, by=row*12+2; const sh=(row*7+col*13)%5; x.fillStyle=sh===0?'#12262e':sh===1?'#0d2027':'#10242c'; x.fillRect(bx+1,by+1,14,10); }
  x.fillStyle='#08141a'; x.fillRect(0,80,W,24);
  // rune circle on floor
  for(let i=0;i<28;i++){ const a=i/28*6.283; x.fillStyle=(i+Math.floor(t*3))%4===0?'#3fb7b0':'#1f5a66'; x.fillRect(Math.round(120+Math.cos(a)*44),Math.round(92+Math.sin(a)*7),2,1); }
  // stone table
  x.fillStyle='#2a3a42'; x.fillRect(30,72,180,8); x.fillStyle='#3f5a62'; x.fillRect(30,72,180,2); x.fillStyle='#16242c'; x.fillRect(38,80,164,14); x.fillStyle='#0e1a20'; x.fillRect(46,86,148,2);
  // candles
  const n=Math.min(6,G.candle+1);
  for(let i=0;i<n;i++){ const cx=52+i*28; const h=12+((i*7)%8); const y=72-h;
    x.fillStyle='#d9cfa8'; x.fillRect(cx-3,y,6,h); x.fillStyle='#f2efe2'; x.fillRect(cx-3,y,2,h); x.fillStyle='#9a8a62'; x.fillRect(cx+1,y,2,h);
    x.fillStyle='#b8a67a'; x.fillRect(cx-4,72,8,2);
    const fl=(Math.sin(t*9+i*1.7)>0.15)?1:0; const fh=5+fl*2;
    x.fillStyle='#ff9f43'; x.fillRect(cx-2,y-fh,4,fh); x.fillStyle='#ffd27a'; x.fillRect(cx-1,y-fh+1,2,fh-2); x.fillStyle='#fff6d0'; x.fillRect(cx-1,y-3,2,2);
  }
  // hanging talismans
  ['#e6c96a','#e6c96a'].forEach((c,i)=>{ const tx=14+i*206; x.fillStyle=c; x.fillRect(tx,10,12,20); x.fillStyle='#c0323c'; x.fillRect(tx+2,13,8,2); x.fillRect(tx+5,13,2,12); x.fillRect(tx+2,21,8,2); x.fillStyle='#3a2a1a'; x.fillRect(tx+5,4,2,6); });
}
/* ================= CRAFT ================= */
function renderCraft(){ renderRecipes(); renderRooms(); renderGear(); }
function renderRecipes(){
  const el=$('recipeList'); if(!el) return;
  el.innerHTML=A.GOODS.map(g=>{
    const un=A.recipeUnlocked(g); const can=A.canCraft(g); const cnt=A.stockCount(g.id);
    const chips=Object.keys(g.mats).map(k=>{ const have=G.mat[k]||0, need=g.mats[k]; return '<span class="mat-chip '+(have>=need?'ok':'lack')+'">'+PX.svgSpr(PX.mats[k])+A.MATS[k].n+' '+have+'/'+need+'</span>'; }).join('');
    const cryA=['','하급','상급','명품'];
    let right='';
    if(!un){
      if(g.unlock.t==='buy' && G.money>=g.unlock.cost) right='<button class="btn btn-gold sm" data-buy="'+g.id+'">구매</button><span class="unlock">'+A.unlockText(g)+'</span>';
      else right='<span class="unlock">'+PX.svgSpr(PX.mats.ward).slice(0,0)+A.unlockText(g)+'</span>';
    } else {
      right='<button class="btn btn-gold sm" data-craft="'+g.id+'" '+(can?'':'disabled')+'>제작</button><span class="unlock">재고 '+cnt+'</span>';
    }
    return '<div class="rcard '+(un?'':'locked')+'"><span class="ico">'+PX.svgSpr(PX.goods[g.id])+'</span><span class="rb"><span class="rt"><b>'+g.name+'</b><span>'+A.fmt(g.price)+'</span></span>'+
      '<small>'+g.target+' · '+g.effect+'</small><div class="mats">'+chips+'</div>'+(cnt>0?'<div class="stockline">재고 '+cnt+'개 · 현재 판매가 '+A.fmt((G.stock[g.id]||[0]).slice(-1)[0]||g.price)+'</div>':'')+'</span>'+
      '<span class="ract">'+right+'</span></div>';
  }).join('');
  el.querySelectorAll('[data-craft]').forEach(b=>b.onclick=()=>doCraft(b.dataset.craft));
  el.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{ const g=A.GOODMAP[b.dataset.buy]; if(G.money<g.unlock.cost){ SND.sfx('deny'); return; } A.addMoney(-g.unlock.cost); G.bought[g.id]=true; A.sv.bought(g.id); SND.sfx('fanfare'); A.toast('레시피 구매: '+g.name); renderRecipes(); A.UI.refreshDots(); });
}
function doCraft(id){
  const g=A.GOODMAP[id]; if(!A.canCraft(g)){ SND.sfx('deny'); return; }
  for(const k in g.mats) A.addMat(k,-g.mats[k]);
  const q=0.05*(G.candle-1)+0.03*G.buff; const r=Math.random();
  let grade, mult, units;
  if(r<0.08+q*0.7){ grade='명품'; mult=3; units=2; } else if(r<0.40+q){ grade='상급'; mult=1.6; units=1; } else { grade='하급'; mult=1; units=1; }
  for(let i=0;i<units;i++) G.stock[id].push(Math.round(g.price*mult));
  A.sv.stock(id);
  if(grade==='명품'){ SND.sfx('fanfare'); A.openModal('<div style="text-align:center"><p style="color:#ffd27a;font-size:13px">대성공 — 장인의 손끝에서 불꽃이 튀었다</p><div class="stamp-big" style="border-color:#ffb14a;color:#ffb14a">명품</div><h3 style="margin-top:8px">'+g.name+' x2</h3><p>판매가 3배 · 오싹스타 평점 폭발</p><div class="mrow"><button class="btn btn-gold" id="okCraft">확인</button></div></div>',{title:'공방 · 대성공!',cls:'p-wood'}).body.parentElement.querySelector('#okCraft').onclick=()=>A.closeModal(); }
  else if(grade==='상급'){ SND.sfx('success'); A.toast('상급 제작: '+g.name+' (판매가 1.6배)'); }
  else { SND.sfx('craft'); A.toast(g.name+' 제작 완료 (하급)'); }
  renderRecipes(); A.UI.refreshDots();
  if(window.Day3D) window.Day3D.refreshSlots();
}
/* ---------- 하숙방 ---------- */
function renderRooms(){
  const el=$('roomList'); if(!el) return;
  const owned=Object.keys(G.roster).filter(k=>G.roster[k]);
  let html='';
  if(!owned.length){
    html+='<div class="empty-box">아직 입주한 귀신이 없다.<br>빈방 계약에서 <b style="color:#ffd27a">동거(고용)</b> 루트로 귀신을 들이면<br>하숙방에서 공물을 바쳐 진화시키고, 밤마다 다른 구역으로 파견할 수 있다.<br><button class="btn btn-gold sm" id="openContract2">빈방 계약 열기</button></div>';
  }
  owned.forEach(k=>{
    const r=G.roster[k]; const gh=A.GHOSTS[k]; const stage=r.stage||1; const names=['','1성','2성','3성','각성'];
    const cost={salt:2*stage, wax:1*stage, mugwort:1*stage};
    const canEvo=stage<4 && Object.keys(cost).every(m=>(G.mat[m]||0)>=cost[m]);
    let dhtml='';
    if(r.dispatch){
      const dz=A.DISPATCH.find(d=>d.id===r.dispatch.zone); const remain=Math.max(0,Math.ceil((r.dispatch.until-Date.now())/1000));
      dhtml='<div class="dispatch-row" style="flex-wrap:wrap"><span class="mat-chip ok">파견 중: '+dz.name+' · '+(remain>0?remain+'초 남음':'복귀 완료')+'</span>'+
        (remain>0?'<button class="btn btn-slate sm" data-fast="'+k+'">즉시 테스트 완료</button>':'<button class="btn btn-gold sm" data-claim="'+k+'">복귀 보상 받기</button>')+'</div>';
    } else {
      dhtml='<div class="dispatch-row"><select data-dz="'+k+'">'+A.DISPATCH.map(d=>'<option value="'+d.id+'">'+d.name+' ('+d.loot.map(l=>A.MATS[l].n).join(', ')+')</option>').join('')+'</select>'+
        '<button class="btn btn-teal sm" data-send="'+k+'">야간 파견</button></div>';
    }
    html+='<div class="ghost-card"><span class="ico">'+ghostImg(k)+'</span><span class="gb"><b>'+gh.name+' <span style="color:#ffd27a;font-size:11px">'+names[stage]+(A.AFFINITY[k]?' · 상성: '+A.DISPATCH.find(d=>d.id===A.AFFINITY[k]).name:'')+'</span></b>'+
      '<small>'+(stage<4?('진화 공물: 소금 x'+cost.salt+' · 촛농 x'+cost.wax+' · 쑥향 x'+cost.mugwort):'각성 완료 — 파견 보상 최대')+'</small>'+
      '<div class="gacts">'+(stage<4?'<button class="btn btn-gold sm" data-evo="'+k+'" '+(canEvo?'':'disabled')+'>공물 바치고 진화</button>':'')+'</div>'+dhtml+'</span></div>';
  });
  el.innerHTML=html;
  const oc=$('openContract2'); if(oc) oc.onclick=openContract;
  el.querySelectorAll('[data-evo]').forEach(b=>b.onclick=()=>{ const k=b.dataset.evo, r=G.roster[k]; const stage=r.stage||1; const cost={salt:2*stage,wax:stage,mugwort:stage}; for(const m in cost){ if((G.mat[m]||0)<cost[m]){ SND.sfx('deny'); return; } } for(const m in cost) A.addMat(m,-cost[m]); r.stage=stage+1; A.sv.roster(k); SND.sfx('seal2'); A.toast(A.GHOSTS[k].name+' → '+['','1성','2성','3성','각성'][r.stage]+' 진화!'); renderRooms(); A.UI.refreshDots(); });
  el.querySelectorAll('[data-send]').forEach(b=>b.onclick=()=>{ const k=b.dataset.send; const sel=el.querySelector('[data-dz="'+k+'"]'); const zid=sel?sel.value:'hospital'; const r=G.roster[k]; r.dispatch={zone:zid, until:Date.now()+30000}; A.sv.roster(k); SND.sfx('open'); A.toast(A.GHOSTS[k].name+'을(를) '+A.DISPATCH.find(d=>d.id===zid).name+'으로 파견'); renderRooms(); });
  el.querySelectorAll('[data-fast]').forEach(b=>b.onclick=()=>{ const k=b.dataset.fast; G.roster[k].dispatch.until=Date.now(); A.sv.roster(k); renderRooms(); });
  el.querySelectorAll('[data-claim]').forEach(b=>b.onclick=()=>{ const k=b.dataset.claim; const r=G.roster[k]; const dz=A.DISPATCH.find(d=>d.id===r.dispatch.zone); const stage=r.stage||1; const mult=(A.AFFINITY[k]===dz.id?2:1)*(1+ (stage-1)*0.5); let got=[]; dz.loot.forEach(l=>{ const n=Math.max(1,Math.round(1*mult)); A.addMat(l,n); got.push(A.MATS[l].n+' x'+n); }); if(Math.random()<0.5){ const fk=A.TALI_KEYS[Math.floor(Math.random()*4)]; G.frag[fk]++; A.sv.frag(fk); got.push('부적 조각'); } r.dispatch=null; A.sv.roster(k); SND.sfx('fanfare'); A.toast('복귀 보상: '+got.join(', ')); renderRooms(); A.UI.refreshDots(); });
}
/* ---------- 장비 ---------- */
function renderGear(){
  const el=$('gearList'); if(!el) return;
  let html='';
  Object.keys(A.UPGRADES).forEach(k=>{
    const u=A.UPGRADES[k]; const lv=G.up[k]; const maxed=lv>=u.max; const cost=maxed?0:u.costs[lv];
    const nm=(k==='ofuda')?u.names[lv-1]:u.name;
    html+='<div class="rcard"><span class="ico">'+PX.svg(k==='flash'?'flash':k==='bag'?'bag':k==='ofuda'?'seal':'shop')+'</span><span class="rb"><span class="rt"><b>'+nm+'</b>'+lvDots(lv,u.max)+'</span><small>'+u.effect+'</small><span class="stockline">Lv.'+lv+' / '+u.max+'</span></span>'+
      '<span class="ract">'+(maxed?'<span class="unlock">최대</span>':'<button class="btn btn-gold sm" data-up="'+k+'" '+(G.money>=cost?'':'disabled')+'>'+A.fmt(cost)+'</button>')+'</span></div>';
  });
  html+='<div class="panel-box" style="margin:4px 0 0"><h3>부적 제작 · 조각 3개 → 영구 제작</h3><p>밤 구역에서 주운 부적 조각 3개를 모으면 공방에서 영구 제작할 수 있다. 제작한 부적은 밤 잠입에 챙겨 들어간다.</p></div>';
  A.TALI_KEYS.forEach(k=>{
    const t=A.TALI[k]; const have=G.frag[k]; const can=have>=t.cost;
    html+='<div class="rcard"><span class="ico">'+PX.svgSpr(PX.tali[k])+'</span><span class="rb"><span class="rt"><b>'+t.name+'</b><span>보유 x'+G.tali[k]+'</span></span><small>'+t.desc+'</small><div class="mats"><span class="mat-chip '+(can?'ok':'lack')+'">'+PX.svgSpr(PX.mats['frag_'+k])+'조각 '+have+'/'+t.cost+'</span></div></span>'+
      '<span class="ract"><button class="btn btn-gold sm" data-tali="'+k+'" '+(can?'':'disabled')+'>제작</button></span></div>';
  });
  el.innerHTML=html;
  el.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{ const k=b.dataset.up; const u=A.UPGRADES[k]; const cost=u.costs[G.up[k]]; if(G.money<cost||G.up[k]>=u.max) return; A.addMoney(-cost); G.up[k]++; A.sv.up(k); SND.sfx('up'); A.toast(u.name+' Lv.'+G.up[k]); if(window.Day3D) window.Day3D.refreshSlots(); renderGear(); A.UI.refreshDots(); });
  el.querySelectorAll('[data-tali]').forEach(b=>b.onclick=()=>{ const k=b.dataset.tali; const t=A.TALI[k]; if(G.frag[k]<t.cost) return; G.frag[k]-=t.cost; G.tali[k]++; A.sv.frag(k); A.sv.tali(k); SND.sfx('success'); A.toast(t.name+' 영구 제작 완료 (보유 x'+G.tali[k]+')'); renderGear(); A.UI.refreshDots(); });
}
/* ================= CODEX ================= */
function ghostByNum(n){ for(const k in A.GHOSTS){ if(A.GHOSTS[k].num===n) return k; } return null; }
function renderCodex(){
  const tabs=$('regionTabs'); if(!tabs) return;
  tabs.innerHTML=A.REGIONS.map((r,i)=>'<button class="regbtn '+(P.region===i?'active':'')+'" data-reg="'+i+'">'+(i+1)+'. '+r+'</button>').join('');
  tabs.querySelectorAll('.regbtn').forEach(b=>b.onclick=()=>{ P.region=+b.dataset.reg; SND.sfx('tap'); renderCodex(); });
  const grid=$('codexGrid'); let html='';
  const base=P.region*25;
  for(let i=1;i<=25;i++){
    const num=base+i; const id=ghostByNum(num); const g=id?A.GHOSTS[id]:null; const stage=id?(G.codex[id]||0):0;
    const seen=stage>=1 && g.inDemo!==undefined;
    const cls=id? (stage>=3?'done':stage>=1?'seen':'locked') : 'locked';
    const nm= (g && stage>=1)? g.name : (g && g.inDemo? '???' : '???');
    html+='<button class="cslot '+cls+'" data-num="'+num+'"><span class="cnum">'+String(num).padStart(3,'0')+'</span><span class="pico">'+(g? ghostImg(id): PX.svg('unknown'))+'</span><span class="cname">'+nm+'</span>'+(stage>=1?'<span class="st">'+stage+'/3</span>':'')+'</button>';
  }
  grid.innerHTML=html;
  grid.querySelectorAll('.cslot').forEach(b=>b.onclick=()=>{ const num=+b.dataset.num; const id=ghostByNum(num); if(id) openGhostDetail(id); else { SND.sfx('tick'); A.toast('아직 기록되지 않은 괴담이다…'); } });
  const seen=A.seenCount(); $('codexTxt').textContent='발견 '+seen+' / 150'; $('codexBar').style.width=Math.max(2,seen/150*100)+'%';
  $('noteCount').textContent=A.notesCount()+' / 5 쪽';
  $('noteList').innerHTML=A.NOTES.map((p,i)=>{ const un=p.check(); return '<div class="note-page '+(un?'':'locked')+'"><b>'+p.t+(un?'':' — 잠김 ('+p.need+')')+'</b>'+(un?p.txt:'아직 찢어져 읽을 수 없다. '+p.need+' 시 복원된다.')+'</div>'; }).join('');
  if(A.notesCount()>G.seenNotes){ G.seenNotes=A.notesCount(); A.sv.seenNotes(); }
}
function openGhostDetail(id){
  const g=A.GHOSTS[id]; const st=G.codex[id]||0;
  const rows=g.st.map((txt,i)=>{ const on=st>=i+1; const label=['목격','공략','진실'][i]; return '<div class="stage-row '+(on?'on':'')+'"><span class="smark">'+(i+1)+'</span><span class="st-b"><b>'+label+'</b><p>'+(on? txt : (g.inDemo? '아직 기록되지 않았다.' : '2차 업데이트에서 개방 예정'))+'</p></span></div>'; }).join('');
  const html='<div class="codex-detail"><span class="bigico">'+ghostImg(id)+'</span><span class="cd-b"><b>'+String(g.num).padStart(3,'0')+' '+g.name+'</b>'+
    '<p style="margin:3px 0">등급 '+g.rank+' · '+A.REGIONS[g.region]+'</p><p style="margin:3px 0;color:#ffd27a">'+g.hint+'</p></span></div>'+rows+
    (g.inDemo?'':'<p style="margin-top:8px;color:#ff9a9a">이 괴담은 2차 업데이트 구역에서 개방된다.</p>')+
    '<div class="mrow"><button class="btn btn-teal" id="okCd">확인</button></div>';
  SND.sfx('open');
  A.openModal(html,{title:'원전 괴담 도감',cls:'p-wood'}).body.parentElement.querySelector('#okCd').onclick=()=>A.closeModal();
}
/* ================= SHELF / CONTRACT ================= */
function openShelfModal(i){
  const cur=G.slots[i];
  let html='<p>진열대 '+(i+1)+'번 칸에 올릴 굿즈를 고르세요. 판매 중 재고가 0이 되면 공방 3초 제작으로 바로 채웁니다.</p><div class="shelf-pick">';
  A.GOODS.forEach(g=>{ if(!A.recipeUnlocked(g)) return; html+='<button class="shelf-opt '+(cur===g.id?'sel':'')+'" data-pick="'+g.id+'"><span class="pico">'+PX.svgSpr(PX.goods[g.id])+'</span><b>'+g.name+'</b><small style="color:#93b3b0">재고 '+A.stockCount(g.id)+'</small></button>'; });
  html+='</div><div class="mrow"><button class="btn btn-slate" id="pickNone">비우기</button></div>';
  const m=A.openModal(html,{title:'진열대 세팅',cls:'p-wood'});
  m.body.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{ G.slots[i]=b.dataset.pick; A.sv.slots(); SND.sfx('pick'); window.Day3D.refreshSlots(); A.closeModal(); A.toast(A.GOODMAP[G.slots[i]].name+' 진열!'); });
  m.body.querySelector('#pickNone').onclick=()=>{ G.slots[i]=null; A.sv.slots(); SND.sfx('tap'); window.Day3D.refreshSlots(); A.closeModal(); };
}
function openContract(){
  let room=null, route=null;
  const render=()=>{
    let html='<p>빈 호실을 고르고 6대 운명 루트 중 하나로 계약한다. 도장 쿵!</p><div class="room-pick">';
    A.ROOMS.forEach(r=>{ const c=G.rooms[r.id]; html+='<button class="btn btn-slate sm '+(room===r.id?'sel':'')+'" data-room="'+r.id+'">'+r.name+(c?' · '+A.ROUTEMAP[c.route].name:'')+'</button>'; });
    html+='</div>';
    if(room){
      const r=A.ROOMS.find(q=>q.id===room); const gh=A.GHOSTS[r.ghost]; const c=G.rooms[room];
      html+='<div class="panel-box" style="margin:8px 0 0;border-width:10px"><b style="color:#ffe4b5">'+r.name+'</b><p>'+r.desc+'</p><p>거주 귀신: '+gh.name+' ('+gh.rank+')</p></div>';
      if(c && !c.cleared){ html+='<p style="margin-top:8px;color:#ffd27a">이미 계약됨: '+A.ROUTEMAP[c.route].name+' 루트 · 월세 '+A.fmt(A.ROUTEMAP[c.route].rent)+'</p><div class="mrow"><button class="btn btn-teal" id="okC">확인</button></div>'; return html; }
      html+='<div class="route-list">'+A.ROUTES.map(rt=>'<button class="rt-card '+(route===rt.id?'sel':'')+'" data-route="'+rt.id+'"><b>'+rt.name+'</b><small>'+rt.desc+'</small><span class="rt-tag">'+(rt.pay>0?A.fmt(rt.pay)+' ':'')+'월세 '+A.fmt(rt.rent)+' · '+rt.tag+'</span></button>').join('')+'</div>';
      html+='<div class="mrow"><button class="btn btn-gold" id="signBtn" '+(route?'':'disabled')+'>계약 체결 · 도장 쿵!</button></div>';
    }
    return html;
  };
  const m=A.openModal(render(),{title:'빈방 계약 · 6대 운명 루트',cls:'p-wood'});
  const bind=()=>{ const b=m.body;
    b.querySelectorAll('[data-room]').forEach(el=>el.onclick=()=>{ room=el.dataset.room; if(G.rooms[room]) route=G.rooms[room].route; else route=null; SND.sfx('tap'); m.body.innerHTML=render(); bind(); });
    b.querySelectorAll('[data-route]').forEach(el=>el.onclick=()=>{ route=el.dataset.route; SND.sfx('tap'); m.body.innerHTML=render(); bind(); });
    const sb=b.querySelector('#signBtn'); if(sb) sb.onclick=sign;
    const ok=b.querySelector('#okC'); if(ok) ok.onclick=()=>A.closeModal();
  };
  const sign=()=>{
    const r=A.ROOMS.find(q=>q.id===room); const rt=A.ROUTEMAP[route]; if(!r||!rt) return;
    if(rt.pay>0) A.addMoney(rt.pay);
    let extra='';
    if(route==='seongbul'){ A.addFame(3); G.buff++; A.sv.buff(); const gift=['glass','brass','ward','key'][Math.floor(Math.random()*4)]; A.addMat(gift,2); extra=' 오싹스타 +3 · 복 버프 · 유물 '+A.MATS[gift].n+' x2'; }
    else if(route==='toechi'){ A.addFame(-2); extra=' 평판 -2'; }
    else if(route==='donggeo'){ const gh=r.ghost; if(!G.roster[gh]){ G.roster[gh]={stage:1,dispatch:null}; A.sv.roster(gh); } extra=' '+A.GHOSTS[gh].name+'이(가) 하숙방에 입주했다!'; }
    G.rooms[r.id]={route:route,t:Date.now(),cleared:rt.id==='toechi'}; A.sv.room(r.id);
    SND.sfx('stamp'); SND.sfx('fanfare');
    m.body.innerHTML='<div style="text-align:center"><p>'+r.name+' · '+rt.name+' 루트</p><div class="stamp-big">계약</div><h3 style="margin-top:8px">도장 쿵!</h3><p>'+extra.trim()+'</p><div class="mrow"><button class="btn btn-gold" id="okS">확인</button></div></div>';
    const ok=m.body.querySelector('#okS'); ok.onclick=()=>{ A.closeModal(); A.UI.refreshDots(); };
    renderRooms();
  };
  bind();
}
/* ================= RECEIPT (IMG_1261 그래픽 중심 영수증 3장) ================= */
function zigClip(teeth,amp){
  const N=teeth||14, T=amp||7; const pts=[];
  for(let i=0;i<=N;i++) pts.push((i/N*100).toFixed(2)+'% '+(i%2?T:0)+'px');
  for(let i=N;i>=0;i--) pts.push((i/N*100).toFixed(2)+'% calc(100% - '+(i%2?T:0)+'px)');
  return 'clip-path:polygon('+pts.join(',')+');padding-top:'+(T+8)+'px;padding-bottom:'+(T+8)+'px;';
}
A.showReceipt=function(s, flame){
  const fameGain=Math.max(0,G.fame-s.fame0);
  const grade=s.served>=6?'S':s.served>=4?'A':s.served>=2?'B':'C';
  const cost=Math.round(s.sales*0.32)+6000;
  const flames=(G.flames||0)+flame; G.flames=flames; A.LS.set('flames',flames);
  const net=s.sales-cost;
  // 그래프용 최근 기록 (실제 정산값만)
  let hist=A.LS.get('stat.hist',[]); hist=Array.isArray(hist)?hist.slice(-3):[]; hist.push({s:s.sales,c:cost}); A.LS.set('stat.hist',hist.slice(-4));
  const maxV=Math.max(1000,...hist.map(h=>Math.max(h.s||0,h.c||0)));
  const score=Math.min(5,Math.round((2.2+s.served*0.45+(s.sales>=80000?0.8:0)+(s.lost===0?0.6:0))*10)/10);
  const full=Math.floor(score);
  let starHtml=''; for(let i=0;i<5;i++) starHtml+='<span class="pico">'+PX.icon(i<full?'star':'star0')+'</span>';
  const likePct=Math.min(100,Math.round(G.fame/Math.max(10,G.fame+20)*100));
  let topId=G.slots.find(x=>x)||'curtain'; A.GOODS.forEach(g=>{ if(s.top&&g.name===s.top) topId=g.id; });
  const topGoods=A.GOODMAP[topId]||A.GOODS[0];
  const costPct=Math.min(100, s.sales>0?Math.round(cost/s.sales*100):100);
  let gcols=''; let gx='';
  hist.forEach((h,i)=>{ const hs=Math.max(4,Math.round((h.s||0)/maxV*44)), hc=Math.max(3,Math.round((h.c||0)/maxV*44)); const today=(i===hist.length-1);
    gcols+='<div class="gcol '+(today?'today':'')+'" style="height:'+Math.max(hs,hc)+'px">'+(today?'<em>TODAY</em>':'')+'<i style="height:'+hs+'px"></i><i class="c" style="height:'+hc+'px"></i></div>';
    gx+='<span>'+(today?'오늘':'-'+(hist.length-1-i))+'</span>'; });
  const root=document.getElementById('modalRoot');
  root.innerHTML='<div class="rcpt-bg"><div class="rcpt-sheet">'+
    '<div class="rcpt-top">'+
      '<div class="rcpt-hero"><img src="assets/walk0.png" alt=""></div>'+
      '<div class="rcpt-score"><div class="rs-lb">오늘의 복덕방 점수</div><div class="rs-row"><span class="rs-stars">'+starHtml+'</span><span class="rs-num">'+score.toFixed(1)+'</span></div>'+
        '<div class="rs-flame"><span class="pico">'+PX.icon('fire')+'</span><span>장인의 불꽃 x'+flame+' 획득하였습니다!</span></div></div>'+
      '<div class="rcpt-cast"><img src="assets/npc-mgk.png" alt=""><img src="assets/npc-shibuya-girl.png" alt=""><img src="assets/npc-survivor.png" alt=""><img src="assets/npc-streamer.png" alt=""><img src="assets/npc-princess-girl-v2.png" alt=""></div>'+
    '</div>'+
    '<div class="rcpt-row">'+
      '<div class="rcpt-torn" style="'+zigClip(13,7)+'"><div class="rt-h">오싹스타 등급</div><div class="grade-badge">'+grade+'</div>'+
        '<div class="star-row">'+starHtml+'</div>'+
        '<div class="rline"><span>점수</span><b>'+score.toFixed(1)+'</b></div>'+
        '<div class="rline"><span>이번 판 평판</span><b>+'+fameGain+'</b></div>'+
        '<div class="rline"><span>좋아요</span><b>'+G.fame+'</b></div><div class="bar"><i style="width:'+likePct+'%"></i></div>'+
        '<div class="rline"><span>복 버프</span><b>x'+G.buff+'</b></div></div>'+
      '<div class="rcpt-wrap"><div class="rcpt-torn" style="'+zigClip(13,7)+'"><div class="rt-h">최고 매출 굿즈</div>'+
        '<div class="g-icon"><span class="pico">'+PX.svgSpr(PX.goods[topGoods.id])+'</span></div>'+
        '<div class="rt-big" style="font-size:10px">'+(s.top||'—')+'</div>'+
        '<div class="rt-big" style="font-size:17px">'+A.fmt(s.topPrice||0)+'</div>'+
        '<div class="rline"><span>총 매출</span><b>'+A.fmt(s.sales)+'</b></div>'+
        '<div class="rline"><span>손님 응대</span><b>'+s.served+'명</b></div>'+
        ((s.tip||0)>0?'<div class="rline"><span>차 팁</span><b>'+A.fmt(s.tip)+'</b></div>':'')+
        ((s.tea||0)>0?'<div class="rline"><span>정화수</span><b>'+s.tea+'잔</b></div>':'')+
        '</div><div class="rcpt-stamp">복덕방</div></div>'+
      '<div class="rcpt-torn" style="'+zigClip(13,7)+'"><div class="rt-h">정산 · 매출 vs 유지비</div>'+
        '<div class="graph">'+gcols+'</div><div class="gx">'+gx+'</div>'+
        '<div class="rline"><span>매출</span><b>+'+A.fmt(s.sales)+'</b></div><div class="bar"><i style="width:100%"></i></div>'+
        '<div class="rline"><span>유지비</span><b>-'+A.fmt(cost)+'</b></div><div class="bar cost"><i style="width:'+costPct+'%"></i></div>'+
        '<div class="profit"><span class="pico">'+PX.icon('coin')+'</span><span>순이익 '+A.fmt(net)+'</span></div></div>'+
    '</div>'+
    '<div class="rcpt-actions"><button id="rcptOk">확인</button></div>'+
  '</div></div>';
  root.classList.add('show');
  document.getElementById('rcptOk').onclick=()=>{ SND.sfx('coin'); A.closeModal(); A.UI.refreshDots(); };
};
/* ================= SETTINGS / PHONE ================= */
function sliderHTML(id,val){ return '<div class="pxslider" data-sl="'+id+'"><div class="trk"></div><div class="fill" style="width:'+Math.round(val*100)+'%"></div><div class="box" style="left:'+Math.round(val*100)+'%"></div></div>'; }
function openSettings(){
  const html='<div class="set-row"><span><b>BGM 볼륨</b><small>낮 복덕방 · 밤 창궐 구역 배경음</small></span>'+sliderHTML('bgm',G.bgmVol)+'</div>'+
    '<div class="set-row"><span><b>효과음 볼륨</b><small>도장 · 부적 · 블립 보이스</small></span>'+sliderHTML('sfx',G.sfxVol)+'</div>'+
    '<div class="set-row"><span><b>전체 음소거</b><small>모든 소리를 끈다</small></span><button class="pxswitch '+(G.sound?'on':'')+'" id="swMute" aria-label="음소거"><i></i><em>OFF</em></button></div>'+
    '<div class="set-row" style="border-bottom:0"><span><b>진행도 초기화</b><small>돈·재료·도감·귀신 전부 지워진다</small></span><button class="btn btn-red sm" id="btnReset">초기화</button></div>'+
    '<div id="resetBox"></div>'+
    '<div class="mrow"><button class="btn btn-teal" id="setOk">닫기</button></div>';
  const m=A.openModal(html,{title:'설정',cls:'p-slate'});
  const b=m.body;
  b.querySelectorAll('.pxslider').forEach(sl=>{
    const key=sl.dataset.sl; let drag=false;
    const set=e=>{ const r=sl.getBoundingClientRect(); let v=(e.clientX-r.left)/r.width; v=Math.max(0,Math.min(1,Math.round(v*20)/20)); if(key==='bgm')G.bgmVol=v; else G.sfxVol=v; sl.querySelector('.fill').style.width=Math.round(v*100)+'%'; sl.querySelector('.box').style.left=Math.round(v*100)+'%'; SND.applyVol(); A.sv.settings(); };
    sl.addEventListener('pointerdown',e=>{ drag=true; try{sl.setPointerCapture(e.pointerId);}catch(_){} set(e); if(key==='sfx') SND.sfx('pick'); });
    sl.addEventListener('pointermove',e=>{ if(drag) set(e); });
    sl.addEventListener('pointerup',()=>drag=false); sl.addEventListener('pointercancel',()=>drag=false);
  });
  const sw=b.querySelector('#swMute');
  const updSw=()=>{ sw.classList.toggle('on',G.sound); sw.querySelector('em').textContent=G.sound?'ON':'OFF'; };
  sw.onclick=()=>{ G.sound=!G.sound; A.sv.settings(); SND.updateBgm(); updSw(); SND.sfx('tap'); };
  b.querySelector('#btnReset').onclick=()=>{ SND.sfx('deny'); const rb=b.querySelector('#resetBox'); rb.innerHTML='<div class="warnbox">정말로 모든 진행도를 초기화할까요? 돈 · 재료 · 도감 · 하숙방 귀신이 전부 사라지고 되돌릴 수 없어요.<div class="mrow"><button class="btn btn-slate sm" id="rsNo">취소</button><button class="btn btn-red sm" id="rsYes">초기화</button></div></div>'; rb.querySelector('#rsNo').onclick=()=>{ rb.innerHTML=''; }; rb.querySelector('#rsYes').onclick=()=>{ A.LS.wipe(); try{localStorage.removeItem('flames');}catch(e){} location.reload(); }; };
  b.querySelector('#setOk').onclick=()=>{ SND.sfx('back'); A.closeModal(); };
}
function openPhone(){
  const apps=[
    {id:'codex', name:'도감', ic:'book', dot:A.notesCount()>G.seenNotes},
    {id:'craft', name:'공방', ic:'hammer', dot:A.GOODS.some(g=>A.recipeUnlocked(g)&&A.canCraft(g)&&A.stockCount(g.id)===0)},
    {id:'room', name:'파견', ic:'ghost', dot:Object.keys(G.roster).some(k=>G.roster[k]&&G.roster[k].dispatch&&G.roster[k].dispatch.until<=Date.now())},
    {id:'fame', name:'오싹스타', ic:'star', dot:false},
    {id:'gear', name:'업그레이드', ic:'up', dot:Object.keys(A.UPGRADES).some(k=>G.up[k]<A.UPGRADES[k].max&&G.money>=A.UPGRADES[k].costs[G.up[k]])||A.TALI_KEYS.some(k=>G.frag[k]>=A.TALI[k].cost)},
    {id:'settings', name:'설정', ic:'gear', dot:false}
  ];
  const d=new Date(); const hh=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
  const root=document.getElementById('modalRoot');
  root.innerHTML='<div class="phone-bg"><div class="phone-frame"><div class="phone-notch"></div><div class="phone-screen">'+
    '<div class="phone-status"><span>'+hh+'</span><div class="phone-sig"><i style="height:3px"></i><i style="height:5px"></i><i style="height:7px"></i><i style="height:9px"></i></div><div class="phone-batt"><span><i></i></span></div></div>'+
    '<div class="phone-apps">'+apps.map(a=>'<button class="papp" data-app="'+a.id+'"><span class="papp-ic">'+PX.appIcon(a.ic)+'</span><span>'+a.name+'</span><span class="dot '+(a.dot?'on':'')+'"></span></button>').join('')+'</div>'+
    '<div class="phone-dock"><b>성지폰</b><span>오싹 '+G.fame+' · 복 버프 x'+G.buff+'</span></div><div class="phone-home"></div>'+
    '</div><button class="phone-close" aria-label="닫기"><span class="pico">'+PX.icon('x')+'</span></button></div></div>';
  root.classList.add('show');
  root.querySelector('.phone-close').onclick=()=>{ SND.sfx('back'); A.closeModal(); };
  root.querySelector('.phone-bg').addEventListener('pointerdown',e=>{ if(e.target===e.currentTarget) A.closeModal(); });
  root.querySelectorAll('[data-app]').forEach(el=>el.onclick=()=>{ const id=el.dataset.app; SND.sfx('tab');
    if(id==='settings'){ openSettings(); return; }
    A.closeModal();
    if(id==='codex'){ A.UI.show('codex'); }
    else if(id==='craft'){ P.sub='craft'; A.UI.show('craft'); setSub('craft'); }
    else if(id==='room'){ P.sub='room'; A.UI.show('craft'); setSub('room'); }
    else if(id==='gear'){ P.sub='gear'; A.UI.show('craft'); setSub('gear'); }
    else if(id==='fame'){ openFame(); }
  });
}
function openFame(){
  const seen=A.seenCount(); const notes=A.notesCount();
  const html='<div style="display:flex;gap:10px;align-items:center"><img src="assets/seongji-front.png" style="height:96px;image-rendering:pixelated"><div><b style="color:#ffe4b5;font-size:15px">유성지 · 마지막 성지</b><p>오싹스타 팔로워 <b style="color:#3fd6a4">'+G.fame+'</b> · 복 버프 x'+G.buff+'</p></div></div>'+
    '<div class="mini-stats"><div class="mini-stat">누적 매출<b>'+A.fmt(G.stat.sales)+'</b></div><div class="mini-stat">최고 일매출<b>'+A.fmt(G.stat.best)+'</b></div><div class="mini-stat">응대한 손님<b>'+G.stat.served+'</b></div><div class="mini-stat">장인의 불꽃<b>'+(G.flames||0)+'</b></div><div class="mini-stat">도감 발견<b>'+seen+' / 150</b></div><div class="mini-stat">복원한 수첩<b>'+notes+' / 5</b></div></div>'+
    '<h3 style="margin:10px 0 4px;font-size:12.5px;color:var(--warm)">복덕방 손님 도감 · 6인</h3>'+
    '<div class="npc-book">'+[['npc-mgk','문경관','동업자'],['npc-survivor','생존자','단골'],['npc-streamer','스트리머','단골'],['npc-vip','퇴마사','단골'],['npc-shibuya-girl','시부야 걸','특별 의뢰인'],['npc-princess-girl-v2','공주','VIP 고액']].map(n=>'<span class="npc-cell"><img src="assets/'+n[0]+'.png" alt=""><b>'+n[1]+'</b><small>'+n[2]+'</small></span>').join('')+'</div>'+
    '<div class="mrow"><button class="btn btn-teal" id="okF">닫기</button></div>';
  const m=A.openModal(html,{title:'오싹스타',cls:'p-slate'});
  m.body.querySelector('#okF').onclick=()=>A.closeModal();
}
function setSub(sub){
  P.sub=sub;
  document.querySelectorAll('#craftTabs .subbtn').forEach(b=>b.classList.toggle('active',b.dataset.sub===sub));
  ['craft','room','gear'].forEach(s=>{ const el=$('sub-'+s); if(el) el.classList.toggle('active',s===sub); });
  if(sub==='craft') renderRecipes(); else if(sub==='room') renderRooms(); else renderGear();
}
/* ================= INIT / TICK ================= */
function init(){
  // sub tabs
  document.querySelectorAll('#craftTabs .subbtn').forEach(b=>b.onclick=()=>{ SND.sfx('tab'); setSub(b.dataset.sub); });
  // phone
  const pb=$('phoneBtn'); if(pb) pb.onclick=()=>{ SND.resume(); SND.sfx('tab'); openPhone(); };
  // nav (legacy)
  document.querySelectorAll('.navbtn').forEach(b=>b.onclick=()=>{ SND.resume(); SND.playBgm(); SND.sfx('tab'); A.UI.show(b.dataset.tab); });
  A.openShelfModal=openShelfModal;
  // waiting for dispatch timers → refresh room list every 1s when craft tab visible
  setInterval(()=>{ if(!G.roster) return; const due=Object.keys(G.roster).some(k=>G.roster[k]&&G.roster[k].dispatch&&G.roster[k].dispatch.until<=Date.now()&&!G.roster[k].dispatch._noted); if(due){ Object.keys(G.roster).forEach(k=>{ const r=G.roster[k]; if(r&&r.dispatch&&r.dispatch.until<=Date.now()&&!r.dispatch._noted){ r.dispatch._noted=true; A.toast(A.GHOSTS[k].name+' 파견 복귀 완료 — 보상을 받으세요'); A.UI.refreshDots(); } }); } if(A.UI.tab==='craft' && P.sub==='room') { /* live countdown */ const elc=$('roomList'); if(elc && elc.querySelector('[data-fast]')) renderRooms(); } }, 1000);
}
function onShow(tab){
  P.tab=tab;
  if(tab==='altar') renderAltar();
  if(tab==='craft') setSub(P.sub);
  if(tab==='codex') renderCodex();
}
function tick(now){
  if(P.tab==='altar'){ P.noteT=now/1000; if(!P.lastAltar||now-P.lastAltar>110){ P.lastAltar=now; drawAltarCanvas(now/1000); refreshAltarNums(); } }
}
function refreshAltarNums(){
  const grid=$('altarList'); if(!grid) return;
  const cards=grid.querySelectorAll('.res-card');
  A.ALTAR_RES.forEach((k,i)=>{ const c=cards[i]; if(!c) return; const amt=Math.floor(A.altarAmount(k)); const cap=A.MATS[k].cap+G.candle*2; const sm=c.querySelector('small'); if(sm) sm.textContent='고임 '+amt+'/'+cap+' · '+Math.round(A.altarRateSec(k))+'초마다 +1'; const btn=c.querySelector('button'); if(btn) btn.disabled=amt<1; });
}
window.Panels={init,onShow,tick,renderAltar,renderCraft,renderCodex,openSettings,openPhone,openContract,openShelfModal,renderRooms};A.Panels=window.Panels;
})();
