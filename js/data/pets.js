/* ============================================================
 * 냥이 무쌍 · 9-8차: 펫 알 10종 · 연계 펫 10종 · 4단계 등급
 *  - 알: 껍질/문양/포인트 색감 + 등급(일반·희귀·영웅·전설)
 *  - 연계 펫: 알과 1:1로 색감·모티프가 이어지는 3D 카툰 펫
 *  - 기존 3종 펫(dragon/chick/slime)은 그대로 유지 (겹치지 않게 별도 표기)
 * ============================================================ */
window.NH_DATA = window.NH_DATA || {};

NH_DATA.PET_GRADES = {
  NORMAL:    { id:'NORMAL',    name:'일반', color:'#A7C957', color2:'#F7EFE2', glow:'#C7F284', ring:0, shake:0.5, fx:0.6, weight:56 },
  RARE:      { id:'RARE',      name:'희귀', color:'#48CAE4', color2:'#3A86FF', glow:'#8FE6FF', ring:1, shake:1.0, fx:1.0, weight:28 },
  EPIC:      { id:'EPIC',      name:'영웅', color:'#9B5DE5', color2:'#F15BB5', glow:'#D6A8FF', ring:2, shake:1.6, fx:1.5, weight:12 },
  LEGENDARY: { id:'LEGENDARY', name:'전설', color:'#FFB703', color2:'#FF5400', glow:'#FFE066', ring:3, shake:2.3, fx:2.2, weight:4 }
};

/* ---------- 알 10종 ---------- */
NH_DATA.PET_EGGS = [
  { id:'egg_meadow',      name:'초원 새싹 알',     pet:'pet_sprout',  grade:'NORMAL',
    shell:'#D8F3DC', pattern:'#52B788', accent:'#FFE66D', zones:[1],
    desc:'새싹이 새겨진 연둣빛 껍질. 초원의 포자 사이에서 굴러다닌다.' },
  { id:'egg_strawberry',  name:'딸기 크림 알',     pet:'pet_strawberry', grade:'NORMAL',
    shell:'#FFE5EC', pattern:'#FF4D6D', accent:'#FFB3C1', zones:[1, 2],
    desc:'딸기 우유빛 껍질에 씨앗 점이 박힌 알. 달콤한 냄새가 난다.' },
  { id:'egg_honey',       name:'꿀벌 호박 알',     pet:'pet_honeypump', grade:'RARE',
    shell:'#FFD166', pattern:'#4A2C18', accent:'#FFF3B0', zones:[1, 3],
    desc:'호박색 껍질에 벌집 줄무늬. 따뜻하게 데워진 알.' },
  { id:'egg_dew',         name:'이슬 물방울 알',   pet:'pet_dewdrop', grade:'NORMAL',
    shell:'#CAF0F8', pattern:'#00B4D8', accent:'#90E0EF', zones:[2, 5],
    desc:'맺힌 이슬을 닮은 투명한 껍질. 손에 쥐면 촉촉하다.' },
  { id:'egg_lantern',     name:'안개 랜턴 알',     pet:'pet_lantern', grade:'EPIC',
    shell:'#D8BBFF', pattern:'#7209B7', accent:'#FFD166', zones:[2],
    desc:'안개 속에서 은은히 빛나는 랜턴 알. 유령 숲의 길잡이.' },
  { id:'egg_moon',        name:'달빛 구름 알',     pet:'pet_mooncloud', grade:'RARE',
    shell:'#F1FAEE', pattern:'#5E60CE', accent:'#FFE66D', zones:[5, 6],
    desc:'구름처럼 몽글한 껍질에 초승달이 새겨진 알.' },
  { id:'egg_volcano',     name:'화산 잿빛 알',     pet:'pet_ashpaw', grade:'EPIC',
    shell:'#6C757D', pattern:'#FF5400', accent:'#FFBD00', zones:[4],
    desc:'잿빛 껍질 틈으로 용암이 비치는 알. 아직 뜨겁다.' },
  { id:'egg_crystal',     name:'수정 동굴 알',     pet:'pet_crystal', grade:'RARE',
    shell:'#C8B6FF', pattern:'#9B5DE5', accent:'#F15BB5', zones:[3],
    desc:'각면이 반짝이는 수정 껍질. 부딪히면 종소리가 난다.' },
  { id:'egg_gold',        name:'황금 모래 알',     pet:'pet_goldsand', grade:'LEGENDARY',
    shell:'#E6CCB2', pattern:'#B07D4F', accent:'#FFB703', zones:[4, 6],
    desc:'고대 문양이 새겨진 모래빛 황금 알. 손때가 묻은 듯하다.' },
  { id:'egg_abyss',       name:'별조각 심연 알',   pet:'pet_abyssstar', grade:'LEGENDARY',
    shell:'#3A2E5C', pattern:'#4CC9F0', accent:'#FF758F', zones:[6],
    desc:'심연의 별조각이 박힌 검보랏빛 알. 가만히 두면 별이 돈다.' }
];

/* ---------- 연계 펫 10종 ---------- */
NH_DATA.CAT_PETS = [
  { id:'pet_sprout',    name:'새싹냥',     egg:'egg_meadow',     grade:'NORMAL',
    c1:'#D8F3DC', c2:'#52B788', c3:'#FFE66D', shape:'sprout',
    desc:'머리에 새싹이 돋은 초원 고양이', effect:'이동속도 +6% · 체력 +3%',
    assist:'bolt', dmgMul:0.5, interval:2.9, bonus:{ moveMul:1.06, hpMul:1.03 } },
  { id:'pet_strawberry',name:'딸기냥',     egg:'egg_strawberry', grade:'NORMAL',
    c1:'#FFE5EC', c2:'#FF4D6D', c3:'#FFB3C1', shape:'berry',
    desc:'딸기 모자와 리본을 단 고양이', effect:'골드 획득 +8%',
    assist:'gold', interval:8.0, bonus:{ goldMul:1.08 } },
  { id:'pet_honeypump', name:'호박냥',     egg:'egg_honey',      grade:'RARE',
    c1:'#FFD166', c2:'#4A2C18', c3:'#FFF3B0', shape:'honey',
    desc:'호박 등껍질에 벌 줄무늬 꼬리', effect:'공격속도 +5%',
    assist:'bolt', dmgMul:0.7, interval:2.6, bonus:{ aspd:0.05 } },
  { id:'pet_dewdrop',   name:'이슬냥',     egg:'egg_dew',        grade:'NORMAL',
    c1:'#CAF0F8', c2:'#00B4D8', c3:'#90E0EF', shape:'dew',
    desc:'물방울 지느러미를 단 촉촉한 고양이', effect:'체력 +5% · 이동속도 +3%',
    assist:'bolt', dmgMul:0.55, interval:3.1, bonus:{ hpMul:1.05, moveMul:1.03 } },
  { id:'pet_lantern',   name:'랜턴냥',     egg:'egg_lantern',    grade:'EPIC',
    c1:'#D8BBFF', c2:'#7209B7', c3:'#FFD166', shape:'lantern',
    desc:'안개 꼬리 끝에 랜턴이 매달린 고양이', effect:'치명타 +4%',
    assist:'bolt', dmgMul:0.85, interval:2.3, bonus:{ crit:0.04 } },
  { id:'pet_mooncloud', name:'구름냥',     egg:'egg_moon',       grade:'RARE',
    c1:'#F1FAEE', c2:'#5E60CE', c3:'#FFE66D', shape:'mooncloud',
    desc:'초승달 뿔과 뭉게구름 꼬리', effect:'이동속도 +7%',
    assist:'bolt', dmgMul:0.65, interval:2.8, bonus:{ moveMul:1.07 } },
  { id:'pet_ashpaw',    name:'잿빛냥',     egg:'egg_volcano',    grade:'EPIC',
    c1:'#6C757D', c2:'#FF5400', c3:'#FFBD00', shape:'ash',
    desc:'등에 불씨가 타오르는 잿빛 고양이', effect:'공격력 +7%',
    assist:'flame', dmgMul:0.9, interval:2.5, bonus:{ atkMul:1.07 } },
  { id:'pet_crystal',   name:'수정냥',     egg:'egg_crystal',    grade:'RARE',
    c1:'#C8B6FF', c2:'#9B5DE5', c3:'#F15BB5', shape:'crystal',
    desc:'크리스탈 각면이 돋은 고양이', effect:'자석 +1.5m · 가방 +6칸',
    assist:'bolt', dmgMul:0.7, interval:2.7, bonus:{ magnet:1.5, bag:6 } },
  { id:'pet_goldsand',  name:'황금모래냥', egg:'egg_gold',        grade:'LEGENDARY',
    c1:'#E6CCB2', c2:'#B07D4F', c3:'#FFB703', shape:'goldsand',
    desc:'고대 문양 장식을 두른 황금 고양이', effect:'골드 획득 +12% · 공격력 +4%',
    assist:'gold', interval:6.0, bonus:{ goldMul:1.12, atkMul:1.04 } },
  { id:'pet_abyssstar', name:'심연별냥',   egg:'egg_abyss',      grade:'LEGENDARY',
    c1:'#3A2E5C', c2:'#4CC9F0', c3:'#FF758F', shape:'abyss',
    desc:'별조각 오브가 도는 심연 고양이', effect:'전체 피해 +10% · 흡혈 +1%',
    assist:'bolt', dmgMul:1.0, interval:2.2, bonus:{ atkMul:1.10, lifesteal:0.01 } }
];

NH_DATA.PET_EGG_BY_ID = {};
for (const e of NH_DATA.PET_EGGS) NH_DATA.PET_EGG_BY_ID[e.id] = e;
NH_DATA.CAT_PET_BY_ID = {};
for (const p of NH_DATA.CAT_PETS) NH_DATA.CAT_PET_BY_ID[p.id] = p;
NH_DATA.petGrade = function(id){ return NH_DATA.PET_GRADES[id] || NH_DATA.PET_GRADES.NORMAL; };
