/* THA OZONE — house email signup popup (Personal Software #001)
   Replaces the rented Poptin popup on thaozone.com.
   One job: show once a day, capture the email into our own list.
   Door: POST /api/signup (Worker + D1 in the owner's Cloudflare account). */
(function () {
  "use strict";

  var SEEN_COOKIE = "ozone_list_seen";
  var JOINED_COOKIE = "ozone_list_joined";

  function getCookie(name) {
    var m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function setCookie(name, days) {
    var d = new Date();
    d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie =
      name + "=1; expires=" + d.toUTCString() + "; path=/; SameSite=Lax; Secure";
  }

  // Already signed up on this browser, or already shown today: stay quiet.
  if (getCookie(JOINED_COOKIE) || getCookie(SEEN_COOKIE)) return;

  var css = [
    ".ozp-backdrop{position:fixed;inset:0;z-index:9999;background:rgba(5,5,5,.74);display:flex;align-items:center;justify-content:center;padding:18px;opacity:0;transition:opacity .25s ease}",
    ".ozp-backdrop.ozp-open{opacity:1}",
    ".ozp-card{background:#141413;border:1px solid rgba(193,18,31,.42);max-width:420px;width:100%;padding:30px 28px 26px;position:relative;color:#E8E6DF;box-shadow:0 24px 60px rgba(0,0,0,.6);transform:translateY(10px);transition:transform .25s ease}",
    ".ozp-backdrop.ozp-open .ozp-card{transform:translateY(0)}",
    ".ozp-kicker{font-family:'Courier New',Courier,monospace;font-size:12px;letter-spacing:.22em;color:#E5383B;margin:0 0 10px}",
    ".ozp-title{font-family:Georgia,'Times New Roman',Times,serif;font-size:30px;line-height:1.12;margin:0 0 12px;color:#E8E6DF}",
    ".ozp-body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#c9c6bd;margin:0 0 20px}",
    ".ozp-form{display:flex;flex-direction:column;gap:10px}",
    ".ozp-input{width:100%;box-sizing:border-box;background:#0A0A09;border:1px solid rgba(232,230,223,.22);color:#E8E6DF;padding:13px 14px;font-size:16px;border-radius:2px}",
    ".ozp-input:focus{outline:2px solid #E5383B;outline-offset:1px}",
    ".ozp-btn{background:#C1121F;color:#fff;border:none;padding:14px;font-size:16px;font-weight:700;letter-spacing:.14em;cursor:pointer;border-radius:2px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif}",
    ".ozp-btn:hover{background:#E5383B}",
    ".ozp-btn:disabled{opacity:.6;cursor:wait}",
    ".ozp-msg{font-size:14px;min-height:20px;margin:2px 0 0;color:#E5383B}",
    ".ozp-msg.ozp-ok{color:#E8E6DF}",
    ".ozp-close{position:absolute;top:8px;right:10px;background:none;border:none;color:#8A8780;font-size:26px;line-height:1;cursor:pointer;padding:6px}",
    ".ozp-close:hover{color:#E8E6DF}",
    ".ozp-fine{font-size:12px;color:#8A8780;margin:14px 0 0}",
  ].join("\n");

  function build() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    var wrap = document.createElement("div");
    wrap.className = "ozp-backdrop";
    wrap.innerHTML =
      '<div class="ozp-card" role="dialog" aria-modal="true" aria-label="THA OZONE email signup">' +
      '<button class="ozp-close" aria-label="Close">&times;</button>' +
      '<p class="ozp-kicker">MISTER O W/THA INFO</p>' +
      '<h2 class="ozp-title">THA OZONE EMAIL SIGNUP</h2>' +
      '<p class="ozp-body">One email when the show goes live. Nothing else.</p>' +
      '<form class="ozp-form" novalidate>' +
      '<input class="ozp-input" type="email" name="email" placeholder="Your email address" autocomplete="email" required />' +
      '<button class="ozp-btn" type="submit">SIGN ME UP</button>' +
      '<p class="ozp-msg" role="status"></p>' +
      "</form>" +
      '<p class="ozp-fine">Your email goes on the THA OZONE list. No spam, no games.</p>' +
      "</div>";
    document.body.appendChild(wrap);

    // Shown = the once-a-day rule starts now.
    setCookie(SEEN_COOKIE, 1);

    requestAnimationFrame(function () {
      wrap.classList.add("ozp-open");
    });

    var input = wrap.querySelector(".ozp-input");
    setTimeout(function () { input.focus(); }, 350);

    function close() {
      wrap.classList.remove("ozp-open");
      setTimeout(function () { wrap.remove(); }, 260);
    }
    wrap.querySelector(".ozp-close").addEventListener("click", close);
    wrap.addEventListener("click", function (e) { if (e.target === wrap) close(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });

    var form = wrap.querySelector(".ozp-form");
    var btn = wrap.querySelector(".ozp-btn");
    var msg = wrap.querySelector(".ozp-msg");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        msg.textContent = "That email doesn't look right — check it and try again.";
        return;
      }
      btn.disabled = true;
      btn.textContent = "SIGNING YOU UP…";
      fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, page: location.pathname }),
      })
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (data && data.ok) {
            setCookie(JOINED_COOKIE, 365);
            msg.classList.add("ozp-ok");
            msg.textContent = "You're in. Watch your inbox.";
            btn.textContent = "YOU'RE IN";
            setTimeout(close, 1600);
          } else {
            btn.disabled = false;
            btn.textContent = "SIGN ME UP";
            msg.textContent = "Something went wrong — try once more.";
          }
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = "SIGN ME UP";
          msg.textContent = "Something went wrong — try once more.";
        });
    });
  }

  function ready() {
    setTimeout(build, 5000);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", ready);
  } else {
    ready();
  }
})();
