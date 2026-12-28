/* boot.js — 부팅 · 아이콘 주입 · 탭/모드 전환 · 메인 루프 */
(function(){
'use strict';
const A=window.LSAPP, PX=window.PX, G3=window.G3, G=A.G, SND=A.SND;
function injectIcons(){
  const set=(id,html)=>{ const e=document.getElementById(id); if(e) e.innerHTML=html; };
  set('icoMoney',PX.icon('coin')); set('icoFame',PX.icon('fame')); set('icoPhone',PX.icon('phone')); set('icoBag',PX.icon('bag'));
  set('qsOfudaIco',PX.svgSpr(PX.tali.basic)); set('qsFlashIco',PX.icon('flash')); set('qsSaltIco',PX.icon('salt'));
  set('cornerOpenTxt','OPEN');
}
function showBootErr(tag,e){
  try{
    console.error('[BOOT]',tag,e);
    window.__bootErrs=(window.__bootErrs||[]); window.__bootErrs.push(tag+': '+(e&&e.message||e));
    let bar=document.getElementById('bootErrBar');
    if(!bar){ bar=document.createElement('div'); bar.id='bootErrBar'; bar.style.cssText='position:fixed;top:6px;left:6px;right:6px;z-index:99999;background:#5c1a1a;color:#ffe4b5;font-size:11px;padding:6px 8px;border:1px solid #d98872;word-break:break-all'; document.body.appendChild(bar); }
    bar.textContent='ERR '+window.__bootErrs.join(' | ');
  }catch(_){}
}
function boot(){
  window.addEventListener('error',ev=>{ showBootErr('err',ev.error||ev.message); });
  window.addEventListener('unhandledrejection',ev=>{ showBootErr('rej',ev.reason); });
  try{ A.loadState(); }catch(e){ showBootErr('loadState',e); }
  try{ injectIcons(); }catch(e){ showBootErr('injectIcons',e); }
  try{ A.hud(); }catch(e){ showBootErr('hud',e); }
  document.head.insertAdjacentHTML('beforeend','<style>.tab::-webkit-scrollbar,.modal::-webkit-scrollbar,.region-tabs::-webkit-scrollbar,.rcpt-bg::-webkit-scrollbar{display:none}.tab,.modal,.region-tabs,.rcpt-bg{scrollbar-width:none}</style>');
  try{ G3.attachJoystick(); }catch(e){ showBootErr('joy',e); }
  try{ window.Day3D.mount(); }catch(e){ showBootErr('Day3D.mount',e); }
  try{ window.Night3D.mount(); }catch(e){ showBootErr('Night3D.mount',e); }
  try{ window.Panels.init(); }catch(e){ showBootErr('Panels.init',e); }
  A.UI._onTab=function(tab){
    window.Day3D.setActive(tab==='day');
    window.Night3D.setActive(tab==='night');
    if(tab==='day'){ window.__lastGameTab='day'; G3.setMode('day'); SND.setSpace('day'); }
    else if(tab==='night'){ window.__lastGameTab='night'; G3.setMode(window.Night3D.state.inRun?'night-run':'night-lobby'); if(!window.Night3D.state.inRun) SND.setSpace('day'); }
    else { G3.setMode('panel'); G3.Prompt.set(null); }
    window.Panels.onShow(tab);
  };
  const bb=document.getElementById('backBtn');
  if(bb) bb.addEventListener('click',()=>{ SND.sfx('back'); A.UI.show(window.__lastGameTab||'day'); });
  // 모달(영수증·성지폰·설정·대화)이 열리면 토스트를 자동으로 숨긴다
  const mroot=document.getElementById('modalRoot');
  if(mroot && window.MutationObserver){
    new MutationObserver(()=>{ if(mroot.classList.contains('show')){ const t=document.getElementById('toast'); if(t) t.classList.remove('show'); } }).observe(mroot,{attributes:true,attributeFilter:['class']});
  }
  const pill=document.getElementById('interactPill');
  if(pill) pill.addEventListener('click',()=>{ SND.resume(); if(G3.onInteract) G3.onInteract(); });
  A.UI.show('day');
  // audio unlock on first gesture
  let unlocked=false;
  const unlock=()=>{ if(unlocked) return; unlocked=true; SND.resume(); SND.playBgm(); };
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock);
  function loop(now){
    try{
      window.Day3D.frame(now);
      window.Night3D.frame(now);
      window.Panels.tick(now);
    }catch(e){ console.error(e); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  setInterval(()=>{ try{A.UI.refreshDots();}catch(e){} }, 1800);
  A.UI.refreshDots();
  window.__booted=true;
}
function start(){
  if(document.fonts && document.fonts.ready){ Promise.race([document.fonts.ready, new Promise(r=>setTimeout(r,900))]).then(boot); } else boot();
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
