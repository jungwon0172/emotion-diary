/* 하루의 색 — 감정 대시보드
   기록 데이터(localStorage)를 읽어 캘린더 히트맵 / 트리거 통계 / 주간 요약을 그립니다. */

function dashLoadEntries() {
  try {
    const raw = localStorage.getItem("diary23_entries");
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function dominantEmotionByDate(entries) {
  const byDate = {};
  entries.forEach((e) => {
    if (!byDate[e.date]) byDate[e.date] = {};
    byDate[e.date][e.emotion] = (byDate[e.date][e.emotion] || 0) + 1;
  });
  const result = {};
  Object.keys(byDate).forEach((date) => {
    const counts = byDate[date];
    let top = null, topN = -1;
    Object.keys(counts).forEach((emo) => {
      if (counts[emo] > topN) { top = emo; topN = counts[emo]; }
    });
    result[date] = top;
  });
  return result;
}

function renderHeatmap() {
  const grid = document.getElementById("heatmap-grid");
  if (!grid) return;
  const entries = dashLoadEntries();
  const byDate = dominantEmotionByDate(entries);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  document.getElementById("heatmap-title").textContent = `${year}년 ${month + 1}월`;

  let html = "";
  for (let i = 0; i < startOffset; i++) {
    html += `<div class="heatmap-cell" style="visibility:hidden"></div>`;
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const emo = byDate[key];
    html += `<div class="heatmap-cell" ${emo ? `data-e="${emo}"` : ""}><span class="heatmap-daynum">${day}</span></div>`;
  }
  grid.innerHTML = html;
}

function renderTriggerStats() {
  const list = document.getElementById("trigger-stats");
  if (!list) return;
  const entries = dashLoadEntries();
  const counts = {};
  entries.forEach((e) => (e.triggers || []).forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (sorted.length === 0) {
    list.innerHTML = '<div class="entry-empty">아직 트리거 데이터가 부족해요. 기록에 상황 태그를 추가하면 여기에 통계가 쌓여요.</div>';
    return;
  }
  list.innerHTML = `<ul class="trigger-list">${sorted
    .map(([t, c]) => `<li><span>${t}</span><span class="trigger-count">${c}회</span></li>`)
    .join("")}</ul>`;
}

function renderStatCards() {
  const holder = document.getElementById("stat-cards");
  if (!holder) return;
  const entries = dashLoadEntries();
  const total = entries.length;
  const last7 = entries.filter((e) => {
    const d = new Date(e.date + "T00:00:00");
    return (Date.now() - d.getTime()) / 86400000 <= 7;
  });
  const avgIntensity = entries.length
    ? (entries.reduce((s, e) => s + (e.intensity || 0), 0) / entries.length).toFixed(1)
    : "-";
  const uniqDays = new Set(entries.map((e) => e.date)).size;

  holder.innerHTML = `
    <div class="stat-card"><div class="stat-num">${total}</div><div class="stat-label">전체 기록 수</div></div>
    <div class="stat-card"><div class="stat-num">${last7.length}</div><div class="stat-label">최근 7일 기록</div></div>
    <div class="stat-card"><div class="stat-num">${avgIntensity}</div><div class="stat-label">평균 감정 강도</div></div>
    <div class="stat-card"><div class="stat-num">${uniqDays}</div><div class="stat-label">기록한 날 수</div></div>
  `;
}

function renderWeeklySummary() {
  const holder = document.getElementById("weekly-summary");
  if (!holder) return;
  const entries = dashLoadEntries().filter((e) => {
    const d = new Date(e.date + "T00:00:00");
    return (Date.now() - d.getTime()) / 86400000 <= 7;
  });
  if (entries.length === 0) {
    holder.innerHTML = '<div class="entry-empty">최근 7일 기록이 없어요. 기록이 쌓이면 이번 주 요약이 이곳에 나타나요.</div>';
    return;
  }
  const emoLabel = { joy: "기쁨", anger: "분노", sadness: "슬픔", anxiety: "불안", disgust: "혐오", surprise: "놀람" };
  const counts = {};
  entries.forEach((e) => (counts[e.emotion] = (counts[e.emotion] || 0) + 1));
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const avg = (entries.reduce((s, e) => s + (e.intensity || 0), 0) / entries.length).toFixed(1);
  holder.innerHTML = `<div class="summary-line">이번 주 가장 자주 느낀 감정은 <strong>${emoLabel[top[0]] || top[0]}</strong>이었어요 (${top[1]}회). 평균 감정 강도는 10점 만점에 <strong>${avg}점</strong>이었습니다.</div>`;
}

document.addEventListener("DOMContentLoaded", () => {
  renderHeatmap();
  renderTriggerStats();
  renderStatCards();
  renderWeeklySummary();
});
