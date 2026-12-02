/* 하루의 색 — 메인 기록 도구
   전부 localStorage에만 저장됩니다. 서버로 전송되지 않습니다.
   저장 형식: { "YYYY-MM-DD": {emotion, intensity, triggers, fact, feeling, body, action} (reframe은 예전 기록용) } */

const EMO = {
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

const TRIGGERS = ["직장/업무", "관계", "돈", "건강", "가족", "미래에 대한 불확실함", "SNS/비교", "수면 부족"];

const STORAGE_KEY = "diary23_entries";

function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch (e) {
    console.error("저장 실패:", e);
    return false;
  }
}

function todayKey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fmtDate(key) {
  const d = new Date(key + "T00:00:00");
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getMonth() + 1}.${d.getDate()} (${days[d.getDay()]})`;
}

function applyAccent(el, key) {
  if (!el) return;
  if (key && EMO[key]) {
    el.style.setProperty("--accent", EMO[key].color);
    el.style.setProperty("--accent-ink", "#211D24");
  } else {
    el.style.removeProperty("--accent");
    el.style.removeProperty("--accent-ink");
  }
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

/* ---------------- 기록 폼 (index.html, 오늘 기록 전용) ---------------- */
function initRecordForm() {
  const form = document.getElementById("entry-form");
  if (!form) return;

  let selectedEmotion = null;
  let selectedTriggers = new Set();
  const today = todayKey();
  const chips = document.querySelectorAll(".chip[data-e]");
  const triggerRow = document.getElementById("trigger-row");

  function selectEmotion(key) {
    selectedEmotion = key;
    chips.forEach((c) => c.classList.toggle("active", c.dataset.e === key));
    const centerText = document.getElementById("wheel-center-text-svg");
    if (centerText) {
      centerText.textContent = EMO[key].label;
      centerText.style.fill = EMO[key].color;
    }
    // 선택한 감정의 색으로 강조색(버튼, 슬라이더, 상황 태그)을 바꿈
    applyAccent(document.getElementById("record"), key);
  }

  chips.forEach((chip) => chip.addEventListener("click", () => selectEmotion(chip.dataset.e)));

  if (triggerRow) {
    TRIGGERS.forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = t;
      b.addEventListener("click", () => {
        b.classList.toggle("active");
        if (selectedTriggers.has(t)) selectedTriggers.delete(t);
        else selectedTriggers.add(t);
      });
      triggerRow.appendChild(b);
    });
  }

  const intensity = document.getElementById("intensity");
  const intensityVal = document.getElementById("intensity-value");
  if (intensity) {
    intensity.addEventListener("input", () => { intensityVal.textContent = intensity.value; });
  }

  // 오늘 이미 기록이 있으면 폼에 불러와 "수정" 상태로 시작
  const entries = loadEntries();
  const existing = entries[today];
  if (existing) {
    document.getElementById("form-mode-banner").style.display = "inline-block";
    selectEmotion(existing.emotion);
    if (intensity) { intensity.value = existing.intensity || 5; intensityVal.textContent = String(existing.intensity || 5); }
    (existing.triggers || []).forEach((t) => {
      const btn = Array.from(triggerRow.querySelectorAll(".chip")).find((c) => c.textContent === t);
      if (btn) { btn.classList.add("active"); selectedTriggers.add(t); }
    });
    document.getElementById("f-fact").value = existing.fact || "";
    document.getElementById("f-feeling").value = existing.feeling || "";
    document.getElementById("f-body").value = existing.body || "";
    document.getElementById("f-action").value = existing.action || "";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!selectedEmotion) {
      alert("먼저 감정 휠에서 오늘의 감정을 하나 선택해주세요.");
      return;
    }
    const all = loadEntries();
    all[today] = {
      emotion: selectedEmotion,
      intensity: intensity ? Number(intensity.value) : 5,
      triggers: Array.from(selectedTriggers),
      fact: document.getElementById("f-fact")?.value.trim() || "",
      feeling: document.getElementById("f-feeling")?.value.trim() || "",
      body: document.getElementById("f-body")?.value.trim() || "",
      action: document.getElementById("f-action")?.value.trim() || "",
      ...(all[today] && all[today].reframe ? { reframe: all[today].reframe } : {}),
    };
    saveEntries(all);
    document.getElementById("form-mode-banner").style.display = "inline-block";
    renderEntries();
  });

  renderEntries();
}

function renderEntries() {
  const list = document.getElementById("entry-list");
  if (!list) return;
  const entries = loadEntries();
  const dates = Object.keys(entries).sort().reverse();
  if (dates.length === 0) {
    list.innerHTML = '<div class="entry-empty">아직 기록이 없어요. 위 감정 휠에서 오늘의 감정을 골라 첫 기록을 남겨보세요.</div>';
    return;
  }
  list.innerHTML = dates
    .slice(0, 20)
    .map((date) => {
      const e = entries[date];
      const emo = EMO[e.emotion] || { label: e.emotion, color: "#888" };
      const triggerText = e.triggers && e.triggers.length ? ` · ${e.triggers.join(", ")}` : "";
      const bodyParts = [e.fact, e.feeling, e.body, e.action, e.reframe].filter(Boolean).join("\n");
      return `<div class="entry e-${e.emotion}">
        <div class="entry-meta"><span>${fmtDate(date)}</span><span>${emo.label} · 강도 ${e.intensity}${triggerText}</span></div>
        ${bodyParts ? `<div class="entry-text">${escapeHtml(bodyParts)}</div>` : ""}
      </div>`;
    })
    .join("");
}

/* ---------------- 감정 휠 클릭 시 폼으로 스크롤 ---------------- */
function initWheelScroll() {
  document.querySelectorAll(".wedge").forEach((w) => {
    w.addEventListener("click", () => {
      const chip = document.querySelector('.chip[data-e="' + w.dataset.e + '"]');
      if (chip) chip.click();
      const target = document.getElementById(w.dataset.target || "record");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

/* ---------------- 오늘 기록 지우기 ---------------- */
function initClearToday() {
  const btn = document.getElementById("clear-today");
  if (!btn) return;
  btn.addEventListener("click", () => {
    if (!confirm("오늘 작성한 기록을 삭제할까요? 이 작업은 되돌릴 수 없습니다.")) return;
    const entries = loadEntries();
    delete entries[todayKey()];
    saveEntries(entries);
    location.reload();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initRecordForm();
  initWheelScroll();
  initClearToday();
});
