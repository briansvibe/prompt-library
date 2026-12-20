// 页面程序：读 data/prompts.js 画成卡片和弹窗，读 data/wall.js 画成建议墙。
// 以后加提示词或贴便签，都不用改这个文件。

(function () {
  var NEW_DAYS = 7;     // 发布几天内显示「新」
  var WALL_FIRST = 6;   // 建议墙先显示几张，其余点按钮展开

  // 分类：第一个字段要跟 prompts.js 里 category 写的一样
  var TABS = [
    ["全部", '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>'],
    ["装工具", '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>'],
    ["学 AI", '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/>'],
    ["工作生活", '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10.5h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2.5M12.5 3v2.5"/>']
  ];
  var ICON_LOCK = '<svg class="ic" viewBox="0 0 24 24" aria-label="要填关键词"><path class="shackle" d="M8 11V8a4 4 0 0 1 8 0v3"/><rect x="5" y="11" width="14" height="9" rx="2"/></svg>';
  var COPY_RING = '<svg viewBox="0 0 100 50" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M20 7C45 0 88 1 96 20S72 49 42 47S-2 36 5 19S40 2 70 5"/></svg>';

  var phone = window.matchMedia("(max-width:820px)");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var bar = $("#bar"), tabs = $("#tabs"), pill = $("#pill"), ask = $("#ask"), key = $("#key");
  var list = $("#list"), modal = $("#modal");

  // ---------- 小工具 ----------
  function $(sel, root) { return (root || document).querySelector(sel); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function isNew(dateStr) {
    var days = (Date.now() - new Date(dateStr + "T00:00:00").getTime()) / 86400000;
    return days >= 0 && days < NEW_DAYS;
  }

  function fmtDate(s) {
    var m = /^\d+-(\d+)-(\d+)$/.exec(s || "");
    return m ? +m[1] + " 月 " + +m[2] + " 日" : (s || "");
  }

  function shake(node) {
    node.classList.remove("shake");
    void node.offsetWidth; // 让抖动可以重复播放
    node.classList.add("shake");
  }

  // ---------- 关键词 ----------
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
    p._drawCount();
  }

  // 首页输入框和导航的钥匙共用：填对就解锁并打开那一期
  function openByWord(input, say) {
    var word = cleanWord(input.value);
    var hit = word && items.filter(function (p) { return cleanWord(p.keyword) === word; })[0];
    if (!hit) {
      say(word ? "没有这个词，再看一下视频结尾" : "先填上关键词");
      input.focus();
      return;
    }
    input.value = "";
    input.blur();
    say("");
    unlock(hit);
    setAsking(false);
    openSheet(hit);
  }

  // ---------- 卡片 ----------
  var items = (window.PROMPTS || []).slice();
  items.forEach(function (p, i) {
    p._i = i;
    // 每期统一成「几条提示词」的列表：只有 text 的就当成一条
    p._list = Array.isArray(p.prompts) && p.prompts.length ? p.prompts : [{ name: "完整提示词", text: p.text || "" }];
  });
  // 最新在最前（同一天的保持数据文件里的顺序）
  items.sort(function (a, b) {
    if (a.date === b.date) return a._i - b._i;
    return a.date < b.date ? 1 : -1;
  });

  function makeCard(p) {
    var card = el("article", "card");
    card.tabIndex = 0;

    if (p.cover) {
      var pic = el("div", "pic");
      var img = el("img");
      img.alt = "";
      img.loading = "lazy";
      img.onerror = function () { pic.remove(); card.classList.add("nopic"); }; // 图片找不到就不显示
      img.src = p.cover;
      pic.appendChild(img);
      card.appendChild(pic);
    } else {
      card.classList.add("nopic");
    }

    var txt = el("div", "txt");
    var meta = el("div", "meta");
    meta.appendChild(el("span", null, fmtDate(p.date)));
    if (isNew(p.date)) meta.appendChild(el("span", "new", "新"));
    txt.appendChild(meta);
    txt.appendChild(el("h2", null, p.title || "未命名提示词"));
    if (p.note) txt.appendChild(el("p", "note", p.note));

    var foot = el("div", "foot");
    var num = el("span", "num");
    p._drawCount = function () {
      num.innerHTML = (isLocked(p) ? ICON_LOCK : "") + "<span>" + p._list.length + " 条提示词</span>";
    };
    p._drawCount();
    foot.appendChild(num);
    foot.appendChild(el("span", "get", "获取提示词"));
    txt.appendChild(foot);
    card.appendChild(txt);

    card.addEventListener("click", function () { openSheet(p, card); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openSheet(p, card); }
    });
    p._card = card;
    return card;
  }

  // 按分类显示；前两期放大，手机上只有第一期放大
  function showCategory(name) {
    var n = 0;
    items.forEach(function (p) {
      var on = name === "全部" || p.category === name;
      var c = p._card.classList;
      c.toggle("hide", !on);
      c.remove("in");
      if (!on) return;
      void p._card.offsetWidth;
      p._card.style.setProperty("--i", n);
      c.add("in");
      c.toggle("lead", n === 0);
      c.toggle("big", n < 2);
      n++;
    });
  }

  if (!items.length) list.appendChild(el("p", "empty", "提示词还在整理中，过两天再来看看。"));
  items.forEach(function (p) { list.appendChild(makeCard(p)); });

  // ---------- 玻璃导航 ----------
  TABS.forEach(function (t) {
    var b = el("button", "tab");
    b.type = "button";
    b.innerHTML = '<svg class="ic" viewBox="0 0 24 24">' + t[1] + "</svg>";
    b.appendChild(el("span", null, t[0]));
    b.setAttribute("aria-pressed", t[0] === "全部");
    b.addEventListener("click", function () {
      // 缩小的时候，点一下是展开
      if (bar.classList.contains("mini") || bar.classList.contains("asking")) {
        bar.classList.remove("mini");
        setAsking(false);
        return;
      }
      [].forEach.call(tabs.querySelectorAll(".tab"), function (o) { o.setAttribute("aria-pressed", o === b); });
      movePill();
      showCategory(t[0]);
      var top = list.getBoundingClientRect().top + window.scrollY - (phone.matches ? 10 : 80);
      if (Math.abs(window.scrollY - top) > 40 && window.scrollY > top) {
        holdUntil = Date.now() + 700;
        window.scrollTo({ top: top, behavior: calm.matches ? "auto" : "smooth" });
      }
    });
    tabs.appendChild(b);
  });

  function movePill() {
    var b = $('.tab[aria-pressed="true"]', tabs);
    pill.style.width = b.offsetWidth + "px";
    pill.style.transform = "translateX(" + b.offsetLeft + "px)";
  }

  function setAsking(on) {
    bar.classList.toggle("asking", on);
    if (on) bar.classList.remove("mini");
    key.setAttribute("aria-expanded", on);
    liftBar();
    glassSoon();
  }

  key.addEventListener("click", function () {
    var on = !bar.classList.contains("asking");
    setAsking(on);
    if (on) $("input", ask).focus({ preventScroll: true });
  });
  ask.addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("input", ask);
    openByWord(input, function (msg) {
      input.placeholder = msg || "填关键词";
      if (msg) { input.value = ""; shake(ask); }
    });
  });
  $("#heroFind").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this;
    openByWord($("input", form), function (msg) {
      $("#heroMsg").textContent = msg;
      if (msg) shake(form);
    });
  });

  // 手机：往下滑缩小，往回滑展开
  var lastY = window.scrollY, holdUntil = 0;
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    if (phone.matches && !bar.classList.contains("asking") && Date.now() > holdUntil && Math.abs(y - lastY) > 6) {
      var mini = y > lastY && y > 140;
      if (mini !== bar.classList.contains("mini")) {
        bar.classList.toggle("mini", mini);
        glassSoon();
      }
    }
    lastY = y;
  }, { passive: true });

  // 手机键盘弹出时：填关键词的导航跟着上移；看到留言框时导航让开，不挡按钮
  function liftBar() {
    var v = window.visualViewport;
    var up = v ? window.innerHeight - v.height - v.offsetTop : 0;
    bar.style.transform = phone.matches && up > 80 && bar.classList.contains("asking") ? "translateY(-" + up + "px)" : "";
  }
  if (window.visualViewport) window.visualViewport.addEventListener("resize", liftBar);
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (seen) {
      bar.classList.toggle("away", seen[0].isIntersecting);
    }).observe($("#sayForm")); // 只有手机会真的藏起来，看 style.css 的 .bar.away
  }

  // 玻璃边缘的折射只有 Chrome 内核画得出来；iPhone 用 style.css 里的磨砂玻璃
  var canLens = /Chrom(e|ium)\//.test(navigator.userAgent);
  var lensNo = 0, glassTimer;

  function lens(node) {
    var w = node.offsetWidth, h = node.offsetHeight, r = h / 2, depth = Math.min(20, r);
    if (!w || !h) return;
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var g = cv.getContext("2d"), map = g.createImageData(w, h);
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var cx = Math.min(Math.max(x + 0.5, r), w - r);
        var dx = x + 0.5 - cx, dy = y + 0.5 - r, len = Math.sqrt(dx * dx + dy * dy) || 1;
        var d = r - len; // 离玻璃边缘多远，越靠边折射越强
        var k = d < depth ? Math.pow(1 - Math.max(d, 0) / depth, 2.2) : 0;
        var o = (y * w + x) * 4;
        map.data[o] = 128 - 127 * k * dx / len;
        map.data[o + 1] = 128 - 127 * k * dy / len;
        map.data[o + 2] = 128;
        map.data[o + 3] = 255;
      }
    }
    g.putImageData(map, 0, 0);
    var id = "lens" + (++lensNo), host = document.createElement("div");
    host.innerHTML = '<svg><filter id="' + id + '" x="0" y="0" width="' + w + '" height="' + h + '" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">' +
      '<feImage href="' + cv.toDataURL() + '" x="0" y="0" width="' + w + '" height="' + h + '" result="m"/>' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="b"/>' +
      '<feDisplacementMap in="b" in2="m" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter></svg>';
    $("#lenses").appendChild(host.querySelector("filter"));
    node.style.backdropFilter = "url(#" + id + ") saturate(1.6)";
  }

  function glass() {
    movePill();
    if (!canLens) return;
    $("#lenses").textContent = "";
    lens(tabs);
    lens(ask);
  }

  // 大小正在变的时候先用磨砂，停下来再算折射
  function glassSoon() {
    tabs.style.backdropFilter = ask.style.backdropFilter = "";
    clearTimeout(glassTimer);
    glassTimer = setTimeout(glass, 480);
  }
  window.addEventListener("resize", glassSoon);

  // ---------- 弹窗 ----------
  var backTo;

  function openSheet(p, from) {
    backTo = from || p._card;
    var left = $("#sheetLeft"), right = $("#sheetRight");
    left.innerHTML = "";
    right.innerHTML = "";
    right.className = "right";

    if (p.cover) {
      var shot = el("img", "shot");
      shot.src = p.cover;
      shot.alt = "";
      left.appendChild(shot);
    }
    var title = el("h3", null, p.title || "");
    title.id = "sheetTitle";
    left.appendChild(title);
    if (p.note) left.appendChild(el("p", "note", p.note));

    right.appendChild(makePrompts(p));
    if (isLocked(p)) right.appendChild(makeGate(p, right));
    else right.classList.add("done");

    modal.hidden = false;
    document.body.classList.add("lock");
    $(".win").scrollTop = 0;
    $(".win").focus({ preventScroll: true });
    setHash(p.id); // 网址变成这一期专属的，可以直接发给粉丝
  }

  function closeSheet() {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("lock");
    setHash("");
    if (backTo) backTo.focus({ preventScroll: true });
    glassSoon();
  }

  function setHash(id) {
    try { history.replaceState(null, "", id ? "#" + id : location.pathname + location.search); } catch (e) {}
  }

  function openFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var hit = id && items.filter(function (p) { return p.id === id; })[0];
    if (hit) openSheet(hit);
  }

  $("#sheetClose").addEventListener("click", closeSheet);
  modal.addEventListener("click", function (e) { if (e.target === modal) closeSheet(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeSheet(); if (bar.classList.contains("asking")) setAsking(false); }
  });
  window.addEventListener("hashchange", openFromHash);

  // 还没解锁：先给看开头一小段，下面填关键词
  function makeGate(p, right) {
    var page = el("div", "pg gatepg");
    var first = p._list[0];
    page.appendChild(el("p", "peekname", first.name || "提示词"));
    page.appendChild(el("div", "peek", (first.text || "").trim().slice(0, 120)));

    var gate = el("div", "gate");
    var title = el("h4");
    title.innerHTML = ICON_LOCK + "<span>填关键词就能看</span>";
    gate.appendChild(title);
    gate.appendChild(el("p", null, "关键词在这期视频的结尾，就是请你留言的那个词。"));

    var form = el("form", "find");
    var input = el("input", "field");
    input.placeholder = "输入关键词";
    input.autocomplete = "off";
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("aria-label", "关键词");
    var go = el("button", "btn", "解锁");
    go.type = "submit";
    form.appendChild(input);
    form.appendChild(go);
    gate.appendChild(form);

    var msg = el("p", "msg");
    msg.setAttribute("role", "alert");
    gate.appendChild(msg);

    var links = (p.links || []).filter(function (l) { return l && /^https?:\/\//.test(l.url || ""); });
    links.forEach(function (l) {
      var a = el("a", "golink", "去" + (l.name || "") + "看这期视频");
      a.href = l.url;
      a.target = "_blank";
      a.rel = "noopener";
      gate.appendChild(a);
    });

    var yay = el("div", "yay");
    yay.innerHTML = '<img src="assets/duck-yay.webp" alt="">';
    gate.appendChild(yay);
    page.appendChild(gate);

    input.addEventListener("input", function () { msg.textContent = ""; });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (page.classList.contains("opened")) return;
      var word = cleanWord(input.value);
      if (!word || word !== cleanWord(p.keyword)) {
        msg.textContent = word ? "不太对，再看一下视频结尾的那个词" : "先填上关键词";
        shake(form);
        input.focus();
        return;
      }
      input.blur();
      unlock(p);
      $("span", title).textContent = "打开了，下次不用再填";
      page.classList.add("opened");
      if (calm.matches) { right.classList.add("done"); page.remove(); return; }
      // 小锁弹开、人物点赞，然后像书一样翻过去
      setTimeout(function () { right.classList.add("done"); }, 900);
      setTimeout(function () { page.remove(); }, 1650);
    });
    return page;
  }

  // [例如：…] 和 [请填…] 这种要粉丝自己换的地方，标成橘色
  function fillText(pre, text) {
    text.split(/(\[[^\]\n]*(?:填|例如|比如)[^\]\n]*\])/).forEach(function (part, i) {
      if (part) pre.appendChild(i % 2 ? el("mark", null, part) : document.createTextNode(part));
    });
    return !!pre.querySelector("mark");
  }

  function makePrompts(p) {
    var page = el("div", "pg under");
    var hint = el("p", "many");
    page.appendChild(hint);
    var hasBlank = false;

    p._list.forEach(function (q, i) {
      var one = el("section", "one");
      var head = el("div", "onehead");
      var name = el("div");
      name.appendChild(el("h4", null, p._list.length > 1 ? (q.name || "提示词 " + (i + 1)) : "完整提示词"));
      if (q.where) name.appendChild(el("p", null, "贴到：" + q.where));
      head.appendChild(name);

      var btn = el("button", "copy");
      btn.type = "button";
      btn.innerHTML = '<span aria-live="polite">复制</span>' + COPY_RING;
      head.appendChild(btn);
      one.appendChild(head);
      if (q.tip) one.appendChild(el("p", "tip", q.tip));

      var pre = el("pre");
      if (fillText(pre, (q.text || "").trim())) hasBlank = true;
      one.appendChild(pre);
      btn.addEventListener("click", function () {
        copyText(pre.textContent, function (ok) {
          if (!ok) selectText(pre);
          $("span", btn).textContent = ok ? "已复制" : "长按文字复制";
          btn.classList.toggle("ok", ok);
          clearTimeout(btn._t);
          btn._t = setTimeout(function () {
            $("span", btn).textContent = "复制";
            btn.classList.remove("ok");
          }, ok ? 2200 : 4500);
        });
      });
      page.appendChild(one);
    });

    hint.textContent = (p._list.length > 1 ? "一共 " + p._list.length + " 条，分开复制。" : "整段复制，贴给你的 AI。") +
      (hasBlank ? "橘色的地方，复制后换成你自己的。" : "");
    return page;
  }

  // ---------- 复制：三层后备 ----------
  // 第 1 层：新式复制；第 2 层：旧式复制；第 3 层：选中文字让粉丝自己复制
  function copyText(text, done) {
    function old() { done(legacyCopy(text)); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, old);
    } else {
      old();
    }
  }

  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:-1000px;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove();
    return ok;
  }

  function selectText(node) {
    var range = document.createRange(), sel = window.getSelection();
    range.selectNodeContents(node);
    sel.removeAllRanges();
    sel.addRange(range);
    node.scrollIntoView({ block: "center" });
  }

  // ---------- 建议墙 ----------
  var wall = window.WALL || {};
  var notes = (wall.notes || []).filter(function (n) { return n && n.text; });
  var examples = wall.examples || [];
  var notesBox = $("#notes"), wallMore = $("#wallMore");

  function makeNote(n, i, extra) {
    var note = el("figure", "pin" + (extra ? " " + extra : ""));
    note.style.setProperty("--tilt", [-1.2, 0.8, -0.5, 1.3, -0.9, 0.5][i % 6] + "deg");
    note.setAttribute("data-tone", i % 3);
    note.appendChild(el("blockquote", null, n.text));
    if (extra === "eg") return note; // 参考用的便签没有称呼和日期
    var by = el("figcaption");
    by.appendChild(el("b", null, n.name || "一位粉丝"));
    by.appendChild(el("span", null, n.date ? fmtDate(n.date) : "等小黄鸭看过"));
    note.appendChild(by);
    return note;
  }

  function drawWall(all) {
    notesBox.innerHTML = "";
    $("#wallCount").textContent = notes.length ? notes.length + " 张" : examples.length ? "不知道写什么，可以参考这些" : "";
    $("#wallTitle").textContent = notes.length || !examples.length ? "建议墙" : "可以问什么？";
    notesBox.classList.toggle("tips", !notes.length && examples.length > 0);
    notesBox.classList.toggle("none", !notes.length && !examples.length);
    if (!notes.length) {
      examples.forEach(function (text, i) { notesBox.appendChild(makeNote({ text: text }, i, "eg")); });
      if (!examples.length) notesBox.appendChild(el("p", "firstpin", "第一张便签，留给你。"));
    }
    (all ? notes : notes.slice(0, WALL_FIRST)).forEach(function (n, i) { notesBox.appendChild(makeNote(n, i)); });
    wallMore.hidden = all || notes.length <= WALL_FIRST;
    wallMore.textContent = "看全部 " + notes.length + " 张";
  }
  wallMore.addEventListener("click", function () { drawWall(true); });
  drawWall(false);

  var linked = !!(wall.form && /^https:\/\//.test(wall.form.url || "") && wall.form.text);
  var sayBtn = $("#sayBtn"), sayMsg = $("#sayMsg"), sayText = $("#sayText"), sayName = $("#sayName");
  sayBtn.textContent = linked ? "贴上去" : "复制留言";
  $("#sayHint").textContent = linked
    ? "小黄鸭看过之后，会和称呼一起公开贴在墙上。"
    : notes.length ? "复制后贴到视频的留言区，选中的会和称呼一起公开贴在墙上。"
    : "复制后，贴到视频的留言区就行。";

  function copySay(text, name, before) {
    copyText(text + (name ? "（" + name + "）" : ""), function (ok) {
      sayMsg.textContent = before + (ok ? "留言复制好了，去视频下面贴上就行。" : "长按上面的字复制，再贴到视频下面。");
      if (!ok) sayText.select();
    });
  }

  $("#sayForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var form = this, text = sayText.value.trim(), name = sayName.value.trim();
    if (!text) { sayMsg.textContent = "先写一句你想了解的事"; shake(form); sayText.focus(); return; }
    if (!linked) { copySay(text, name, ""); return; }

    var data = new URLSearchParams();
    data.append(wall.form.text, text);
    if (wall.form.name) data.append(wall.form.name, name);
    sayBtn.disabled = true;
    sayMsg.textContent = "正在送过去…";
    // 有些地区连不上 Google，等 8 秒没反应就改成复制
    var stop = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (stop) stop.abort(); }, 8000);
    fetch(wall.form.url, { method: "POST", mode: "no-cors", body: data, signal: stop ? stop.signal : undefined })
      .then(function () {
        sayMsg.textContent = "收到了，谢谢你。看过之后就会贴上墙。";
        sayText.value = "";
        var empty = $(".firstpin", notesBox);
        if (empty) empty.remove();
        notesBox.classList.remove("none", "tips");
        [].forEach.call(notesBox.querySelectorAll(".eg"), function (n) { n.remove(); });
        $("#wallTitle").textContent = "建议墙";
        if (!notes.length) $("#wallCount").textContent = "";
        notesBox.insertBefore(makeNote({ text: text, name: name }, notes.length, "mine"), notesBox.firstChild);
      }, function () { copySay(text, name, "这里送不出去。"); })
      .then(function () { clearTimeout(timer); sayBtn.disabled = false; });
  });

  // ---------- 在 App 里打开时的提示条 ----------
  (function () {
    // 抖音 / TikTok / Instagram / Facebook 内置浏览器的身份标记；网址后面加 ?inapp=1 可以强制显示来检查
    var inApp = /aweme|douyin|musical_ly|tiktok|bytedance|instagram|fban|fbav/i.test(navigator.userAgent || "") ||
      /[?&]inapp=1/.test(location.search);
    if (!inApp) return;
    $("#inapp").hidden = false;
    $("#inappClose").addEventListener("click", function () { $("#inapp").hidden = true; });
  })();

  showCategory("全部");
  glass();
  if (document.fonts) document.fonts.ready.then(glass);
  openFromHash();
})();
