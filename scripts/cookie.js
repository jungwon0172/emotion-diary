(function () {
  var KEY = "diary23_cookie_consent";
  function show() {
    var el = document.getElementById("cookie-consent");
    if (el) el.classList.add("show");
  }
  function hide() {
    var el = document.getElementById("cookie-consent");
    if (el) el.classList.remove("show");
  }
  document.addEventListener("DOMContentLoaded", function () {
    try {
      var consent = localStorage.getItem(KEY);
      if (!consent) show();
    } catch (e) {
      show();
    }
    var accept = document.getElementById("cookie-accept");
    var decline = document.getElementById("cookie-decline");
    if (accept) accept.addEventListener("click", function () {
      try { localStorage.setItem(KEY, "accepted"); } catch (e) {}
      hide();
    });
    if (decline) decline.addEventListener("click", function () {
      try { localStorage.setItem(KEY, "declined"); } catch (e) {}
      hide();
    });
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("main-nav");
    if (toggle && nav) toggle.addEventListener("click", function () { nav.classList.toggle("open"); });
  });
})();
