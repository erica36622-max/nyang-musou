/* core.js — 데이터 · 상태 · 저장 · 오디오 · UI 유틸 (이모지 0) */
(function(){
'use strict';
const LS={
  get(k,d){try{const v=localStorage.getItem('ms.'+k);return v===null?d:JSON.parse(v);}catch(e){return d;}},
  set(k,v){try{localStorage.setItem('ms.'+k,JSON.stringify(v));}catch(e){}},
  wipe(){try{const ks=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('ms.')===0)ks.push(k);}ks.forEach(k=>localStorage.removeItem(k));}catch(e){}}
};
/* ---------------- DATA ---------------- */
const MATS={
  salt:{n:'소금 결정',rate:6000,cap:8}, wax:{n:'촛농',rate:8000,cap:8}, mugwort:{n:'쑥향',rate:10000,cap:8},
  ink:{n:'먹물',rate:12000,cap:8}, hanji:{n:'한지',rate:10000,cap:8}, dark:{n:'어둠 조각',rate:15000,cap:6},
  white:{n:'백자 파편'}, vib:{n:'진동 파편'}, doll:{n:'낡은 인형'}, knot:{n:'젖은 매듭'}, bandage:{n:'하얀 붕대'},
  ward:{n:'대보름 부적'}, brass:{n:'녹슨 놋쇠'}, glass:{n:'깨진 거울'}, shard:{n:'검은 부적 조각'}, key:{n:'오래된 열쇠'},
  pass:{n:'합격 증명'}, hair:{n:'장산범 백발 털'}, crystal:{n:'공명 결정'}
};
const ALTAR_RES=['salt','wax','mugwort','ink','hanji','dark'];
const GOODS=[
 {id:'curtain',name:'차광·방음 커튼',mats:{dark:2,hanji:1},price:12000,target:'생존자',effect:'공포·소음 -80%',unlock:{t:'base'}},
 {id:'vase',name:'무표정 백자 화병',mats:{white:2,wax:1},price:18000,target:'생존자',effect:'하자 은폐·인테리어',unlock:{t:'codex2',g:'dalgyal'}},
 {id:'plaque',name:'액운 차단 문패',mats:{shard:2,brass:1},price:30000,target:'퇴마사',effect:'악운 방어·고급 매물',unlock:{t:'buy',cost:30000}},
 {id:'water',name:'방습·서늘 정화수',mats:{knot:2,salt:2},price:15000,target:'생존자',effect:'냉감·습기 제거',unlock:{t:'base'}},
 {id:'device',name:'리얼 공포 체험 장치',mats:{vib:3,doll:1},price:34000,target:'스트리머',effect:'호실 공포지수 MAX',unlock:{t:'codex2',g:'yanari'}},
 {id:'speaker',name:'초감도 안내 스피커',mats:{vib:2,brass:2},price:26000,target:'스트리머',effect:'비대면 안내 자동화',unlock:{t:'codex3',g:'chwujun'}},
 {id:'mat',name:'도난 방지 현관 매트',mats:{ward:2,hanji:2},price:22000,target:'생존자',effect:'야반도주 원천 봉쇄',unlock:{t:'base'}},
 {id:'frame',name:'감시·경고 액자',mats:{glass:2,brass:2},price:30000,target:'스트리머',effect:'침입자 경보·공포',unlock:{t:'codex2',g:'hongkong'}},
 {id:'neon',name:'심야 네온 부적등',mats:{glass:1,wax:2},price:36000,target:'퇴마사',effect:'야간 호객·노출 UP',unlock:{t:'buy',cost:45000}},
 {id:'bandage',name:'병동 수호 붕대',mats:{bandage:2,mugwort:1},price:28000,target:'퇴마사',effect:'기절 방지·배터리 보호',unlock:{t:'codex3',g:'mul'}},
 {id:'bell',name:'새벽 종 부적',mats:{key:1,brass:3},price:42000,target:'퇴마사',effect:'동네 음기 즉시 -20',unlock:{t:'clear',z:'church'}},
 {id:'relic',name:'전설의 흉가 성물',mats:{hair:1,crystal:2},price:280000,target:'VIP',effect:'경매 최고가',unlock:{t:'note',i:5}}
];
const GOODMAP={}; GOODS.forEach(g=>GOODMAP[g.id]=g);
const REGIONS=['빌라 1~4층','폐병원','폐교회·폐교','저수지·폐터널','산·지하 봉인','해외·시즌 한정'];
const GHOSTS={
 eoduk:{num:1,name:'어둑시니',rank:'희귀',region:0,inDemo:true,spr:'eoduk',hint:'불빛을 내리고 접근해 부적 — 시선을 주면 달아오른다',drop:{dark:2},
  st:['빌라 201호 거실 구석. 불빛이 닿자 두 눈이 붉게 번뜩였다.','불빛을 피해 다가가 부적으로 봉인했다. 그림자가 잠시 고개를 숙였다.','그것은 관리인의 그림자였다. 밤마다 주민의 수를 세며, 아직도 이름이 불리길 기다린다.']},
 dalgyal:{num:2,name:'달걀귀신',rank:'일반',region:0,inDemo:true,spr:'dalgyal',hint:'손전등을 끄고 접근해 부적 — 빛을 보면 달려든다',drop:{white:2},
  st:['문틈에 하얀 달걀 같은 얼굴이 떠 있었다. 마주치자 얼굴에 금이 갔다.','손전등을 끄자 그 자리에 멈춰 섰다. 조용히 부적을 붙이자 봉인됐다.','금 간 얼굴 안에는 오래전 이 빌라에서 떠나지 못한 세입자의 이름이 적혀 있었다.']},
 yanari:{num:3,name:'야나리',rank:'일반',region:0,inDemo:true,spr:'yanari',hint:'박자에 맞춰 부적 — 진동하는 소리를 따라간다',drop:{vib:2,doll:1},
  st:['빈 방 천장에서 규칙적으로 울리는 진동. 구석의 작은 그림자가 박자를 맞추고 있었다.','박자에 맞춰 부적을 붙이자 진동이 멎었다. 귀가 뻥 뚫렸다.','야나리는 소리를 먹고 자란다. 이 빌라에 조용한 밤이 없었던 이유다.']},
 changgwi:{num:6,name:'창귀',rank:'희귀',region:0,inDemo:false,spr:'unknown',hint:'이름을 부르지 마라 — 2차 오픈',drop:{},
  st:['산길에서 사냥꾼의 이름을 따라 부르는 것.','아직 목격되지 않았다.','2차 업데이트에서 개방된다.']},
 mgk:{num:7,name:'문경관',rank:'희귀',region:0,inDemo:false,spr:'unknown',hint:'소리를 따라온다 — 2차 오픈',drop:{},
  st:['닫힌 관리실 문 너머에서 목소리만 들린다.','아직 목격되지 않았다.','첫 계약자이자 복덕방의 동업자. 2차 업데이트에서 개방된다.']},
 yagwang:{num:8,name:'야광귀',rank:'일반',region:0,inDemo:false,spr:'unknown',hint:'대나무 체 — 2차 오픈',drop:{},
  st:['신발을 숨기는 밤의 손님.','아직 목격되지 않았다.','2차 업데이트에서 개방된다.']},
 jayu:{num:9,name:'자유로 귀신',rank:'희귀',region:0,inDemo:false,spr:'unknown',hint:'검은 안경 — 정면 회피',drop:{},
  st:['심야 도로 위 검은 안경의 형체.','아직 목격되지 않았다.','2차 업데이트에서 개방된다.']},
 chwujun:{num:10,name:'201호 취준생',rank:'사연',region:0,inDemo:true,spr:'chwujun',hint:'말을 걸어 합격 문자를 읽어 줘 — 3성 성불',drop:{shard:2,pass:1},
  st:['201호 책상 앞. 꺼진 모니터만 켜진 방에서 누군가 휴대폰을 붙들고 있었다.','몇 년째 같은 메시지를 기다렸다. 합격 문자를 소리 내어 읽어 주자 고개를 끄덕였다.','"합격입니다." 그 한 줄을 함께 듣고 나면, 그는 더 이상 이 방에 없어도 된다.']},
 jeonhak:{num:11,name:'302호 전학생',rank:'사연',region:0,inDemo:false,spr:'unknown',hint:'고백 편지 우체통 — 2차 오픈',drop:{},
  st:['302호 문 앞에 놓인 부치지 못한 편지.','아직 목격되지 않았다.','2차 업데이트에서 개방된다.']},
 cat:{num:12,name:'빌라 지하 길냥이 영혼',rank:'사연',region:0,inDemo:false,spr:'unknown',hint:'따뜻한 물과 담요 — 2차 오픈',drop:{},
  st:['지하 계단 밑 작은 발소리.','아직 목격되지 않았다.','따뜻한 물 한 그릇이면 1층 마스코트가 된다. 2차 업데이트에서 개방된다.']},
 nurse:{num:26,name:'폐병원 204호 간호사',rank:'사연',region:1,inDemo:false,spr:'unknown',hint:'차트에 붉은 도장 — 2차 오픈',drop:{},
  st:['204호 침대 옆, 아직 식지 않은 차트.','아직 목격되지 않았다.','2차 업데이트에서 개방된다.']},
 hongkong:{num:51,name:'홍콩할매',rank:'희귀',region:2,inDemo:true,spr:'hongkong',hint:'뒤돌아보지 마라 — 등 뒤에 6초 두면 사라진다',drop:{ward:1,brass:2,glass:2},
  st:['복도 끝, 뒤돌아봤을 때만 서 있는 할매. 등 뒤에서 천천히 다가오고 있었다.','숨을 죽이고 앞만 보며 걸었다. 여섯 초 뒤, 등 뒤의 기척이 사라졌다.','그녀는 뒤돌아보는 사람을 데려간다. 살아 돌아온 것은 뒤를 보지 않았기 때문이다.']},
 keeper:{num:52,name:'폐교회 늙은 관리인',rank:'사연',region:2,inDemo:false,spr:'unknown',hint:'종을 한 번 울려라 — 2차 오픈',drop:{},
  st:['종탑 아래, 밧줄을 붙든 그림자.','아직 목격되지 않았다.','2차 업데이트에서 개방된다.']},
 mul:{num:76,name:'물귀신',rank:'희귀',region:3,inDemo:true,spr:'mul',hint:'소금선을 그어라 — 부적은 통하지 않는다',drop:{knot:2,bandage:1},
  st:['바닥에 고인 검은 물 위로 젖은 머리카락이 번져 나왔다.','소금선을 긋자 물이 끊겼다. 물귀신은 경계를 넘지 못하고 가라앉았다.','물은 어둠을 타고 번진다. 소금선은 그 길을 끊는 유일한 경계였다.']},
 jangsan:{num:101,name:'장산범',rank:'보스',region:4,inDemo:true,spr:'jangsan',hint:'부적을 세 번 맞춰라 — 산 너머 봉인 제단의 보스',drop:{hair:1},
  st:['산 너머에서 누군가 내 이름을 불렀다. 두 번은 대답하지 마라.','거대한 흰 털의 형체가 제단 앞을 지킨다. 부적이 세 번 꽂히자 무너져 내렸다.','장산범은 산의 이름을 먹고 자란다. 제단의 봉인이 다시 잠겼다.']}
};
const GHOST_LIST=Object.keys(GHOSTS);
const ZONES=[
 {id:'villa201',name:'빌라 201~301호',tag:'Lv.1',desc:'낡은 복도와 201호 거실·서재. 거대한 어둑시니가 시선을 느낀다.',ghosts:['eoduk','chwujun','yanari']},
 {id:'hospital',name:'폐병원',tag:'Lv.2',desc:'침수된 지하 병동. 달걀귀신·물귀신·홍콩할매가 뒤섞여 있다.',ghosts:['dalgyal','mul','hongkong']},
 {id:'church',name:'폐교회',tag:'Lv.3',desc:'무너진 예배당과 종탑. 홍콩할매·야나리·달걀귀신이 더 사납다.',ghosts:['hongkong','yanari','dalgyal']},
 {id:'jangsan',name:'장산범 봉인 제단',tag:'보스',locked:false,desc:'여울과 산길 위 봉인 제단. 거대한 장산범이 배회한다 — 부적 세 발을 맞혀라.',ghosts:['jangsan']}
];
const DISPATCH=[
 {id:'hospital',name:'폐병원',loot:['bandage','white']},
 {id:'church',name:'폐교회',loot:['ward','brass','key']},
 {id:'school',name:'폐교',loot:['doll','vib']},
 {id:'lake',name:'저수지',loot:['knot','glass']}
];
const AFFINITY={eoduk:'school',dalgyal:'hospital',yanari:'school',mul:'lake',hongkong:'church',chwujun:'school'};
const ROOMS=[
 {id:'r201',name:'201호',ghost:'eoduk',desc:'거실 구석에 어둑한 그림자가 서 있다'},
 {id:'r202',name:'202호',ghost:'dalgyal',desc:'문틈으로 하얀 달걀 같은 얼굴이 보인다'},
 {id:'r301',name:'301호',ghost:'yanari',desc:'밤마다 천장에서 진동 박자가 들린다'},
 {id:'r302',name:'302호',ghost:'chwujun',desc:'불 꺼진 방에서 모니터 불빛만 켜져 있다'},
 {id:'rb1',name:'지하 창고',ghost:'mul',desc:'장마철이면 바닥에 검은 물이 차오른다'},
 {id:'r401',name:'옥상 계단',ghost:'hongkong',desc:'복도 끝, 뒤돌아보면 서 있는 할매'}
];
const ROUTES=[
 {id:'seongbul',name:'성불',tag:'영구 복 버프',pay:0,rent:30000,desc:'오싹스타 +3 · 영구 복 버프(판매가 +5%) · 유물 획득'},
 {id:'toechi',name:'퇴치',tag:'빠른 현금',pay:120000,rent:0,desc:'즉시 계약금 12만 · 그 호실은 다시 못 씀 · 평판 -2'},
 {id:'jeonghwa',name:'정화',tag:'안정 장기',pay:20000,rent:55000,desc:'민원 0% · 장기 고가 계약'},
 {id:'eunpye',name:'은폐',tag:'고위험',pay:0,rent:75000,desc:'비용 0원 · 발각 리스크(밤 이벤트)'},
 {id:'teukhwa',name:'특화',tag:'스트리머',pay:30000,rent:150000,desc:'스트리머·유튜버에게 월세 3~5배'},
 {id:'donggeo',name:'동거(고용)',tag:'고용',pay:0,rent:0,desc:'귀신이 하숙방 입주 → 야간 파견·진화'}
];
const ROUTEMAP={}; ROUTES.forEach(r=>ROUTEMAP[r.id]=r);
const UPGRADES={
 flash:{name:'손전등 배터리',max:5,costs:[0,15000,30000,50000,80000],effect:'최대 배터리 +20 · 조명 거리 +'},
 bag:{name:'영혼 가방 용량',max:5,costs:[0,20000,40000,60000,90000],effect:'전리품 칸 +2 (6 → 14)'},
 ofuda:{name:'퇴마 도구 등급',max:3,costs:[0,25000,60000],effect:'기본 부적 +2 · 소금 +1',names:['하급 부적','붉은 인주 부적','비전 부적']},
 shelf:{name:'진열대 칸수',max:5,costs:[0,30000,50000,80000,120000],effect:'진열대 4칸 → 8칸'}
};
const CANDLE_COSTS=[0,12000,25000,45000,70000,100000];
const TALI={
 basic:{name:'기본 부적',cost:3,desc:'표준 봉인 부적. 매 밤 무료 보급 외에 예비분을 영구 제작'},
 stun:{name:'속박 부적',cost:3,desc:'귀신을 6초 속박 — 속박된 귀신을 기본 부적으로 봉인하면 3성!'},
 fire:{name:'화부',cost:3,desc:'도트 화상 — 2.5초 뒤 2성 봉인'},
 thunder:{name:'번개 부적',cost:3,desc:'연쇄 번개 — 주변 귀신까지 2성 봉인'}
};
const TALI_KEYS=['basic','stun','fire','thunder'];
const NOTES=[
 {t:'1쪽 · 창궐 0일차',need:'핵심 괴담 2종 목격',check:()=>seenCount()>=2,
  txt:'창궐 0일차. 해가 지고 사이렌이 울리던 밤, 마을의 불이 하나씩 꺼졌다. 이 빌라의 붉은 등만 남았다.'},
 {t:'2쪽 · 결계등',need:'핵심 괴담 4종 목격',check:()=>seenCount()>=4,
  txt:'손녀야, 결계등은 절대 끄지 마라. 그 불은 귀신을 쫓는 게 아니라, 밖의 것들이 너를 못 보게 가려 주는 거란다.'},
 {t:'3쪽 · 성불',need:'핵심 괴담 2종 공략(2단계)',check:()=>clearCount(2)>=2,
  txt:'성불은 쫓아내는 게 아니다. 못 다 한 말을 끝내 주는 것이다. 201호 아이는 아직 합격 문자를 기다린다.'},
 {t:'4쪽 · 흉터',need:'핵심 괴담 4종 공략(2단계)',check:()=>clearCount(2)>=4,
  txt:'그날 밤 바깥에서 돌아온 건 너 하나뿐이었다. 볼의 그 상처는… 네가 스스로 그은 거란다. 기억나느냐?'},
 {t:'5쪽 · 성지(聖地)',need:'핵심 괴담 3종 진실(3단계)',check:()=>clearCount(3)>=3,
  txt:'성지는 땅이 아니라 사람이란다. 이 빌라가 마지막으로 지켜 줄 수 있는 건… 너, 유성지 하나뿐.'}
];
function seenCount(){let n=0;GHOST_LIST.forEach(k=>{if(G.codex[k]>=1)n++;});return n;}
function clearCount(st){let n=0;GHOST_LIST.forEach(k=>{if(G.codex[k]>=st)n++;});return n;}
/* ---------------- STATE ---------------- */
const G={};
function loadState(){
  G.money=LS.get('money',80000); G.fame=LS.get('fame',5);
  G.mat={}; Object.keys(MATS).forEach(k=>G.mat[k]=LS.get('mat.'+k,k==='salt'?4:k==='wax'?2:k==='mugwort'?2:k==='ink'?1:k==='hanji'?3:k==='dark'?2:0));
  G.stock={}; GOODS.forEach(g=>{const d=LS.get('stock.'+g.id,null); G.stock[g.id]=d===null?(g.id==='curtain'?[12000,12000]:[]):d;});
  G.codex={}; GHOST_LIST.forEach(k=>G.codex[k]=LS.get('codex.'+k,0));
  G.up={}; Object.keys(UPGRADES).forEach(k=>G.up[k]=LS.get('up.'+k,1));
  G.candle=LS.get('up.candle',1);
  G.bought={}; GOODS.forEach(g=>G.bought[g.id]=LS.get('bought.'+g.id,false));
  G.roster={}; GHOST_LIST.forEach(k=>G.roster[k]=LS.get('ghost.'+k,null));
  G.rooms={}; ROOMS.forEach(r=>G.rooms[r.id]=LS.get('room.'+r.id,null));
  G.clear={}; ['villa201','hospital','church'].forEach(z=>G.clear[z]=LS.get('clear.'+z,false));
  G.altar={}; ALTAR_RES.forEach(k=>G.altar[k]=LS.get('altar.'+k,null));
  G.slots=LS.get('slots',['curtain',null,null,null,null,null,null,null]);
  if(!Array.isArray(G.slots)||G.slots.length<8){const s=Array.isArray(G.slots)?G.slots:[];G.slots=s.concat(new Array(8-s.length).fill(null)).slice(0,8);}
  G.sound=LS.get('set.mute',false); G.bgmVol=LS.get('set.bgm',0.55); G.sfxVol=LS.get('set.sfx',0.8);
  G.control=LS.get('set.control','buttons');
  G.frag={}; G.tali={}; TALI_KEYS.forEach(k=>{G.frag[k]=LS.get('frag.'+k,0); G.tali[k]=LS.get('tali.'+k,0);});
  G.stat={sales:LS.get('stat.sales',0), served:LS.get('stat.served',0), runs:LS.get('stat.runs',0), best:LS.get('stat.best',0)};
  G.buff=LS.get('buff',0);
  G.seenNotes=LS.get('seen.notes',0);
}
const sv={
 money(){LS.set('money',G.money);}, fame(){LS.set('fame',G.fame);},
 mat(k){LS.set('mat.'+k,G.mat[k]);}, stock(k){LS.set('stock.'+k,G.stock[k]);},
 codex(k){LS.set('codex.'+k,G.codex[k]);}, up(k){LS.set('up.'+k,G.up[k]);}, candle(){LS.set('up.candle',G.candle);},
 bought(k){LS.set('bought.'+k,G.bought[k]);}, roster(k){LS.set('ghost.'+k,G.roster[k]);}, room(k){LS.set('room.'+k,G.rooms[k]);},
 clear(z){LS.set('clear.'+z,G.clear[z]);}, altar(k){LS.set('altar.'+k,G.altar[k]);}, slots(){LS.set('slots',G.slots);},
 settings(){LS.set('set.mute',G.sound);LS.set('set.bgm',G.bgmVol);LS.set('set.sfx',G.sfxVol);LS.set('set.control',G.control);},
 frag(k){LS.set('frag.'+k,G.frag[k]);}, tali(k){LS.set('tali.'+k,G.tali[k]);},
 stat(){LS.set('stat.sales',G.stat.sales);LS.set('stat.served',G.stat.served);LS.set('stat.runs',G.stat.runs);LS.set('stat.best',G.stat.best);},
 buff(){LS.set('buff',G.buff);}, seenNotes(){LS.set('seen.notes',G.seenNotes);}
};
G.sv=sv;
/* ---------------- HELPERS ---------------- */
function fmt(n){return '₩'+Math.round(n).toLocaleString('en-US');}
function addMat(k,n){G.mat[k]=Math.max(0,(G.mat[k]||0)+n); sv.mat(k);}
function addMoney(n){G.money=Math.max(0,Math.round(G.money+n)); sv.money(); hud();}
function addFame(n){G.fame=Math.max(0,G.fame+n); sv.fame(); hud();}
function shelfSlots(){return 4+(G.up.shelf-1);}
function maxBattery(){return 100+(G.up.flash-1)*20;}
function bagCap(){return 6+(G.up.bag-1)*2;}
function orudaKit(){return {ofuda:6+(G.up.ofuda-1)*2, salt:4+(G.up.ofuda-1)};}
function recipeUnlocked(g){const u=g.unlock; if(u.t==='base')return true; if(u.t==='codex2')return G.codex[u.g]>=2; if(u.t==='codex3')return G.codex[u.g]>=3; if(u.t==='buy')return !!G.bought[g.id]; if(u.t==='clear')return !!G.clear[u.z]; if(u.t==='note')return noteUnlocked(u.i); return false;}
function unlockText(g){const u=g.unlock; if(u.t==='base')return '기본 지급'; if(u.t==='codex2')return GHOSTS[u.g].name+' 도감 2단계'; if(u.t==='codex3')return GHOSTS[u.g].name+' 도감 3단계'; if(u.t==='buy')return '레시피 구매 '+fmt(u.cost); if(u.t==='clear')return '폐교회 전 구역 정화'; if(u.t==='note')return '할머니 수첩 '+u.i+'쪽'; return '';}
function noteUnlocked(i){return NOTES[i-1]?NOTES[i-1].check():false;}
function notesCount(){let n=0;NOTES.forEach(p=>{if(p.check())n++;});return n;}
function setCodex(id,stage){ if(!GHOSTS[id])return false; if((G.codex[id]||0)<stage){G.codex[id]=stage; sv.codex(id); return true;} return false; }
function stockCount(id){return (G.stock[id]||[]).length;}
function sellPrice(price){return Math.round(price*(1+0.05*G.buff));}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
/* ---------------- HUD / TOAST / MODAL ---------------- */
function hud(){
  const m=document.getElementById('hudMoney'), f=document.getElementById('hudFame');
  if(m) m.textContent=Math.round(G.money).toLocaleString('en-US');
  if(f) f.textContent=String(G.fame);
}
let toastT=null;
function toast(msg,ms){
  const mr=document.getElementById('modalRoot'); if(mr && mr.classList.contains('show')) return;
  const t=document.getElementById('toast'); if(!t)return;
  t.textContent=msg; t.classList.add('show');
  clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('show'), ms||1700);
}
let modalHandlers={};
function openModal(html, opts){
  opts=opts||{};
  const root=document.getElementById('modalRoot');
  root.innerHTML='<div class="modal-bg"><div class="modal '+(opts.cls||'')+'"><div class="m-head"><h3>'+(opts.title||'')+'</h3><button class="mclose" aria-label="닫기"><span class="pico">'+PX.icon('x')+'</span></button></div><div class="m-body">'+html+'</div></div></div>';
  root.classList.add('show');
  const close=()=>{root.classList.remove('show'); root.innerHTML=''; if(opts.onClose)opts.onClose();};
  root.querySelector('.mclose').onclick=()=>{SND.sfx('back');close();};
  const bg=root.querySelector('.modal-bg');
  bg.addEventListener('pointerdown',e=>{ if(e.target===bg){ close(); } });
  return {root, body:root.querySelector('.m-body'), close};
}
function closeModal(){const root=document.getElementById('modalRoot'); root.classList.remove('show'); root.innerHTML='';}
/* ---------------- AUDIO ---------------- */
const SND={
  ctx:null, master:null, sfxBus:null, sfxFilter:null, bgmDay:null, bgmNight:null, gDay:null, gNight:null, nightFilter:null,
  space:'day', mode:'day', ready:false, lastBlip:0, droneOsc:null, droneGain:null, hbTimer:null, tickTimer:null,
  init(){
    if(this.ready) return;
    try{
      const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
      this.ctx=new AC();
      this.master=this.ctx.createGain(); this.master.gain.value=1; this.master.connect(this.ctx.destination);
      this.sfxFilter=this.ctx.createBiquadFilter(); this.sfxFilter.type='lowpass'; this.sfxFilter.frequency.value=18000;
      this.sfxBus=this.ctx.createGain(); this.sfxBus.gain.value=G.sfxVol; this.sfxBus.connect(this.sfxFilter); this.sfxFilter.connect(this.master);
      this.nightFilter=this.ctx.createBiquadFilter(); this.nightFilter.type='lowpass'; this.nightFilter.frequency.value=1100;
      this.gDay=this.ctx.createGain(); this.gNight=this.ctx.createGain(); this.gNight.gain.value=0;
      const d=document.getElementById('bgmDay'), n=document.getElementById('bgmNight');
      try{ if(d){ this.bgmDay=this.ctx.createMediaElementSource(d); this.bgmDay.connect(this.gDay); this.gDay.connect(this.master);} }catch(e){}
      try{ if(n){ this.bgmNight=this.ctx.createMediaElementSource(n); this.bgmNight.connect(this.nightFilter); this.nightFilter.connect(this.gNight); this.gNight.connect(this.master);} }catch(e){}
      this.ready=true;
      this.applyVol();
    }catch(e){ this.ready=false; }
  },
  resume(){ this.init(); if(this.ctx&&this.ctx.state==='suspended'){try{this.ctx.resume();}catch(e){}} },
  applyVol(){
    if(!this.ready) return;
    const v=G.sound?1:0;
    this.sfxBus.gain.value=v*G.sfxVol;
    if(this.gDay) this.gDay.gain.value = (this.mode==='day'? G.bgmVol*v : 0);
    if(this.gNight) this.gNight.gain.value = (this.mode==='night'? G.bgmVol*v*0.85 : 0);
    this.master.gain.value=1;
  },
  blip(voice){
    if(!this.ready||G.sound||G.sfxVol<=0) return;
    const now=performance.now(); if(now-this.lastBlip<42) return; this.lastBlip=now;
    const c=this.ctx,t=c.currentTime;
    let f=330,ratio=1.01,dur=0.035,vol=0.05,type='square';
    if(voice==='seongji'){ f=196; ratio=0.5; dur=0.04; vol=0.055; type='square'; }
    else if(voice==='ghost'){ f=98; ratio=2.01; dur=0.075; vol=0.06; type='sine'; }
    else if(voice==='customer'){ f=310+((now/37|0)%5)*18; ratio=1.0; dur=0.03; vol=0.045; type='triangle'; }
    this.fm(f,ratio,dur,vol,null,type,0.9);
  },
  fm(freq,ratio,dur,vol,slide,type,modIdx,delay){
    if(!this.ready) return; const c=this.ctx,t=c.currentTime+(delay||0);
    try{
      const car=c.createOscillator(), mod=c.createOscillator(), mg=c.createGain(), g=c.createGain();
      car.type=type||'sine'; car.frequency.setValueAtTime(freq,t); if(slide) car.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t+dur);
      mod.frequency.setValueAtTime(freq*(ratio||1),t); mg.gain.setValueAtTime(freq*(modIdx==null?1.2:modIdx),t); mg.gain.exponentialRampToValueAtTime(0.01,t+dur);
      mod.connect(mg); mg.connect(car.frequency);
      g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
      car.connect(g); g.connect(this.sfxBus); car.start(t); mod.start(t); car.stop(t+dur+0.03); mod.stop(t+dur+0.03);
    }catch(e){}
  },
  noise(dur,vol,freqQ,delay,gainFreq){
    if(!this.ready) return; const c=this.ctx,t=c.currentTime+(delay||0);
    try{
      const len=Math.floor(c.sampleRate*dur), buf=c.createBuffer(1,len,c.sampleRate), d=buf.getChannelData(0);
      for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
      const src=c.createBufferSource(); src.buffer=buf;
      const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=gainFreq||freqQ||1200; f.Q.value=0.8;
      const g=c.createGain(); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
      src.connect(f); f.connect(g); g.connect(this.sfxBus); src.start(t);
    }catch(e){}
  },
  sfx(name){
    if(!this.ready||G.sound||G.sfxVol<=0) return;
    switch(name){
      case 'tap': this.fm(520,1.5,0.05,0.05,660,'square',0.5); break;
      case 'tab': this.fm(392,2,0.06,0.05,523,'square',0.6); break;
      case 'back': this.fm(392,1.5,0.06,0.04,262,'square',0.5); break;
      case 'open': this.fm(330,2,0.12,0.07,660,'square',0.8); this.fm(660,1,0.14,0.05,null,'triangle',0.4,0.1); break;
      case 'pick': this.fm(740,2,0.05,0.06,null,'square',0.5); this.fm(988,2,0.06,0.05,null,'square',0.5,0.05); break;
      case 'stamp': this.noise(0.16,0.32,300,0,260); this.fm(90,1.5,0.2,0.3,42,'sine',0.9); this.fm(320,2,0.09,0.08,180,'square',0.8,0.02); break;
      case 'coin': this.fm(988,2,0.07,0.07,null,'square',0.5); this.fm(1319,2,0.12,0.07,null,'square',0.5,0.06); break;
      case 'collect': this.fm(523,2,0.06,0.06,null,'triangle',0.5); this.fm(784,2,0.09,0.06,null,'triangle',0.5,0.05); break;
      case 'craft': this.fm(300,1.5,0.08,0.07,220,'square',0.8); this.noise(0.1,0.12,900,0.02,1400); this.fm(440,2,0.14,0.07,880,'triangle',0.6,0.1); break;
      case 'success': [523,659,784,1046].forEach((f,i)=>this.fm(f,2,0.16,0.07,null,'square',0.5,i*0.07)); break;
      case 'fanfare': [523,659,784,1046,1318].forEach((f,i)=>this.fm(f,1.5,0.2,0.07,null,'square',0.6,i*0.075)); this.noise(0.3,0.1,2000,0.3,4000); break;
      case 'error': this.fm(150,1.2,0.18,0.09,90,'sawtooth',0.5); break;
      case 'deny': this.fm(110,1.4,0.22,0.16,60,'sine',0.8); this.noise(0.1,0.14,200,0,180); break;
      case 'tick': this.fm(1400,3,0.025,0.05,null,'square',0.4); break;
      case 'heart': this.fm(64,1.2,0.12,0.22,44,'sine',0.6); this.fm(58,1.2,0.14,0.16,40,'sine',0.6,0.14); break;
      case 'flash': this.fm(1600,3,0.03,0.05,900,'square',0.6); this.noise(0.04,0.05,3000,0,6000); break;
      case 'throw': this.noise(0.16,0.1,2400,0,3200); this.fm(900,2.5,0.12,0.05,300,'triangle',0.6); break;
      case 'seal1': this.noise(0.22,0.25,500,0,420); this.fm(110,1.5,0.3,0.24,48,'sine',1.0); break;
      case 'seal2': this.fm(220,2.01,0.28,0.16,82,'triangle',1.2); this.noise(0.25,0.2,700,0,800); this.fm(660,1.5,0.2,0.06,330,'square',0.5,0.08); break;
      case 'seal3': [784,988,1175,1568].forEach((f,i)=>this.fm(f,2,0.3,0.08,null,'triangle',0.6,i*0.06)); this.fm(130,1.5,0.45,0.14,60,'sine',1.0,0.02); break;
      case 'hit': this.noise(0.14,0.3,400,0,500); this.fm(130,1.6,0.16,0.24,60,'square',0.9); break;
      case 'siren': this.fm(420,1.0,0.55,0.07,660,'sine',0.3); this.fm(660,1.0,0.5,0.07,420,'sine',0.3,0.55); break;
      case 'drone': this.fm(55,1.01,2.2,0.16,52,'sawtooth',1.4); this.fm(82,2.01,2.0,0.08,78,'sine',1.2,0.05); break;
      case 'up': [392,523,659].forEach((f,i)=>this.fm(f,2,0.12,0.06,null,'square',0.5,i*0.06)); break;
    }
  },
  setSpace(mode){
    this.mode=mode; this.applyVol();
    if(!this.ready) return;
    this.sfxFilter.frequency.value = mode==='night'? 1500 : 18000;
    if(this.nightFilter) this.nightFilter.frequency.value = mode==='night'? 1100 : 18000;
  },
  playBgm(){
    this.init(); if(!this.ready) return;
    const d=document.getElementById('bgmDay'), n=document.getElementById('bgmNight');
    const v=G.sound?0:1;
    try{ if(d){ d.volume=v; d.play().catch(()=>{}); } }catch(e){}
    try{ if(n){ n.volume=v; n.play().catch(()=>{}); } }catch(e){}
    this.applyVol();
  },
  updateBgm(){
    if(!this.ready) return;
    const d=document.getElementById('bgmDay'), n=document.getElementById('bgmNight');
    const v=G.sound?0:1;
    try{ if(d) d.volume=v; }catch(e){}
    try{ if(n) n.volume=v; }catch(e){}
    this.applyVol();
  }
};
/* ---------------- DIALOGUE (사선 슬레이트 박스 + 포트레이트 + 타이핑 블립) ---------------- */
const DLG={
  active:false, lines:[], idx:0, timer:null, full:'', shown:0, done:null,
  play(lines, done){
    this.lines=lines; this.idx=0; this.done=done; this.active=true;
    this.render(); this.nextLine();
  },
  render(){
    const root=document.getElementById('modalRoot');
    root.innerHTML='<div class="dlg-bg"><div class="dlg-box" id="dlgBox"><div class="dlg-ribbon" id="dlgName"></div><div class="dlg-row"><div class="dlg-port" id="dlgPort"></div><div class="dlg-text" id="dlgText"></div></div><div class="dlg-hint" id="dlgHint">탭하면 전체 문장</div></div></div>';
    root.classList.add('show');
    root.querySelector('#dlgBox').addEventListener('pointerdown',()=>this.tap());
  },
  nextLine(){
    clearInterval(this.timer);
    const l=this.lines[this.idx]; if(!l){ this.close(); return; }
    document.getElementById('dlgName').textContent=l.name;
    document.getElementById('dlgPort').innerHTML=portHtml(l.port);
    const el=document.getElementById('dlgText'); this.full=l.text; this.shown=0; el.textContent=''; el.classList.add('typing');
    document.getElementById('dlgHint').textContent='탭하면 전체 문장';
    const speed=32;
    this.timer=setInterval(()=>{
      this.shown+=1; el.textContent=this.full.slice(0,this.shown);
      if(this.shown%2===1) SND.blip(l.voice||'seongji');
      if(this.shown>=this.full.length){ clearInterval(this.timer); el.classList.remove('typing'); document.getElementById('dlgHint').textContent='탭하면 계속'; }
    }, speed);
  },
  tap(){
    const el=document.getElementById('dlgText');
    if(this.shown < this.full.length){ clearInterval(this.timer); this.shown=this.full.length; el.textContent=this.full; el.classList.remove('typing'); document.getElementById('dlgHint').textContent='탭하면 계속'; return; }
    this.idx++; if(this.idx>=this.lines.length){ this.close(); return; }
    this.nextLine();
  },
  close(){ clearInterval(this.timer); this.active=false; closeModal(); if(this.done){const d=this.done; this.done=null; d();} }
};
function portHtml(p){
  if(!p) p='seongji';
  const M={seongji:'assets/seongji-front.png',customer:'assets/npc-streamer.png',surviving:'assets/npc-survivor.png',streamer:'assets/npc-streamer.png',ghost2:'assets/ghost-dalgyal.png',mul:'assets/ghost-mul.png',mgk:'assets/npc-mgk.png',vip:'assets/npc-vip.png'};
  if(M[p]) return '<img src="'+M[p]+'" style="object-fit:cover;object-position:50% 1%;width:100%;height:100%">';
  return PX.icon(p);
}
/* ---------------- TABS / NOTIFICATIONS ---------------- */
const UI={
  tab:'day',
  show(tab){
    UI.tab=tab;
    document.querySelectorAll('.tab').forEach(s=>s.classList.toggle('active', s.id==='tab-'+tab));
    document.querySelectorAll('.navbtn').forEach(b=>b.classList.toggle('active', b.dataset.tab===tab));
    if(UI._onTab) UI._onTab(tab);
    UI.refreshDots();
  },
  refreshDots(){
    const alt=ALTAR_RES.some(k=>altarAmount(k)>=1);
    const craft=GOODS.some(g=>recipeUnlocked(g) && canCraft(g) && stockCount(g.id)===0);
    const room=Object.keys(G.roster).some(k=>G.roster[k] && G.roster[k].dispatch && (G.roster[k].dispatch.until||0)<=Date.now());
    const gear=Object.keys(UPGRADES).some(k=>G.up[k]<UPGRADES[k].max && G.money>=UPGRADES[k].costs[G.up[k]]) || TALI_KEYS.some(k=>G.frag[k]>=TALI[k].cost);
    const gearDot=gear;
    const codex=notesCount()>G.seenNotes;
    const set=(id,on)=>{const e=document.getElementById(id); if(e) e.classList.toggle('on',!!on);};
    set('dotAltar',alt); set('dotCraft',craft||room||gearDot); set('dotCodex',codex);
    const any=alt||craft||room||gearDot||codex; set('phoneDot',any);
  }
};
function canCraft(g){ if(!recipeUnlocked(g)) return false; for(const k in g.mats){ if((G.mat[k]||0)<g.mats[k]) return false; } return true; }
function altarAmount(k){
  const m=MATS[k]; const a=G.altar[k]; const cap=m.cap+G.candle*2; const rate=m.rate/(1+0.25*(G.candle-1));
  if(!a) return 0;
  return Math.min(cap, a.s + (Date.now()-a.t)/rate);
}
function altarRateSec(k){ return MATS[k].rate/(1+0.25*(G.candle-1))/1000; }
window.LSAPP={LS,G,sv,MATS,ALTAR_RES,GOODS,GOODMAP,REGIONS,GHOSTS,GHOST_LIST,ZONES,DISPATCH,AFFINITY,ROOMS,ROUTES,ROUTEMAP,UPGRADES,CANDLE_COSTS,TALI,TALI_KEYS,NOTES,
  fmt,addMat,addMoney,addFame,shelfSlots,maxBattery,bagCap,orudaKit,recipeUnlocked,unlockText,noteUnlocked,notesCount,setCodex,stockCount,sellPrice,esc,
  hud,toast,openModal,closeModal,SND,DLG,UI,loadState,canCraft,altarAmount,altarRateSec,seenCount,clearCount,
  Window_hooks:{onTab:null}};
})();
