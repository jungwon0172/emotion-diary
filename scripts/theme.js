(function () {
  var KEY = "diary23_theme";
  function apply(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.textContent = theme === "light" ? "🌙 다크" : "☀️ 라이트";
  }
  document.addEventListener("DOMContentLoaded", function () {
    var current = document.documentElement.getAttribute("data-theme") || "dark";
    apply(current);
    var btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        var now = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
        try { localStorage.setItem(KEY, now); } catch (e) {}
        apply(now);
      });
    }
  });
})();
