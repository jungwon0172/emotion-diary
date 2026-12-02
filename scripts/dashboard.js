/* 하루의 색 — 감정 대시보드
   캘린더로 과거 달을 오갈 수 있고, 지나간 날짜는 클릭해서 기록을 보거나 수정할 수 있습니다.
   오늘 이후의 날짜는 잠겨 있어 수정할 수 없습니다. */

const D_EMO = {
  joy:      { label: "기쁨",  color: "#D2A84E" },
  anger:    { label: "분노",  color: "#C15A3A" },
  sadness:  { label: "슬픔",  color: "#5C7AA6" },
  anxiety:  { label: "불안",  color: "#9A7BA8" },
  disgust:  { label: "혐오",  color: "#7C8A55" },
  surprise: { label: "놀람",  color: "#4FA69B" },
  grateful: { label: "고마움", color: "#8DBF8A" },
  lonely: { label: "외로움", color: "#7FB0C9" },
  empty: { label: "공허함", color: "#8A93A0" },
  wronged: { label: "억울함", color: "#BA6585" },
  shame: { label: "창피함", color: "#E58C6E" },
  hurt: { label: "서운함", color: "#CC8497" },
  pity: { label: "불쌍함", color: "#BFA17E" },
};
const D_TRIGGERS = ["직장/업무", "관계", "돈", "건강", "가족", "미래에 대한 불확실함", "SNS/비교", "수면 부족"];
const D_STORAGE_KEY = "diary23_entries";

function dashLoadEntries() {
  try {
    const raw = localStorage.getItem(D_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}
function dashSaveEntries(entries) {
  try { localStorage.setItem(D_STORAGE_KEY, JSON.stringify(entries)); return true; }
  catch (e) { console.error("저장 실패:", e); return false; }
}
function dKey(y, m, d) { return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`; }
function dashToday() { const n = new Date(); return dKey(n.getFullYear(), n.getMonth(), n.getDate()); }
function dashFmtDate(key) {
  const d = new Date(key + "T00:00:00");
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
}

let viewYear, viewMonth; // 현재 캘린더가 보고 있는 연/월
let openDate = null;     // 현재 편집 패널에 열려 있는 날짜

function initCalendarState() {
  const now = new Date();
  viewYear = now.getFullYear();
  viewMonth = now.getMonth();
}

/* ---------------- 캘린더 렌더 ---------------- */
function renderHeatmap() {
  const grid = document.getElementById("heatmap-grid");
  if (!grid) return;
  const entries = dashLoadEntries();
  const today = dashToday();

  document.getElementById("cal-nav-title").textContent = `${viewYear}년 ${viewMonth + 1}월`;

  const now = new Date();
  const isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth();
  document.getElementById("cal-next").disabled = isCurrentMonth;

  const firstDay = new Date(viewYear, viewMonth, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  let html = "";
  for (let i = 0; i < startOffset; i++) html += `<div class="heatmap-cell is-empty"></div>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const key = dKey(viewYear, viewMonth, day);
    const entry = entries[key];
    const isFuture = key > today;
    const isToday = key === today;
    const classes = ["heatmap-cell"];
    if (isFuture) classes.push("is-future");
    if (isToday) classes.push("is-today");
    html += `<div class="${classes.join(" ")}" ${entry ? `data-e="${entry.emotion}"` : ""} data-date="${key}" data-future="${isFuture}">
      <span class="heatmap-daynum">${day}</span>
    </div>`;
  }
  grid.innerHTML = html;

  grid.querySelectorAll(".heatmap-cell[data-date]").forEach((cell) => {
    cell.addEventListener("click", () => {
      if (cell.dataset.future === "true") return;
      openDayPanel(cell.dataset.date);
    });
  });
}

function initCalendarNav() {
  document.getElementById("cal-prev").addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
    renderHeatmap();
  });
  document.getElementById("cal-next").addEventListener("click", () => {
    const now = new Date();
    if (viewYear === now.getFullYear() && viewMonth === now.getMonth()) return;
    viewMonth += 1;
    if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
    renderHeatmap();
  });
}

/* ---------------- 날짜 편집 패널 ---------------- */
function openDayPanel(dateKey) {
  openDate = dateKey;
  const panel = document.getElementById("day-panel");
  const body = document.getElementById("day-panel-body");
  panel.classList.add("open");
  document.getElementById("day-panel-date").textContent = dashFmtDate(dateKey);

  const entries = dashLoadEntries();
  const existing = entries[dateKey];

  const chipRow = D_TRIGGERS.map((t) => {
    const active = existing && existing.triggers && existing.triggers.includes(t) ? "active" : "";
    return `<button type="button" class="chip ${active}" data-trigger="${t}">${t}</button>`;
  }).join("");

  const D_ORDER = ["joy","grateful","surprise","lonely","sadness","empty","anxiety","wronged","anger","shame","hurt","pity","disgust"];
  const emoRow = D_ORDER.map((k) => {
    const active = existing && existing.emotion === k ? "active" : "";
    return `<button type="button" class="chip ${active}" data-e="${k}">${D_EMO[k].label}</button>`;
  }).join("");

  body.innerHTML = `
    <label class="field-label">감정</label>
    <div class="chip-row" id="day-emo-row">${emoRow}</div>

    <label class="field-label">감정 강도</label>
    <div class="slider-row">
      <input type="range" id="day-intensity" min="1" max="10" value="${existing ? existing.intensity : 5}">
      <span class="slider-value" id="day-intensity-value">${existing ? existing.intensity : 5}</span>
    </div>

    <label class="field-label">어떤 상황이었나요? (선택)</label>
    <div class="chip-row" id="day-trigger-row">${chipRow}</div>

    <label class="field-label">무슨 일이 있었나요? (선택)</label>
    <textarea id="day-f-fact" rows="2">${existing ? escapeHtmlD(existing.fact || "") : ""}</textarea>

    <label class="field-label">그때 느낀 감정 (선택)</label>
    <textarea id="day-f-feeling" rows="2">${existing ? escapeHtmlD(existing.feeling || "") : ""}</textarea>

    <label class="field-label">이 사건을 떠올리면 머리부터 발끝까지 어떤 신체 반응이 느껴지나요? (선택)</label>
    <textarea id="day-f-body" rows="2">${existing ? escapeHtmlD(existing.body || "") : ""}</textarea>

    <label class="field-label">이 사건으로 인해 어떤 행동을 하게 됐는지, 앞으로 어떻게 행동하고 싶은지 적어 보세요. (선택)</label>
    <textarea id="day-f-action" rows="3">${existing ? escapeHtmlD(existing.action || "") : ""}</textarea>

    <div class="btn-row">
      <button type="button" class="btn" id="day-save">이 날짜 기록 저장</button>
      ${existing ? '<button type="button" class="btn danger" id="day-delete">이 날짜 기록 삭제</button>' : ""}
    </div>
  `;

  let selectedEmo = existing ? existing.emotion : null;
  dApplyAccent(selectedEmo);
  const emoChips = body.querySelectorAll("#day-emo-row .chip");
  emoChips.forEach((c) => c.addEventListener("click", () => {
    emoChips.forEach((x) => x.classList.remove("active"));
    c.classList.add("active");
    selectedEmo = c.dataset.e;
    dApplyAccent(selectedEmo);
  }));

  const selectedTriggers = new Set(existing && existing.triggers ? existing.triggers : []);
  body.querySelectorAll("#day-trigger-row .chip").forEach((c) => {
    c.addEventListener("click", () => {
      c.classList.toggle("active");
      const t = c.dataset.trigger;
      if (selectedTriggers.has(t)) selectedTriggers.delete(t); else selectedTriggers.add(t);
    });
  });

  const intensityEl = document.getElementById("day-intensity");
  intensityEl.addEventListener("input", () => {
    document.getElementById("day-intensity-value").textContent = intensityEl.value;
  });

  document.getElementById("day-save").addEventListener("click", () => {
    if (!selectedEmo) { alert("감정을 하나 선택해주세요."); return; }
    const all = dashLoadEntries();
    all[dateKey] = {
      emotion: selectedEmo,
      intensity: Number(intensityEl.value),
      triggers: Array.from(selectedTriggers),
      fact: document.getElementById("day-f-fact").value.trim(),
      feeling: document.getElementById("day-f-feeling").value.trim(),
      body: document.getElementById("day-f-body").value.trim(),
      action: document.getElementById("day-f-action").value.trim(),
      ...(existing && existing.reframe ? { reframe: existing.reframe } : {}),
    };
    dashSaveEntries(all);
    closeDayPanel();
    renderAll();
  });

  const delBtn = document.getElementById("day-delete");
  if (delBtn) {
    delBtn.addEventListener("click", () => {
      if (!confirm("이 날짜의 기록을 삭제할까요?")) return;
      const all = dashLoadEntries();
      delete all[dateKey];
      dashSaveEntries(all);
      closeDayPanel();
      renderAll();
    });
  }

  panel.scrollIntoView({ behavior: "smooth", block: "center" });
}

function closeDayPanel() {
  openDate = null;
  document.getElementById("day-panel").classList.remove("open");
}

function dApplyAccent(key) {
  const panel = document.getElementById("day-panel");
  if (!panel) return;
  if (key && D_EMO[key]) {
    panel.style.setProperty("--accent", D_EMO[key].color);
    panel.style.setProperty("--accent-ink", "#211D24");
  } else {
    panel.style.removeProperty("--accent");
    panel.style.removeProperty("--accent-ink");
  }
}

function escapeHtmlD(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

/* ---------------- 통계 ---------------- */
function renderTriggerStats() {
  const list = document.getElementById("trigger-stats");
  if (!list) return;
  const entries = dashLoadEntries();
  const counts = {};
  Object.values(entries).forEach((e) => (e.triggers || []).forEach((t) => (counts[t] = (counts[t] || 0) + 1)));
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (sorted.length === 0) {
    list.innerHTML = '<div class="entry-empty">아직 트리거 데이터가 부족해요. 기록에 상황 태그를 추가하면 여기에 통계가 쌓여요.</div>';
    return;
  }
  list.innerHTML = `<ul class="trigger-list">${sorted.map(([t, c]) => `<li><span>${t}</span><span class="trigger-count">${c}회</span></li>`).join("")}</ul>`;
}

function renderStatCards() {
  const holder = document.getElementById("stat-cards");
  if (!holder) return;
  const entries = dashLoadEntries();
  const dates = Object.keys(entries);
  const total = dates.length;
  const last7 = dates.filter((date) => (Date.now() - new Date(date + "T00:00:00").getTime()) / 86400000 <= 7);
  const avgIntensity = total ? (dates.reduce((s, d) => s + (entries[d].intensity || 0), 0) / total).toFixed(1) : "-";

  holder.innerHTML = `
    <div class="stat-card"><div class="stat-num">${total}</div><div class="stat-label">기록한 날 수</div></div>
    <div class="stat-card"><div class="stat-num">${last7.length}</div><div class="stat-label">최근 7일 기록</div></div>
    <div class="stat-card"><div class="stat-num">${avgIntensity}</div><div class="stat-label">평균 감정 강도</div></div>
  `;
}

function renderWeeklySummary() {
  const holder = document.getElementById("weekly-summary");
  if (!holder) return;
  const entries = dashLoadEntries();
  const dates = Object.keys(entries).filter((date) => (Date.now() - new Date(date + "T00:00:00").getTime()) / 86400000 <= 7);
  if (dates.length === 0) {
    holder.innerHTML = '<div class="entry-empty">최근 7일 기록이 없어요. 기록이 쌓이면 이번 주 요약이 이곳에 나타나요.</div>';
    return;
  }
  const counts = {};
  dates.forEach((d) => { counts[entries[d].emotion] = (counts[entries[d].emotion] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const avg = (dates.reduce((s, d) => s + (entries[d].intensity || 0), 0) / dates.length).toFixed(1);
  holder.innerHTML = `<div class="summary-line">이번 주 가장 자주 느낀 감정은 <strong>${D_EMO[top[0]]?.label || top[0]}</strong>이었어요 (${top[1]}회). 평균 감정 강도는 10점 만점에 <strong>${avg}점</strong>이었습니다.</div>`;
}

function renderAll() {
  renderHeatmap();
  renderTriggerStats();
  renderStatCards();
  renderWeeklySummary();
}

document.addEventListener("DOMContentLoaded", () => {
  initCalendarState();
  initCalendarNav();
  renderAll();
  document.getElementById("day-panel-close").addEventListener("click", closeDayPanel);
});
