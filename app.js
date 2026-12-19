// 页面程序：读 data/prompts.js 里的提示词，排序后画成卡片；点「获取提示词」打开弹窗。
// 以后加提示词不用改这个文件。

(function () {
  var NEW_DAYS = 7; // 发布几天内显示「新」

  var list = document.getElementById("list");
  var toastEl = document.getElementById("toast");
  var modal = document.getElementById("modal");
  var items = (window.PROMPTS || []).slice();

  var ICON_ARROW = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var ICON_COPY = '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
  var ICON_TICK = '<svg viewBox="0 0 24 24"><path class="tick" d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ICON_SPARK = '<svg viewBox="0 0 24 24"><path d="M12 0c.8 6.4 5.6 11.2 12 12-6.4.8-11.2 5.6-12 12-.8-6.4-5.6-11.2-12-12C6.4 11.2 11.2 6.4 12 0z"/></svg>';

  var ICON_LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  // 每期统一成「几条提示词」的列表：只有 text 的就当成一条
  items.forEach(function (p, i) {
    p._i = i;
    p._list = Array.isArray(p.prompts) && p.prompts.length
      ? p.prompts
      : [{ name: "提示词", text: p.text || "" }];
  });

  // 最新在最前（同一天的保持数据文件里的顺序）
  items.sort(function (a, b) {
    if (a.date === b.date) return a._i - b._i;
    return a.date < b.date ? 1 : -1;
  });

  document.getElementById("count").textContent = items.length + " 期";

  if (!items.length) {
    list.innerHTML = '<p class="empty">提示词还在整理中，过两天再来看看。</p>';
  } else {
    items.forEach(function (p, i) { list.appendChild(makeCard(p, i)); });
  }

  makeSparkles();
  followGlow();
  inAppHint();

  // ---------- 在 App 里打开时的提示条 ----------
  function inAppHint() {
    var ua = navigator.userAgent || "";
    // 抖音 / TikTok / Instagram / Facebook 内置浏览器的身份标记；网址后面加 ?inapp=1 可以强制显示来检查
    var inApp = /aweme|douyin|musical_ly|tiktok|bytedance|instagram|fban|fbav/i.test(ua) ||
                /[?&]inapp=1/.test(location.search);
    if (!inApp) return;
    var bar = document.getElementById("inapp");
    bar.hidden = false;
    document.getElementById("inappClose").addEventListener("click", function () {
      bar.hidden = true;
    });
  }

  // ---------- 小工具 ----------
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function isNew(dateStr) {
    var d = new Date(dateStr + "T00:00:00");
    if (isNaN(d)) return false;
    var days = (Date.now() - d.getTime()) / 86400000;
    return days >= 0 && days < NEW_DAYS;
  }

  function fmtDate(s) { return (s || "").replace(/-/g, "."); }

  // ---------- 卡片 ----------
  function makeCard(p, i) {
    var card = el("article", "card");
    card.style.animationDelay = (0.45 + i * 0.1) + "s";
    card.tabIndex = 0;

    if (p.cover) {
      var wrap = el("div", "cover-wrap");
      var img = el("img", "cover");
      img.src = p.cover;
      img.alt = p.title || "";
      img.loading = "lazy";
      img.onerror = function () { wrap.remove(); }; // 图片找不到就不显示
      wrap.appendChild(img);
      card.appendChild(wrap);
    }

    var body = el("div", "body");

    var meta = el("div", "meta");
    meta.appendChild(el("span", "date", fmtDate(p.date)));
    if (isNew(p.date)) meta.appendChild(el("span", "tag-new", "新"));
    body.appendChild(meta);

    body.appendChild(el("h2", null, p.title || "未命名提示词"));
    if (p.note) body.appendChild(el("p", "note", p.note));

    var foot = el("div", "card-foot");
    var chip = el("span", "count-chip");
    p._drawChip = function () {
      chip.innerHTML = (isLocked(p) ? ICON_LOCK : "") + "<span>共 <b>" + p._list.length + "</b> 条提示词</span>";
      chip.title = isLocked(p) ? "需要关键词" : "";
    };
    p._drawChip();
    foot.appendChild(chip);

    var btn = el("button", "get");
    btn.type = "button";
    btn.innerHTML = "获取提示词" + ICON_ARROW;
    foot.appendChild(btn);
    body.appendChild(foot);

    card.appendChild(body);

    card.addEventListener("click", function () { openSheet(p); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSheet(p); }
    });

    return card;
  }

  // ---------- 弹窗 ----------
  var closeTimer;

  function openSheet(p) {
    clearTimeout(closeTimer);
    modal.classList.remove("closing");

    var cover = document.getElementById("sheetCover");
    cover.innerHTML = "";
    cover.classList.toggle("none", !p.cover);
    if (!p.cover) cover.innerHTML = ICON_SPARK; // 没封面时放一颗大星星，不让左边空着
    if (p.cover) {
      var img = el("img");
      img.src = p.cover;
      img.alt = p.title || "";
      cover.appendChild(img);
    }

    document.getElementById("sheetDate").textContent = fmtDate(p.date);
    document.getElementById("sheetTitle").textContent = p.title || "";
    document.getElementById("sheetNote").textContent = p.note || "";

    if (isLocked(p)) drawLock(p); else drawPrompts(p);

    modal.hidden = false;
    document.body.classList.add("locked");
    document.getElementById("sheetClose").focus({ preventScroll: true });
  }

  function drawPrompts(p) {
    var right = document.getElementById("sheetPrompts");
    right.innerHTML = "";
    right.scrollTop = 0;

    var head = el("div", "sheet-head");
    head.appendChild(el("b", null, "提示词"));
    head.appendChild(el("span", null, p._list.length > 1
      ? "共 " + p._list.length + " 条，每条单独复制"
      : "复制后原样粘贴给你的 AI"));
    right.appendChild(head);

    p._list.forEach(function (q, i) {
      right.appendChild(makeBlock(q, i, p._list.length));
    });
  }

  // ---------- 关键词解锁 ----------
  // 打字时的小差别都算对：大小写、空格、全角字母、外面多打了引号
  function cleanWord(s) {
    s = String(s || "");
    if (s.normalize) s = s.normalize("NFKC");
    return s.toLowerCase().replace(/[\s「」『』“”‘’"']/g, "");
  }

  // 解锁过的记在这台手机的浏览器里；有些 App 不让存，那就只在这次打开时有效
  function isLocked(p) {
    if (!cleanWord(p.keyword) || p._unlocked) return false;
    try { return localStorage.getItem("unlock:" + p.id) !== cleanWord(p.keyword); }
    catch (e) { return true; }
  }

  function unlock(p) {
    p._unlocked = true;
    try { localStorage.setItem("unlock:" + p.id, cleanWord(p.keyword)); } catch (e) {}
    p._drawChip();
  }

  function drawLock(p) {
    var right = document.getElementById("sheetPrompts");
    right.innerHTML = "";
    right.scrollTop = 0;

    var head = el("div", "sheet-head");
    head.appendChild(el("b", null, "提示词"));
    head.appendChild(el("span", null, "共 " + p._list.length + " 条，免费"));
    right.appendChild(head);

    // 先给看开头一小段，后面盖住
    var first = p._list[0];
    var peek = el("section", "peek");
    peek.appendChild(el("p", "pblock-title", first.name || "提示词"));
    peek.appendChild(el("div", "peek-text", (first.text || "").trim().slice(0, 110)));
    right.appendChild(peek);

    var form = el("form", "unlock");
    var title = el("p", "unlock-title");
    title.innerHTML = ICON_LOCK + "<span>填关键词，马上解锁</span>";
    form.appendChild(title);
    form.appendChild(el("p", "unlock-hint", "关键词在这期视频的结尾，就是请你留言的那个词。"));

    var row = el("div", "unlock-row");
    var input = el("input");
    input.type = "text";
    input.placeholder = "输入关键词";
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("aria-label", "关键词");
    var go = el("button", null, "解锁");
    go.type = "submit";
    row.appendChild(input);
    row.appendChild(go);
    form.appendChild(row);

    var err = el("p", "unlock-err");
    err.setAttribute("role", "alert");
    form.appendChild(err);

    var links = (p.links || []).filter(function (l) { return l && /^https?:\/\//.test(l.url || ""); });
    if (links.length) {
      var box = el("div", "unlock-links");
      links.forEach(function (l) {
        var a = el("a", null, "去" + (l.name || "") + "看这期视频");
        a.href = l.url;
        a.target = "_blank";
        a.rel = "noopener";
        box.appendChild(a);
      });
      form.appendChild(box);
    } else {
      form.appendChild(el("p", "unlock-find", "还没看过？到「小黄鸭 AI」的主页，找封面一样的那支视频。"));
    }

    input.addEventListener("input", function () { err.textContent = ""; });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var word = cleanWord(input.value);
      if (word && word === cleanWord(p.keyword)) {
        input.blur();
        unlock(p);
        drawPrompts(p);
        toast("解锁成功，下次打开不用再填");
        return;
      }
      err.textContent = word ? "不太对，再看一下视频结尾的那个词" : "先填上关键词";
      row.classList.remove("shake");
      void row.offsetWidth; // 让抖动可以重复播放
      row.classList.add("shake");
      input.focus();
    });
    right.appendChild(form);
  }

  function makeBlock(q, i, total) {
    var block = el("section", "pblock");
    block.style.animationDelay = (0.15 + i * 0.07) + "s";

    var head = el("div", "pblock-head");
    var left = el("div");
    left.appendChild(el("p", "pblock-title", total > 1 ? (q.name || "提示词 " + (i + 1)) : "完整提示词"));
    if (q.where) left.appendChild(el("p", "pblock-where", "贴到：" + q.where));
    head.appendChild(left);

    var btn = el("button", "copy");
    btn.type = "button";
    btn.innerHTML = ICON_COPY + "<span>复制</span>";
    head.appendChild(btn);
    block.appendChild(head);

    if (q.tip) block.appendChild(el("p", "pblock-tip", q.tip));

    var pre = el("pre", null, (q.text || "").trim());
    block.appendChild(pre);

    btn.addEventListener("click", function () { copyText(pre, btn, block); });
    return block;
  }

  function closeSheet() {
    if (modal.hidden) return;
    document.body.classList.remove("locked");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      modal.hidden = true;
      return;
    }
    modal.classList.add("closing");
    closeTimer = setTimeout(function () {
      modal.hidden = true;
      modal.classList.remove("closing");
    }, 230);
  }

  document.getElementById("sheetClose").addEventListener("click", closeSheet);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeSheet(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });

  // ---------- 复制：三层后备 ----------
  function copyText(pre, btn, block) {
    var text = pre.textContent;

    function ok() {
      btn.innerHTML = ICON_TICK + "<span>已复制</span>";
      btn.classList.add("done");
      block.classList.add("copied");
      toast("已复制，去粘贴给你的 AI 吧");
      clearTimeout(btn._t);
      btn._t = setTimeout(function () {
        btn.innerHTML = ICON_COPY + "<span>复制</span>";
        btn.classList.remove("done");
        block.classList.remove("copied");
      }, 2000);
    }

    function fail() {
      // 两种复制都不行：选中文字，让用户自己复制
      var range = document.createRange();
      range.selectNodeContents(pre);
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      pre.scrollIntoView({ block: "center", behavior: "smooth" });
      toast("已帮你选中文字，长按（电脑按 Ctrl+C）即可复制", 4000);
    }

    // 第 1 层：新式复制；第 2 层：旧式复制；第 3 层：选中文字
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(ok, function () {
        legacyCopy(text) ? ok() : fail();
      });
    } else {
      legacyCopy(text) ? ok() : fail();
    }
  }

  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var done = false;
    try { done = document.execCommand("copy"); } catch (e) { done = false; }
    ta.remove();
    return done;
  }

  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(function () {
      toastEl.classList.remove("show");
    }, ms || 2200);
  }

  // ---------- 背景点缀 ----------
  function makeSparkles() {
    // 位置固定（不随机），每次打开都一样，散在页面两侧，不挡内容
    var spots = [
      [6, 14, 14, "clay"], [93, 10, 18, "clay"], [3, 46, 10, "cream"],
      [96, 38, 12, "cream"], [8, 78, 16, "clay"], [92, 70, 10, "clay"],
      [50, 6, 9, "cream"], [97, 92, 14, "cream"], [2, 96, 10, "clay"]
    ];
    var host = document.getElementById("sparkles");
    spots.forEach(function (s, i) {
      var d = el("span", "spark" + (s[3] === "cream" ? " cream" : ""));
      d.innerHTML = ICON_SPARK;
      d.style.left = s[0] + "%";
      d.style.top = s[1] + "%";
      d.style.setProperty("--s", s[2] + "px");
      d.style.setProperty("--d", (4 + (i % 4)) + "s");
      d.style.setProperty("--delay", (i * 0.7) + "s");
      d.style.setProperty("--o", s[3] === "cream" ? ".35" : ".7");
      host.appendChild(d);
    });
  }

  function followGlow() {
    var g = document.getElementById("glow");
    if (!window.matchMedia("(hover: hover)").matches) return; // 触屏不需要
    var x = 0, y = 0, raf = 0;
    window.addEventListener("mousemove", function (e) {
      x = e.clientX; y = e.clientY;
      g.classList.add("on");
      if (!raf) raf = requestAnimationFrame(function () {
        g.style.transform = "translate(" + x + "px," + y + "px)";
        raf = 0;
      });
    });
    document.addEventListener("mouseleave", function () { g.classList.remove("on"); });
  }
})();
