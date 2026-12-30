/* ============ MC皮肤工坊 · 网站交互 ============ */
(function () {
  "use strict";

  document.documentElement.classList.add("js-ready");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 移动端导航 ---------- */
  var navToggle = document.getElementById("navToggle");
  var navLinks = document.getElementById("navLinks");
  function closeNav() {
    navLinks.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "打开菜单");
  }
  navToggle.addEventListener("click", function () {
    var open = navLinks.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navToggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
  });
  navLinks.addEventListener("click", function (e) {
    if (e.target.closest("a")) closeNav();
  });
  document.addEventListener("click", function (e) {
    if (!navLinks.classList.contains("is-open")) return;
    if (!e.target.closest(".site-header")) closeNav();
  });

  /* ---------- 进场动画 ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -30px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- 返回顶部 ---------- */
  var toTop = document.getElementById("toTop");
  function onScroll() {
    if (window.scrollY > 620) toTop.classList.add("is-visible");
    else toTop.classList.remove("is-visible");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* ---------- 首屏 3D 试衣间 ---------- */
  var SKINS = [
    { file: "assets/skin-classic.png", label: "经典 128 · 残缺", slim: false },
    { file: "assets/skin-pixel.png", label: "像素 128 · 残缺", slim: false },
    { file: "assets/skin-anime.png", label: "动漫 128 · 残缺", slim: false },
    { file: "assets/skin-flat.png", label: "扁平 128 · 残缺", slim: false },
    { file: "assets/skin-slim.png", label: "纤细手臂 · 经典", slim: true }
  ];

  var heroCanvas = document.getElementById("heroCanvas");
  var stageLoading = document.getElementById("stageLoading");
  var skinLabel = document.getElementById("skinLabel");
  var skinSwitch = document.getElementById("skinSwitch");
  var poseSwitch = document.getElementById("poseSwitch");
  var spinToggle = document.getElementById("spinToggle");
  var viewer = null;
  var spinOn = !reduceMotion;
  var currentSkin = 0;
  var loadSeq = 0;

  function setSpin(on) {
    spinOn = !!on;
    if (viewer) viewer.setAutoRotate(spinOn);
    spinToggle.classList.toggle("is-on", spinOn);
    spinToggle.setAttribute("aria-pressed", spinOn ? "true" : "false");
  }

  function renderStageError(msg) {
    stageLoading.classList.remove("is-hidden");
    stageLoading.textContent = msg || "当前浏览器无法启用 3D 预览，请下载桌面版或手机版体验完整效果。";
  }

  try {
    viewer = new SkinViewer(heroCanvas);
    viewer.setPosterMode(false);
    viewer.setCamera(0.55, 0.12, 66);
    viewer.start();
    setSpin(spinOn);
    if (spinOn) {
      // 首屏先展示正面约 1.6 秒，再开始缓缓旋转
      viewer.setAutoRotate(false);
      setTimeout(function () { if (spinOn && viewer) viewer.setAutoRotate(true); }, 1600);
    }

    var stageBox = heroCanvas.parentElement;
    if ("ResizeObserver" in window) {
      new ResizeObserver(function () { if (viewer) viewer.resize(); }).observe(stageBox);
    } else {
      window.addEventListener("resize", function () { if (viewer) viewer.resize(); });
    }

    function loadSampleSkin(index) {
      var item = SKINS[index];
      if (!item) return;
      var seq = ++loadSeq;
      currentSkin = index;
      skinLabel.textContent = item.label;
      Array.prototype.forEach.call(skinSwitch.children, function (btn) {
        btn.classList.toggle("is-active", Number(btn.dataset.skin) === index);
      });
      viewer.setSkin(item.file, item.slim).then(function (ok) {
        if (seq !== loadSeq) return;
        if (ok) {
          stageLoading.classList.add("is-hidden");
        } else if (index === 0) {
          renderStageError("示例皮肤加载失败，请刷新页面重试。");
        }
      });
    }

    // 拖拽时暂停自动旋转，方便仔细查看
    heroCanvas.addEventListener("pointerdown", function () {
      if (spinOn) setSpin(false);
    });

    skinSwitch.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-skin]");
      if (!btn) return;
      var idx = Number(btn.dataset.skin);
      if (idx === currentSkin) return;
      stageLoading.textContent = "正在切换风格…";
      stageLoading.classList.remove("is-hidden");
      loadSampleSkin(idx);
    });

    poseSwitch.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-pose]");
      if (!btn || !viewer) return;
      Array.prototype.forEach.call(poseSwitch.children, function (b) {
        b.classList.toggle("is-active", b === btn);
      });
      viewer.setPose(btn.dataset.pose);
    });

    spinToggle.addEventListener("click", function () { setSpin(!spinOn); });

    loadSampleSkin(0);
  } catch (err) {
    renderStageError();
    spinToggle.disabled = true;
  }

  /* ---------- 方块彩蛋 ---------- */
  var TIPS = [
    { icon: "5", title: "五种引擎，风格随心换", desc: "经典、像素、动漫、扁平四套本地引擎，加上 AI 理解精绘，同一角色能画出完全不同的气质。" },
    { icon: "128", title: "128×128 高清纹理", desc: "细节翻倍：刘海发束、眼神高光、衣褶缝线都能单独绘制，3D 下更精致。" },
    { icon: "6", title: "网易式六层叠层", desc: "帽子、外套、左右袖、左右裤腿各有局部细节，顶面与底面留空，层次轻盈不厚重。" },
    { icon: "残", title: "残缺美学，纤细有层次", desc: "四肢阶梯收窄与局部镂空，搭配悬浮袖口和裤脚，让方块角色也有灵动轮廓。" },
    { icon: "细", title: "3 像素纤细手臂", desc: "按 3 像素窄臂规格生成，少年感与少女感都能轻松驾驭。" },
    { icon: "动", title: "49 种海报动作", desc: "元气挥手、魔法释放、盘腿坐、侧身回眸……一键摆好姿势，还能导入自定义动作 JS。" },
    { icon: "海", title: "三张专属自动海报", desc: "生成皮肤时自动搭配主视觉、氛围写真、风格定格三张海报，按主色自动配背景和动作。" },
    { icon: "本地", title: "本地生成，图片不出门", desc: "引擎在你自己的设备上处理图像；只有你主动调用 AI 精绘接口时，图片才会发送给所配置的服务商。" },
    { icon: "AI", title: "AI 理解角色设定", desc: "支持多平台视觉大模型，自动忽略背景抓住发型、瞳色、服装要点，可补充文字描述微调。" },
    { icon: "海2", title: "预设模板海报", desc: "原有预设模板海报独立保存，与自动专属海报互不覆盖，想用哪套随时切换。" },
    { icon: "端", title: "Windows · Android · Linux", desc: "三大平台同一套制作能力，手机竖屏界面专门做了适配，随时随地把灵感变成皮肤。" },
    { icon: "存", title: "历史项目随时继续", desc: "每次制作都会保留项目记录，随时打开旧项目重新生成、换风格或导出其他尺寸。" }
  ];
  var BLOCK_TYPES = ["grass", "dirt", "grass", "stone", "wood", "diamond", "grass", "gold", "tnt", "stone", "grass", "diamond"];
  var digBoard = document.getElementById("digBoard");
  var digCount = document.getElementById("digCount");
  var digPercent = document.getElementById("digPercent");
  var digBar = document.getElementById("digBar");
  var digReveal = document.getElementById("digReveal");
  var digReset = document.getElementById("digReset");
  var dugCount = 0;

  function setDigReveal(icon, title, desc, pop) {
    digReveal.innerHTML = "";
    var box = document.createElement("div");
    box.className = "dig-reveal-icon";
    box.textContent = icon;
    var txt = document.createElement("div");
    var st = document.createElement("strong");
    st.textContent = title;
    var p = document.createElement("p");
    p.textContent = desc;
    txt.appendChild(st);
    txt.appendChild(p);
    digReveal.appendChild(box);
    digReveal.appendChild(txt);
    if (pop) {
      digReveal.classList.remove("pop");
      void digReveal.offsetWidth;
      digReveal.classList.add("pop");
    }
  }

  function spawnParticles(block, type) {
    var colors = {
      grass: ["#7cc67c", "#5cae68", "#a06a44", "#8d5c39"],
      dirt: ["#9b6843", "#845434", "#b07a51", "#5f3f28"],
      stone: ["#9aa5a0", "#87938e", "#c2cbc6", "#6e7a75"],
      wood: ["#b88a58", "#a27345", "#c19663", "#7c5733"],
      diamond: ["#7fe3dd", "#3fb2b2", "#c9f7f4", "#8a9a98"],
      gold: ["#f6c84c", "#ffe9a3", "#d8a733", "#8e9d9a"],
      tnt: ["#e2856b", "#fff3d6", "#b95d47", "#f0b49c"]
    }[type] || ["#a06a44", "#7cc67c"];
    for (var i = 0; i < 9; i++) {
      var p = document.createElement("span");
      p.className = "dig-particle";
      var ang = Math.random() * Math.PI * 2;
      var dist = 26 + Math.random() * 34;
      p.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
      p.style.setProperty("--dy", (Math.sin(ang) * dist - 10).toFixed(1) + "px");
      p.style.setProperty("--pc", colors[i % colors.length]);
      p.style.width = (5 + Math.floor(Math.random() * 5)) + "px";
      p.style.height = p.style.width;
      block.appendChild(p);
      (function (el) { setTimeout(function () { el.remove(); }, 620); })(p);
    }
  }

  function buildBlocks() {
    digBoard.innerHTML = "";
    digBoard.classList.remove("is-complete");
    dugCount = 0;
    digCount.textContent = "0";
    digPercent.textContent = "0%";
    digBar.style.width = "0%";
    digReset.textContent = "重新铺方块";
    setDigReveal("?", "敲一块试试看", "草方块、木头、矿石里都有东西。", false);
    BLOCK_TYPES.forEach(function (type, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "block b-" + type;
      b.dataset.type = type;
      b.dataset.index = String(i);
      b.setAttribute("aria-label", "敲碎第 " + (i + 1) + " 块方块");
      b.addEventListener("click", function () {
        if (b.classList.contains("is-broken")) return;
        b.classList.add("is-broken");
        b.setAttribute("aria-label", "已敲碎");
        spawnParticles(b, type);
        dugCount++;
        var pct = Math.round((dugCount / BLOCK_TYPES.length) * 100);
        digCount.textContent = String(dugCount);
        digPercent.textContent = pct + "%";
        digBar.style.width = pct + "%";
        var tip = TIPS[i % TIPS.length];
        if (dugCount >= BLOCK_TYPES.length) {
          digBoard.classList.add("is-complete");
          setDigReveal("满", "全部挖完！你是资深工坊主", "12 个彩蛋全部收集完成。现在去下载三端版本，把喜欢的角色做成皮肤吧。", true);
          digReset.textContent = "再挖一轮";
        } else {
          setDigReveal(tip.icon, tip.title, tip.desc, true);
        }
      });
      digBoard.appendChild(b);
    });
  }
  digReset.addEventListener("click", buildBlocks);
  buildBlocks();

  /* ---------- 复制按钮 ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy") ? resolve() : reject();
      } catch (e) {
        reject(e);
      }
      ta.remove();
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll(".copy-btn"), function (btn) {
    btn.addEventListener("click", function () {
      var target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      var text = target.textContent.trim();
      var label = btn.querySelector("span");
      copyText(text).then(function () {
        btn.classList.add("is-copied");
        if (label) label.textContent = "已复制";
        setTimeout(function () {
          btn.classList.remove("is-copied");
          if (label) label.textContent = "复制";
        }, 1600);
      }).catch(function () {
        if (label) label.textContent = "请手动复制";
        setTimeout(function () { if (label) label.textContent = "复制"; }, 1800);
      });
    });
  });

  /* ---------- 下载按钮像素礼花 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".btn-dl"), function (btn) {
    btn.addEventListener("click", function (e) {
      if (reduceMotion) return;
      var colors = ["#7cc67c", "#f6d56b", "#bfe4ea", "#f6c9ac", "#fffdf4"];
      var x = e.clientX || btn.getBoundingClientRect().left + btn.offsetWidth / 2;
      var y = e.clientY || btn.getBoundingClientRect().top + btn.offsetHeight / 2;
      for (var i = 0; i < 14; i++) {
        var p = document.createElement("span");
        p.className = "dig-particle";
        p.style.position = "fixed";
        p.style.left = x + "px";
        p.style.top = y + "px";
        p.style.width = (6 + Math.floor(Math.random() * 5)) + "px";
        p.style.height = p.style.width;
        p.style.zIndex = "200";
        var ang = Math.random() * Math.PI * 2;
        var dist = 36 + Math.random() * 60;
        p.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(1) + "px");
        p.style.setProperty("--dy", (Math.sin(ang) * dist - 16).toFixed(1) + "px");
        p.style.setProperty("--pc", colors[i % colors.length]);
        document.body.appendChild(p);
        (function (el) { setTimeout(function () { el.remove(); }, 700); })(p);
      }
    });
  });

  /* ---------- 作品放大 ---------- */
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightboxImg");
  var lightboxTitle = document.getElementById("lightboxTitle");
  var lightboxSub = document.getElementById("lightboxSub");
  var lightboxClose = document.getElementById("lightboxClose");

  function openLightbox(card) {
    lightboxImg.src = card.dataset.img;
    lightboxImg.alt = card.dataset.title || "作品大图";
    lightboxTitle.textContent = card.dataset.title || "";
    lightboxSub.textContent = card.dataset.sub || "";
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  }
  function closeLightbox() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  Array.prototype.forEach.call(document.querySelectorAll(".g-card"), function (card) {
    card.addEventListener("click", function () { openLightbox(card); });
  });
  lightboxClose.addEventListener("click", closeLightbox);
  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeLightbox();
      closeNav();
    }
  });

  /* ---------- FAQ 手风琴 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".faq-item"), function (item) {
    var q = item.querySelector(".faq-q");
    var a = item.querySelector(".faq-a");
    q.addEventListener("click", function () {
      var isOpen = item.classList.contains("is-open");
      Array.prototype.forEach.call(document.querySelectorAll(".faq-item"), function (other) {
        other.classList.remove("is-open");
        other.querySelector(".faq-q").setAttribute("aria-expanded", "false");
        other.querySelector(".faq-a").style.maxHeight = "";
      });
      if (!isOpen) {
        item.classList.add("is-open");
        q.setAttribute("aria-expanded", "true");
        a.style.maxHeight = a.scrollHeight + "px";
      }
    });
  });

  /* ---------- 下载大小显示（若元数据可读则更新） ---------- */
  var sizeTargets = [
    ["#sizeWin", "https://37snq2wonyb8byzhh8v.traesite.cn/downloads/MC-Skin-Workshop-Setup.exe"],
    ["#sizeAndroid", "https://37snq2wonyb8byzhh8v.traesite.cn/downloads/MC-Skin-Workshop-Android-arm64.apk"],
    ["#sizeLinux", "https://37snq2wonyb8byzhh8v.traesite.cn/downloads/MC-Skin-Workshop-Linux-x64.tar.gz"]
  ];
  sizeTargets.forEach(function (pair) {
    var el = document.querySelector(pair[0]);
    if (!el || !window.fetch) return;
    fetch(pair[1], { method: "HEAD" }).then(function (r) {
      if (!r.ok) return null;
      var len = Number(r.headers.get("content-length"));
      if (!len || !isFinite(len)) return null;
      var mb = len / (1024 * 1024);
      el.textContent = "约 " + Math.round(mb) + " MB";
    }).catch(function () {});
  });
})();
