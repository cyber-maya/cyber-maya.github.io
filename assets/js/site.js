/* CyberMaya site script. Plain JavaScript, no libraries. */
(function () {
  "use strict";
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* Theme toggle: remembers the reader's choice, otherwise follows the system. */
  function systemDark() { return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches; }
  $$("[data-theme-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var current = root.getAttribute("data-theme") || (systemDark() ? "dark" : "light");
      var next = current === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("cm-theme", next); } catch (e) {}
    });
  });

  /* Mobile menu */
  var menuBtn = $("[data-menu-toggle]");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      menuBtn.setAttribute("aria-expanded", open);
      menuBtn.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
    });
  }

  /* Post enhancements */
  var prose = $("[data-prose]");
  if (prose) {
    // Heading anchors
    var heads = $$("h1[id], h2[id], h3[id]", prose);
    heads.forEach(function (h) {
      var a = document.createElement("a");
      a.className = "anchor"; a.href = "#" + h.id; a.setAttribute("aria-label", "Link to this section"); a.textContent = "#";
      h.insertBefore(a, h.firstChild);
    });

    // Table of contents: uses the top heading level the post actually uses, plus one level below.
    var toc = $("[data-toc]");
    var h1s = heads.filter(function (h) { return h.tagName === "H1"; });
    var top = h1s.length > 1 ? "H1" : "H2";
    var sub = top === "H1" ? "H2" : "H3";
    var items = heads.filter(function (h) { return h.tagName === top || h.tagName === sub; });
    if (toc && items.length >= 2) {
      var ol = $("ol", toc);
      items.forEach(function (h) {
        var li = document.createElement("li");
        li.className = h.tagName === top ? "lvl-2" : "lvl-3";
        var a = document.createElement("a");
        a.href = "#" + h.id;
        a.textContent = h.textContent.replace(/^#/, "").trim();
        li.appendChild(a); ol.appendChild(li);
      });
      toc.hidden = false;
      var links = $$("a", ol);
      var spy = function () {
        var activeId = items[0].id;
        for (var i = 0; i < items.length; i++) {
          if (items[i].getBoundingClientRect().top < 140) activeId = items[i].id; else break;
        }
        links.forEach(function (l) { l.classList.toggle("is-active", l.getAttribute("href") === "#" + activeId); });
      };
      var spyTick = false;
      window.addEventListener("scroll", function () { if (!spyTick) { spyTick = true; requestAnimationFrame(function () { spy(); spyTick = false; }); } }, { passive: true });
      spy();
    } else if (toc) {
      toc.parentNode.classList.add("post-layout--solo");
    }

    // Code blocks: language label + copy button
    $$("div.highlighter-rouge", prose).forEach(function (block) {
      var m = block.className.match(/language-(\w+)/);
      if (m && m[1] !== "plaintext") {
        var tag = document.createElement("span"); tag.className = "code-lang"; tag.textContent = m[1]; block.appendChild(tag);
      }
      if (!navigator.clipboard) return;
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "code-copy"; btn.textContent = "Copy";
      btn.addEventListener("click", function () {
        navigator.clipboard.writeText(block.querySelector("pre").innerText).then(function () {
          btn.textContent = "Copied"; setTimeout(function () { btn.textContent = "Copy"; }, 1600);
        });
      });
      block.appendChild(btn);
    });

    // Images in posts load lazily
    $$("img", prose).forEach(function (img) { if (!img.loading) img.loading = "lazy"; });

    // Open external links in a new tab
    $$("a[href^='http']", prose).forEach(function (a) {
      if (a.hostname !== location.hostname) { a.target = "_blank"; a.rel = "noopener"; }
    });

    // Reading progress bar
    var bar = $("[data-progress]");
    if (bar) {
      var ticking = false;
      var update = function () {
        var r = prose.getBoundingClientRect();
        var total = r.height - window.innerHeight * 0.6;
        var p = Math.min(1, Math.max(0, -r.top / (total > 0 ? total : 1)));
        bar.style.transform = "scaleX(" + p + ")";
        ticking = false;
      };
      window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
      update();
    }
  }

  /* Copy post link */
  $$("[data-copy-link]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(location.href.split("#")[0]).then(function () {
        var note = document.createElement("span"); note.className = "copied"; note.textContent = "Link copied";
        btn.after(note); setTimeout(function () { note.remove(); }, 1800);
      });
    });
  });

  /* Search: loads a small index on first use and searches in the browser. */
  var dialog = $("[data-search-dialog]");
  if (dialog) {
    var input = $("[data-search-input]", dialog);
    var list = $("[data-search-results]", dialog);
    var empty = $("[data-search-empty]", dialog);
    var index = null, active = -1;

    var load = function () {
      if (index) return Promise.resolve(index);
      return fetch("/assets/js/search.json").then(function (r) { return r.json(); }).then(function (d) { index = d; return d; });
    };
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var mark = function (text, terms) {
      var out = esc(text);
      terms.forEach(function (t) { out = out.replace(new RegExp("(" + esc(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>"); });
      return out;
    };
    var snippet = function (text, term) {
      var i = text.toLowerCase().indexOf(term);
      if (i < 0) return text.slice(0, 140) + "…";
      var s = Math.max(0, i - 50);
      return (s > 0 ? "…" : "") + text.slice(s, s + 160) + "…";
    };
    var run = function () {
      var q = input.value.trim().toLowerCase();
      list.innerHTML = ""; active = -1;
      if (!q) { empty.hidden = false; empty.textContent = "Type to search all posts."; return; }
      var terms = q.split(/\s+/).filter(Boolean);
      var hits = index.map(function (p) {
        var t = p.t.toLowerCase(), g = (p.g + " " + p.c).toLowerCase(), x = p.x.toLowerCase(), score = 0;
        for (var i = 0; i < terms.length; i++) {
          var term = terms[i], s = 0;
          if (t.indexOf(term) > -1) s += 10;
          if (g.indexOf(term) > -1) s += 5;
          if (x.indexOf(term) > -1) s += 1;
          if (!s) return null;
          score += s;
        }
        return { p: p, score: score };
      }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 12);
      empty.hidden = hits.length > 0;
      if (!hits.length) { empty.textContent = "No posts match “" + input.value.trim() + "”."; return; }
      hits.forEach(function (h) {
        var li = document.createElement("li");
        li.innerHTML = '<a href="' + esc(h.p.u) + '"><strong>' + mark(h.p.t, terms) + "</strong><small>" + esc(h.p.d) + " · " + esc(h.p.c) + "</small><small>" + mark(snippet(h.p.x, terms[0]), terms) + "</small></a>";
        list.appendChild(li);
      });
    };
    var open = function () {
      if (typeof dialog.showModal === "function") { if (!dialog.open) dialog.showModal(); } else dialog.setAttribute("open", "");
      input.focus(); input.select();
      load().then(run);
    };
    $$("[data-search-open]").forEach(function (b) { b.addEventListener("click", open); });
    input.addEventListener("input", function () { load().then(run); });
    input.addEventListener("keydown", function (e) {
      var links = $$("a", list);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!links.length) return;
        active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links.forEach(function (l, i) { l.classList.toggle("is-active", i === active); });
        links[active].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Escape") {
        e.preventDefault(); dialog.close();
      } else if (e.key === "Enter" && links.length) {
        e.preventDefault(); location.href = links[Math.max(active, 0)].href;
      }
    });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    document.addEventListener("keydown", function (e) {
      var tag = (e.target.tagName || "").toLowerCase();
      if ((e.key === "/" || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) && tag !== "input" && tag !== "textarea") {
        e.preventDefault(); open();
      }
    });
  }

  /* Remove the old site's offline cache if a visitor still has it. */
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(function (regs) { regs.forEach(function (r) { r.unregister(); }); });
    if (window.caches) caches.keys().then(function (keys) { keys.forEach(function (k) { caches.delete(k); }); });
  }
})();
