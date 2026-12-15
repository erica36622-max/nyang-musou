/* ============================================================
 * 냥이 무쌍 · 11차 배치 G (?v=38) · 일러스트 양피지 월드 지도
 *  - 양피지 프레임 + 우상단 나침반(N) + 파스텔 지형 일러스트
 *  - 1~6구역 · 냥이 마을 · 무인도 · 별빛 수련탑
 *  - 미개방 구역은 몽글 구름(? 미지) · 구역 간 점선 이동 경로
 *  - 현재 위치에 모찌 냥이 얼굴 마커 + 방향 화살표
 *  - 하단 2열 파스텔 몽글 이동 버튼 (열린 곳 = 구역 색, 잠긴 곳 = 미지의 구역 · 잠금)
 * ============================================================ */
(function(){
  if (!window.NH || !NH.UI) return;
  const UI = NH.UI;
  const M = {};

  const ZPAL = {
    1: { a: '#bfe8a8', b: '#8fd67f', ink: '#5f9e4b', name: '포자 초원' },
    2: { a: '#a8d9c2', b: '#6fb79b', ink: '#3f7f68', name: '유령 숲' },
    3: { a: '#cfd6e2', b: '#a9b6c8', ink: '#6d7c8f', name: '수정 협곡' },
    4: { a: '#f7c3a4', b: '#ea9a78', ink: '#b1633f', name: '용암 지대' },
    5: { a: '#e8f3fb', b: '#c4e0f2', ink: '#7c9bb5', name: '설원' },
    6: { a: '#d9ccef', b: '#b9a4e0', ink: '#6f5a9c', name: '심연 성소' }
  };

  /* 월드 좌표 → 캔버스 */
  function projector(S){
    const minX = -66, maxX = 140, minZ = -112, maxZ = 130;
    const sx = S / (maxX - minX), sz = S / (maxZ - minZ);
    const k = Math.min(sx, sz);
    const ox = (S - (maxX - minX) * k) / 2, oz = (S - (maxZ - minZ) * k) / 2;
    return {
      k,
      p(x, z){ return [ox + (x - minX) * k, oz + (z - minZ) * k]; }
    };
  }

  function noisePaper(ctx, S){
    ctx.save();
    for (let i = 0; i < 1400; i++){
      const x = Math.random() * S, y = Math.random() * S;
      ctx.fillStyle = 'rgba(150,116,86,' + (0.015 + Math.random() * 0.05) + ')';
      ctx.fillRect(x, y, 1 + Math.random() * 5, 1 + Math.random() * 2);
    }
    for (let i = 0; i < 26; i++){
      const x = Math.random() * S, y = Math.random() * S, r = 8 + Math.random() * 34;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, 'rgba(196,164,124,0.10)');
      g.addColorStop(1, 'rgba(196,164,124,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }

  function blob(ctx, cx, cy, r, fill, stroke){
    ctx.beginPath();
    const n = 16;
    for (let i = 0; i <= n; i++){
      const a = i / n * Math.PI * 2;
      const rr = r * (0.86 + Math.sin(a * 3 + cx * 0.01) * 0.07 + Math.cos(a * 5 + cy * 0.01) * 0.05);
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.86;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    if (stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
  }

  function cloud(ctx, x, y, r){
    ctx.save();
    ctx.globalAlpha = 0.94;
    const g = ctx.createRadialGradient(x, y - r * 0.2, r * 0.2, x, y, r * 1.5);
    g.addColorStop(0, '#ffffff'); g.addColorStop(1, 'rgba(255,255,255,0.55)');
    ctx.fillStyle = g;
    for (const [dx, dy, rr] of [[-r * 0.55, r * 0.1, r * 0.62], [0, -r * 0.18, r * 0.8], [r * 0.58, r * 0.06, r * 0.6], [r * 0.1, r * 0.36, r * 0.62]]){
      ctx.beginPath(); ctx.arc(x + dx, y + dy, rr, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  }

  function catMarker(ctx, x, y, face){
    ctx.save();
    /* 그림자 링 */
    ctx.beginPath(); ctx.arc(x, y, 15, 0, 6.3);
    ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
    ctx.strokeStyle = '#8C6D5A'; ctx.lineWidth = 2.2; ctx.stroke();
    /* 얼굴 */
    ctx.beginPath(); ctx.arc(x, y + 1, 10.5, 0, 6.3);
    ctx.fillStyle = '#fff6ec'; ctx.fill();
    ctx.strokeStyle = '#c9a487'; ctx.lineWidth = 1.4; ctx.stroke();
    /* 귀 */
    for (const s of [-1, 1]){
      ctx.beginPath();
      ctx.moveTo(x + s * 10, y - 6);
      ctx.lineTo(x + s * 5, y - 14);
      ctx.lineTo(x + s * 2, y - 5);
      ctx.closePath();
      ctx.fillStyle = '#fff6ec'; ctx.fill();
      ctx.strokeStyle = '#c9a487'; ctx.stroke();
    }
    /* 눈 */
    ctx.fillStyle = '#5a3418';
    for (const s of [-1, 1]){
      ctx.beginPath(); ctx.arc(x + s * 4, y, 1.9, 0, 6.3); ctx.fill();
    }
    /* 볼 */
    ctx.fillStyle = 'rgba(255,159,180,0.75)';
    for (const s of [-1, 1]){
      ctx.beginPath(); ctx.ellipse(x + s * 6.4, y + 4.2, 2.6, 1.8, 0, 0, 6.3); ctx.fill();
    }
    /* 방향 화살표 */
    if (face != null){
      const d = 20;
      const ax = x + Math.sin(face) * d, ay = y + Math.cos(face) * d;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + Math.cos(face) * 6 - Math.sin(face) * 0, ay - Math.sin(face) * 6);
      ctx.lineTo(ax - Math.cos(face) * 6, ay + Math.sin(face) * 6);
      ctx.closePath();
      ctx.fillStyle = '#e8a294'; ctx.fill();
    }
    ctx.restore();
  }

  function compass(ctx, x, y, r){
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3);
    ctx.fillStyle = 'rgba(255,250,238,0.92)'; ctx.fill();
    ctx.strokeStyle = '#8C6D5A'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, 6.3);
    ctx.strokeStyle = 'rgba(181,149,128,0.7)'; ctx.lineWidth = 1; ctx.stroke();
    /* 4방위 별 */
    for (let i = 0; i < 4; i++){
      const a = i * Math.PI / 2 - Math.PI / 2;
      const len = i === 0 ? r * 0.72 : r * 0.52;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
      ctx.lineTo(Math.cos(a + Math.PI / 2) * 4.5, Math.sin(a + Math.PI / 2) * 4.5);
      ctx.lineTo(Math.cos(a - Math.PI / 2) * 4.5, Math.sin(a - Math.PI / 2) * 4.5);
      ctx.closePath();
      ctx.fillStyle = i === 0 ? '#e8a294' : '#c9b39c';
      ctx.fill();
    }
    ctx.fillStyle = '#6b4f3d';
    ctx.font = 'bold 11px Jua, Pretendard, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -r * 0.86);
    ctx.restore();
  }

  function ribbonLabel(ctx, x, y, text, color){
    ctx.save();
    ctx.font = 'bold 11px Jua, Pretendard, sans-serif';
    const w = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(255,250,238,0.94)';
    ctx.strokeStyle = color || '#8C6D5A';
    ctx.lineWidth = 1.6;
    const h = 17, r = 7;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + r, y - h / 2);
    ctx.lineTo(x + w / 2 - r, y - h / 2);
    ctx.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h / 2 + r);
    ctx.lineTo(x + w / 2, y + h / 2 - r);
    ctx.quadraticCurveTo(x + w / 2, y + h / 2, x + w / 2 - r, y + h / 2);
    ctx.lineTo(x - w / 2 + r, y + h / 2);
    ctx.quadraticCurveTo(x - w / 2, y + h / 2, x - w / 2, y + h / 2 - r);
    ctx.lineTo(x - w / 2, y - h / 2 + r);
    ctx.quadraticCurveTo(x - w / 2, y - h / 2, x - w / 2 + r, y - h / 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b4335';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  /* 구역 모티프 (파스텔 미니 일러스트) */
  function motif(ctx, zi, x, y, k){
    ctx.save();
    if (zi.id === 1){
      /* 초원 — 풀포기 + 작은 버섯 */
      ctx.strokeStyle = '#6aa85a'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 9; i++){
        const px = x - 34 + i * 8 + (i % 3) * 3, py = y + 8 - (i % 4) * 2;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 2, py - 6, px + 4, py - 9); ctx.stroke();
      }
      ctx.fillStyle = '#e8596b';
      ctx.beginPath(); ctx.ellipse(x + 12, y - 6, 6, 4.6, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff6ec'; ctx.fillRect(x + 10.4, y - 5, 3, 5);
    } else if (zi.id === 2){
      /* 유령 숲 — 나무 3 + 랜턴 */
      for (let i = 0; i < 3; i++){
        const px = x - 26 + i * 24;
        ctx.fillStyle = '#4f8f76';
        ctx.beginPath(); ctx.moveTo(px, y + 10); ctx.lineTo(px - 9, y + 2); ctx.lineTo(px - 4, y + 2);
        ctx.lineTo(px - 10, y - 4); ctx.lineTo(px - 4, y - 4); ctx.lineTo(px, y - 12);
        ctx.lineTo(px + 4, y - 4); ctx.lineTo(px + 10, y - 4); ctx.lineTo(px + 4, y + 2);
        ctx.lineTo(px + 9, y + 2); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x + 26, y - 10, 3.4, 0, 6.3); ctx.fill();
    } else if (zi.id === 3){
      /* 수정 협곡 — 삼각 수정 */
      const cols = ['#a9c8e8', '#c9b6ff', '#9fe3d6'];
      for (let i = 0; i < 3; i++){
        const px = x - 20 + i * 20, h = 14 + (i % 2) * 7;
        ctx.beginPath();
        ctx.moveTo(px, y + 8); ctx.lineTo(px + 7, y + 8 - h); ctx.lineTo(px + 14, y + 8);
        ctx.closePath();
        ctx.fillStyle = cols[i]; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.stroke();
      }
    } else if (zi.id === 4){
      /* 용암 — 화산 + 균열 */
      ctx.fillStyle = '#8b5a4a';
      ctx.beginPath(); ctx.moveTo(x - 24, y + 10); ctx.lineTo(x - 4, y - 16); ctx.lineTo(x + 16, y + 10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.moveTo(x - 9, y - 8); ctx.lineTo(x - 4, y - 16); ctx.lineTo(x + 2, y - 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ff6b35'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 26, y + 12); ctx.lineTo(x - 10, y + 8); ctx.lineTo(x + 6, y + 13); ctx.stroke();
    } else if (zi.id === 5){
      /* 설원 — 눈 결정 + 전나무 */
      ctx.fillStyle = '#8fb7a8';
      for (let i = 0; i < 3; i++){
        const px = x - 22 + i * 22;
        ctx.beginPath(); ctx.moveTo(px, y + 10); ctx.lineTo(px - 8, y + 4); ctx.lineTo(px - 4, y + 4);
        ctx.lineTo(px - 9, y - 2); ctx.lineTo(px - 3, y - 2); ctx.lineTo(px, y - 12);
        ctx.lineTo(px + 3, y - 2); ctx.lineTo(px + 9, y - 2); ctx.lineTo(px + 4, y + 4);
        ctx.lineTo(px + 8, y + 4); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + 24, y - 12); ctx.lineTo(x + 24, y - 2);
      ctx.moveTo(x + 19, y - 9.5); ctx.lineTo(x + 29, y - 4.5);
      ctx.moveTo(x + 29, y - 9.5); ctx.lineTo(x + 19, y - 4.5); ctx.stroke();
    } else {
      /* 심연 성소 — 별 + 금빛 문 */
      ctx.fillStyle = '#6f5a9c';
      ctx.beginPath(); ctx.moveTo(x - 16, y + 12); ctx.lineTo(x - 16, y - 2);
      ctx.quadraticCurveTo(x, y - 20, x + 16, y - 2); ctx.lineTo(x + 16, y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < 4; i++){
        const px = x - 18 + i * 12, py = y - 18 - (i % 2) * 6;
        ctx.beginPath();
        for (let s = 0; s < 5; s++){
          const a = -Math.PI / 2 + s * Math.PI * 2 / 5;
          const a2 = a + Math.PI / 5;
          ctx.lineTo(px + Math.cos(a) * 3.4, py + Math.sin(a) * 3.4);
          ctx.lineTo(px + Math.cos(a2) * 1.6, py + Math.sin(a2) * 1.6);
        }
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  M.draw = function(ctx, S){
    const pr = projector(S);
    const st = NH.Progress.state;
    const zoneMax = st.zoneMax || 1;
    ctx.clearRect(0, 0, S, S);
    /* 양피지 바탕 */
    const bg = ctx.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#fdf4e3');
    bg.addColorStop(0.55, '#f8ecd6');
    bg.addColorStop(1, '#f2e2c8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);
    noisePaper(ctx, S);
    /* 바다 (서쪽 · 남서) */
    ctx.save();
    ctx.beginPath();
    const [seaX] = pr.p(-44, 0);
    ctx.moveTo(seaX, 0);
    ctx.bezierCurveTo(seaX - S * 0.04, S * 0.24, seaX + S * 0.02, S * 0.44, seaX - S * 0.02, S * 0.62);
    ctx.lineTo(seaX - S * 0.03, S);
    ctx.lineTo(0, S); ctx.lineTo(0, 0);
    ctx.closePath();
    const sg = ctx.createLinearGradient(0, 0, seaX, S);
    sg.addColorStop(0, '#cdeaf2');
    sg.addColorStop(1, '#b6dcea');
    ctx.fillStyle = sg; ctx.fill();
    ctx.restore();
    /* 파도 결 */
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 16; i++){
      const y = 12 + i * (S / 16);
      const w = 14 + (i % 3) * 6;
      const x = seaX - 14 - (i % 4) * 7;
      ctx.beginPath(); ctx.arc(x, y, w * 0.4, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    ctx.restore();

    /* 마을 주변 들판 */
    const [vx, vy] = pr.p(0, 0);
    blob(ctx, vx, vy, S * 0.13, 'rgba(226,240,206,0.9)', 'rgba(150,178,130,0.6)');
    /* 구역 블롭 */
    for (const zi of NH_DATA.ZONES){
      const z = ZPAL[zi.id];
      const [cx, cy] = pr.p(zi.cx, zi.cz);
      const r = zi.r * pr.k * 1.06;
      const locked = zi.id > zoneMax;
      blob(ctx, cx, cy, r, locked ? 'rgba(232,235,238,0.85)' : z.a, locked ? 'rgba(180,186,196,0.6)' : z.ink);
      if (!locked){
        blob(ctx, cx, cy - r * 0.06, r * 0.66, z.b, 'rgba(255,255,255,0.35)');
        motif(ctx, zi, cx, cy + r * 0.08, pr.k);
      } else {
        cloud(ctx, cx - r * 0.3, cy - r * 0.1, r * 0.42);
        cloud(ctx, cx + r * 0.26, cy + r * 0.16, r * 0.36);
        cloud(ctx, cx + r * 0.05, cy - r * 0.35, r * 0.3);
        ctx.save();
        ctx.fillStyle = 'rgba(122,108,96,0.75)';
        ctx.font = 'bold 16px Jua, Pretendard, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', cx, cy + 2);
        ctx.restore();
        ribbonLabel(ctx, cx, cy + r * 0.62, '미지의 구역', '#c3b3a1');
      }
    }
    /* 무인도 */
    const isl = { x: -57.5, z: -9.5 };
    const [ix, iy] = pr.p(isl.x, isl.z);
    blob(ctx, ix, iy, S * 0.045, '#f6e3b0', '#c9a76a');
    ctx.save();
    ctx.fillStyle = '#5fa878';
    ctx.beginPath(); ctx.arc(ix + 2, iy - 5, 6, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#8a6a4a'; ctx.fillRect(ix - 0.8, iy - 4, 2, 9);
    ctx.restore();
    ribbonLabel(ctx, ix, iy + S * 0.055, '무인도', '#c9a76a');
    /* 별빛 수련탑 (5구역 북쪽) */
    const [tx, ty] = pr.p(20, 96);
    if (zoneMax >= 5){
      ctx.save();
      ctx.fillStyle = '#d9ccef'; ctx.strokeStyle = '#6f5a9c'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx - 9, ty + 12); ctx.lineTo(tx - 6, ty - 8); ctx.lineTo(tx, ty - 18);
      ctx.lineTo(tx + 6, ty - 8); ctx.lineTo(tx + 9, ty + 12); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(tx, ty - 21, 3, 0, 6.3); ctx.fill();
      ctx.restore();
      ribbonLabel(ctx, tx, ty + 22, '별빛 수련탑', '#6f5a9c');
    }
    /* 이동 경로 점선 (마을 → 관문 → 구역) */
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 2;
    for (const zi of NH_DATA.ZONES){
      const z = ZPAL[zi.id];
      const [gx, gy2] = pr.p(zi.gate.x, zi.gate.z);
      const [cx2, cy2] = pr.p(zi.cx, zi.cz);
      ctx.strokeStyle = zi.id > zoneMax ? 'rgba(168,158,146,0.5)' : z.ink;
      ctx.beginPath();
      ctx.moveTo(vx, vy);
      ctx.quadraticCurveTo((vx + gx) / 2 + 10, (vy + gy2) / 2 - 12, gx, gy2);
      ctx.lineTo(cx2, cy2);
      ctx.stroke();
    }
    /* 무인도 보트 길 */
    ctx.strokeStyle = 'rgba(140,180,200,0.7)';
    ctx.beginPath(); ctx.moveTo(vx - 30, vy + 8); ctx.quadraticCurveTo(ix + 26, iy + 10, ix + 8, iy + 2); ctx.stroke();
    ctx.restore();

    /* 냥이 마을 일러스트 */
    ctx.save();
    ctx.fillStyle = '#f5e2b8';
    ctx.beginPath(); ctx.ellipse(vx, vy, S * 0.052, S * 0.042, 0, 0, 6.3);
    ctx.fill(); ctx.strokeStyle = '#c9a76a'; ctx.lineWidth = 1.5; ctx.stroke();
    for (let i = 0; i < 5; i++){
      const a = i / 5 * Math.PI * 2 + 0.5;
      const hx = vx + Math.cos(a) * S * 0.032, hy = vy + Math.sin(a) * S * 0.026;
      ctx.fillStyle = ['#f0b3a0', '#a6dfd0', '#c4ace6', '#e5c687', '#f7c8d8'][i];
      ctx.beginPath();
      ctx.moveTo(hx - 5.5, hy + 4); ctx.lineTo(hx, hy - 4); ctx.lineTo(hx + 5.5, hy + 4);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(140,109,90,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    }
    ctx.fillStyle = '#8fbf7a';
    ctx.beginPath(); ctx.arc(vx, vy + S * 0.012, 4.6, 0, 6.3); ctx.fill();
    ctx.restore();
    ribbonLabel(ctx, vx, vy - S * 0.075, '냥이 마을', '#8fbf7a');

    /* 구역 리본 라벨 */
    for (const zi of NH_DATA.ZONES){
      const z = ZPAL[zi.id];
      const [cx, cy] = pr.p(zi.cx, zi.cz);
      const r = zi.r * pr.k;
      if (zi.id <= zoneMax) ribbonLabel(ctx, cx, cy - r * 0.62, zi.short + ' · ' + z.name, z.ink);
      else ribbonLabel(ctx, cx, cy - r * 0.62, zi.short + ' · ???', '#c3b3a1');
    }

    /* 플레이어 마커 */
    const hero = NH.Hero && NH.Hero.pos ? NH.Hero.pos : { x: 0, z: 0 };
    const [hx2, hy2] = pr.p(hero.x, hero.z);
    catMarker(ctx, hx2, hy2 - 6, (NH.Hero && NH.Hero.facing) || 0);

    /* 나침반 */
    compass(ctx, S - 38, 40, 24);

    /* 프레임 장식 */
    ctx.save();
    ctx.strokeStyle = '#8C6D5A'; ctx.lineWidth = 3;
    ctx.strokeRect(5.5, 5.5, S - 11, S - 11);
    ctx.strokeStyle = 'rgba(181,149,128,0.75)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(11, 11, S - 22, S - 22);
    /* 모서리 장식 */
    ctx.strokeStyle = 'rgba(140,109,90,0.85)'; ctx.lineWidth = 2.4;
    for (const [cx3, cy3, sx3, sy3] of [[14, 14, 1, 1], [S - 14, 14, -1, 1], [14, S - 14, 1, -1], [S - 14, S - 14, -1, -1]]){
      ctx.beginPath();
      ctx.moveTo(cx3 + sx3 * 16, cy3);
      ctx.quadraticCurveTo(cx3, cy3, cx3, cy3 + sy3 * 16);
      ctx.stroke();
    }
    ctx.restore();
  };

  /* ============================================================
   * 지도 모달 (열기/닫기 + 이동 버튼)
   * ============================================================ */
  function travel(zoneId){
    UI.closeWorldMap();
    setTimeout(() => {
      try {
        if (zoneId === 'village'){ NH.Portal.start('village'); return; }
        const st = NH.Progress.state;
        if ((st.zoneMax || 1) < zoneId){
          NH.UI.toast('아직 열리지 않은 구역이에요 · 앞 구역 보스를 처치하면 열려요', 'warn');
          return;
        }
        NH.Portal.start('zone' + zoneId);
      } catch (e){ console.warn('v38 map travel', e); }
    }, 60);
  }

  UI.openWorldMap = function(){
    if (this.worldMapOpen) return;
    this.worldMapOpen = true;
    NH.Input.locked = true;
    try {
      document.body.classList.add('map-open');
      const mmw = document.getElementById('minimapWrap');
      if (mmw) mmw.style.visibility = 'hidden';
    } catch (e){}
    const st = NH.Progress.state;
    const zoneMax = st.zoneMax || 1;
    const wrap = document.createElement('div');
    wrap.id = 'worldMap';
    wrap.className = 'v38-map';
    const btns = NH_DATA.ZONES.map(zi => {
      const z = ZPAL[zi.id];
      const open = zi.id <= zoneMax;
      return '<button class="v38m-btn' + (open ? '' : ' locked') + '" data-zone="' + zi.id + '"' +
        (open ? ' style="--zc:' + z.a + ';--zc2:' + z.b + ';--zi:' + z.ink + '"' : '') + '>' +
        '<b>' + (open ? zi.short + ' · ' + z.name : zi.short + ' · 미지의 구역') + '</b>' +
        '<small>' + (open ? zi.lvLabel + ' · 이동' : '잠금') + '</small></button>';
    }).join('');
    wrap.innerHTML =
      '<div class="v38m-frame">' +
        '<div class="v38m-ribbon">월드 지도</div>' +
        '<button id="worldMapClose" class="v38m-x" aria-label="닫기">✕</button>' +
        '<div class="v38m-canvas-wrap"><canvas id="worldMapCanvas"></canvas></div>' +
        '<div class="v38m-legend">' +
          '<span class="v38m-chip"><i style="background:#f5e2b8;border-color:#c9a76a"></i>냥이 마을</span>' +
          '<span class="v38m-chip"><i style="background:#f6e3b0;border-color:#c9a76a"></i>무인도</span>' +
          '<span class="v38m-chip"><i style="background:#bfe8a8;border-color:#6aa85a"></i>열린 구역</span>' +
          '<span class="v38m-chip"><i style="background:#e8ebee;border-color:#b4bac4"></i>미지의 구역</span>' +
        '</div>' +
        '<div class="v38m-grid">' +
          '<button class="v38m-btn home" data-zone="village"><b>🐾 냥이 마을</b><small>중앙 광장 · 귀환</small></button>' +
          btns +
        '</div>' +
        '<div class="v38m-foot">구름에 가린 구역은 앞 구역 보스를 처치하면 열려요</div>' +
      '</div>';
    document.getElementById('app').appendChild(wrap);
    const cv = wrap.querySelector('#worldMapCanvas');
    const S = Math.min(window.innerWidth - 56, Math.min(window.innerHeight * 0.52, 420));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(S * dpr); cv.height = Math.round(S * dpr);
    cv.style.width = S + 'px'; cv.style.height = S + 'px';
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    M.draw(ctx, S);
    this.wmCtx = ctx; this.wmSize = S;
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-zone]');
      if (b){
        const z = b.dataset.zone;
        travel(z === 'village' ? 'village' : parseInt(z, 10));
        return;
      }
      if (e.target === wrap) this.closeWorldMap();
    });
    wrap.querySelector('#worldMapClose').addEventListener('click', () => this.closeWorldMap());
  };

  NH.V38Map = M;
})();
