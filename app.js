(() => {
  const $ = (id) => document.getElementById(id);

  const els = {
    mapFrame: $("mapFrame"),
    mapStage: $("mapStage"),
    panel: $("panel"),
    overlay: $("overlay"),
    btnOpenPanel: $("btnOpenPanel"),
    btnClosePanel: $("btnClosePanel"),
    btnZoomIn: $("btnZoomIn"),
    btnZoomOut: $("btnZoomOut"),
    btnResetView: $("btnResetView"),
    q: $("q"),
    cat: $("cat"),
    chips: $("chips"),
    standList: $("standList"),
    statVisible: $("statVisible"),
    statTotal: $("statTotal"),
    popup: $("popup"),
    hint: $("hint"),
  };

  // ==========
  // 1) DATA (NO JSON)
  // Replica el estilo del planotest: grandes stands + columna slim a la derecha + bloques chicos abajo.
  // ==========
  const CATEGORIES = [
    "Todas",
    "Bebidas",
    "Alimentos",
    "Banca",
    "Industria",
    "Gobierno",
    "Activaciones"
  ];

  // Helper: crea stand
  const stand = (number, name, category, x, y, w, h, opts={}) => ({
    number: String(number),
    name,
    category,
    // x,y,w,h en % relativo al stage (1400x920)
    x, y, w, h,
    slim: !!opts.slim,
  });

  // “PLANO” (aprox) basado en tu imagen; tú ajustas posiciones/medidas si quieres exactitud visual.
  // Si quieres 200 stands, luego generamos una zona con grid automático.
  const STANDS = [
    // Grandes stands centrales (ejemplo planotest)
    stand(405, "Industria Mexicana", "Industria", 36, 64, 30, 20),
    stand(305, "Coca Cola", "Bebidas", 40, 66, 22, 16),
    stand(705, "Bimbo", "Alimentos", 74, 61, 10, 22),
    stand(3051, "ICA", "Industria", 29, 66, 8, 18),

    stand(415, "BBVA", "Banca", 46, 52, 9, 11),
    stand(317, "Danone", "Alimentos", 38, 52, 7, 10),
    stand(515, "Jose Cuervo", "Bebidas", 56, 52, 10, 10),
    stand(615, "Gobierno", "Gobierno", 70, 50, 8, 12),
    stand(715, "Heineken", "Bebidas", 78, 50, 8, 12),

    stand(525, "MEM", "Industria", 46, 36, 20, 12),
    stand(429, "Zacua", "Industria", 34, 26, 20, 10),
    stand(723, "ANPEC", "Alimentos", 70, 32, 10, 12),
    stand(323, "Nestlé", "Alimentos", 34, 36, 10, 12),

    // Bloque izquierdo (como tu planotest)
    stand(117, "ECOCE", "Gobierno", 18, 44, 10, 14),
    stand(217, "Pepsi", "Bebidas", 28, 44, 10, 12),
    stand(223, "Bayer", "Industria", 26, 38, 10, 8),
    stand(123, "Bebidas", "Bebidas", 18, 38, 6, 6),

    // Columnita de stands pequeños abajo-izq (ejemplo)
    stand(112, "IMSS", "Gobierno", 10, 58, 6, 7),
    stand(113, "Teatro", "Activaciones", 16, 58, 10, 7),
    stand(108, "SAT", "Gobierno", 10, 66, 6, 7),
    stand(109, "Sala Money", "Banca", 16, 66, 10, 7),
    stand(205, "La Rosa", "Alimentos", 22, 76, 10, 8),
    stand(104, "El Pink", "Bebidas", 10, 74, 6, 7),
    stand(105, "ANAM", "Gobierno", 16, 74, 10, 7),

    // Columna derecha slim (como tu planotest: “EXPO COMM X”)
    ...Array.from({length: 12}).map((_,i) => {
      const num = 800 + i;
      return stand(num, `ExpoComm ${num}`, "Industria", 92, 30 + i*5, 6, 4, {slim:true});
    }),
  ];

  // ==========
  // 2) MAP BUILD (CSS)
  // ==========
  let activeStand = null;

  function esc(s){
    return String(s ?? "").replace(/[&<>"']/g, m => ({
      "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"
    }[m]));
  }

  function buildFloor() {
    els.mapStage.innerHTML = "";

    // Base floor
    const floor = document.createElement("div");
    floor.className = "floor";
    els.mapStage.appendChild(floor);

    // Title
    const t = document.createElement("div");
    t.className = "floorTitle";
    t.textContent = "Industria 5.0";
    els.mapStage.appendChild(t);

    // Legend
    const legend = document.createElement("div");
    legend.className = "legend";
    legend.innerHTML = `
      <div class="legendItem"><span class="dot s">S</span> Bebidas</div>
      <div class="legendItem"><span class="dot a">A</span> Alimentos</div>
      <div class="legendItem"><span class="dot t">T</span> Banca</div>
      <div class="legendItem"><span class="dot d">D</span> Industria</div>
      <div class="legendItem"><span class="dot g">G</span> Gobierno</div>
      <div class="legendItem"><span class="dot l">L</span> Activaciones</div>
    `;
    els.mapStage.appendChild(legend);

    // Zones (como tu imagen: conferencias, fast food, taller)
    addZone("CONFERENCIAS", 5, 10, 22, 28);
    addZone("ÁREA FAST FOOD", 40, 6, 22, 14);
    addZone("TALLER", 72, 10, 18, 20);
    addZone("REGISTRO", 16, 86, 26, 7);
    addZone("ENTRADA | SALIDA", 46, 88, 30, 6);

    // Stands
    STANDS.forEach(s => addStandNode(s));
  }

  function addZone(label, x, y, w, h){
    const z = document.createElement("div");
    z.className = "zoneBox";
    z.style.left = `${x}%`;
    z.style.top = `${y}%`;
    z.style.width = `${w}%`;
    z.style.height = `${h}%`;
    z.innerHTML = `<div class="zoneLabel">${esc(label)}</div>`;
    els.mapStage.appendChild(z);
  }

  function addStandNode(s){
    const el = document.createElement("div");
    el.className = "stand" + (s.slim ? " slim":"");
    el.dataset.stand = s.number;
    el.dataset.category = s.category;

    el.style.left = `${s.x}%`;
    el.style.top  = `${s.y}%`;
    el.style.width= `${s.w}%`;
    el.style.height=`${s.h}%`;

    el.innerHTML = `<div class="num">${esc(s.number)}</div>`;
    el.addEventListener("click", (ev) => {
      ev.stopPropagation();
      selectStand(s.number);
    });

    els.mapStage.appendChild(el);
  }

  // ==========
  // 3) PANEL (filters)
  // ==========
  function initPanel(){
    // categories dropdown
    const cats = Array.from(new Set(STANDS.map(s=>s.category))).sort((a,b)=>a.localeCompare(b,"es"));
    els.cat.innerHTML = `<option value="all">Todas</option>` + cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join("");

    // chips
    els.chips.innerHTML = "";
    const allChip = chip("Todas", "all", true);
    els.chips.appendChild(allChip);
    cats.forEach(c => els.chips.appendChild(chip(c, c, false)));

    // stats
    els.statTotal.textContent = String(STANDS.length);

    // events
    els.q.addEventListener("input", applyFilters);
    els.cat.addEventListener("change", () => {
      syncChips(els.cat.value);
      applyFilters();
    });

    applyFilters();
  }

  function chip(label, value, active){
    const b = document.createElement("button");
    b.type="button";
    b.className = "chip" + (active ? " active":"");
    b.textContent = label;
    b.addEventListener("click", () => {
      els.cat.value = value;
      syncChips(value);
      applyFilters();
    });
    return b;
  }

  function syncChips(value){
    document.querySelectorAll(".chip").forEach(ch => {
      const v = (ch.textContent === "Todas") ? "all" : ch.textContent;
      ch.classList.toggle("active", v === value);
    });
  }

  function applyFilters(){
    const q = (els.q.value || "").trim().toLowerCase();
    const c = els.cat.value;

    const filtered = STANDS.filter(s => {
      const okCat = (c === "all") || (s.category === c);
      if (!okCat) return false;
      if (!q) return true;
      const hay = `${s.number} ${s.name} ${s.category}`.toLowerCase();
      return hay.includes(q);
    });

    renderStandList(filtered);
    els.statVisible.textContent = String(filtered.length);
  }

  function renderStandList(list){
    els.standList.innerHTML = "";

    list.forEach(s => {
      const item = document.createElement("div");
      item.className = "standItem" + (String(activeStand)===String(s.number) ? " active":"");
      item.dataset.stand = s.number;
      item.innerHTML = `
        <div class="bigNum">${esc(s.number)}</div>
        <div class="sub">${esc(s.name)} • ${esc(s.category)}</div>
      `;
      item.addEventListener("click", () => selectStand(s.number));
      els.standList.appendChild(item);
    });
  }

  // ==========
  // 4) SELECT / HIGHLIGHT + POPUP
  // ==========
  function clearActive(){
    document.querySelectorAll(".stand.active").forEach(el => el.classList.remove("active"));
    document.querySelectorAll(".standItem.active").forEach(el => el.classList.remove("active"));
    const pin = els.mapStage.querySelector(".pin");
    if (pin) pin.remove();
    hidePopup();
    activeStand = null;
  }

  function selectStand(standNum){
    const s = STANDS.find(x => x.number === String(standNum));
    if (!s) return;

    clearActive();
    activeStand = s.number;

    const standEl = els.mapStage.querySelector(`.stand[data-stand="${CSS.escape(s.number)}"]`);
    if (!standEl) return;

    standEl.classList.add("active");

    // list highlight
    const item = els.standList.querySelector(`.standItem[data-stand="${CSS.escape(s.number)}"]`);
    if (item) item.classList.add("active");

    // pin position (top center of stand)
    const pin = document.createElement("div");
    pin.className = "pin";
    els.mapStage.appendChild(pin);

    const r = standEl.getBoundingClientRect();
    const stageR = els.mapStage.getBoundingClientRect();

    // pin inside stage coordinates
    const pinLeft = (r.left - stageR.left) + r.width/2 - 8;
    const pinTop  = (r.top - stageR.top) - 10;

    pin.style.left = `${pinLeft}px`;
    pin.style.top  = `${pinTop}px`;

    // center view to stand
    centerOnElement(standEl);

    // popup
    showPopupAt(standEl, s);
  }

  function showPopupAt(standEl, s){
    const pr = standEl.getBoundingClientRect();
    const popup = els.popup;

    popup.innerHTML = `
      <div class="row">
        <div>
          <div class="title">${esc(s.name)}</div>
          <div class="meta">${esc(s.category)} • Stand ${esc(s.number)}</div>
        </div>
        <div class="pillBox">${esc(s.number)}</div>
      </div>
      <div class="btns">
        <a class="btnGold" href="#" onclick="return false;">Ver info</a>
        <a class="btnDark" href="./ar.html?stand=${encodeURIComponent(s.number)}" target="_blank" rel="noreferrer">AR</a>
      </div>
    `;

    popup.hidden = false;

    // position popup near stand (screen-fixed)
    // place above-right
    const x = Math.min(window.innerWidth - 340, pr.right + 14);
    const y = Math.max(90, pr.top - 10);
    popup.style.left = `${x}px`;
    popup.style.top  = `${y}px`;

    // click outside closes popup (but not selection)
    window.addEventListener("click", onWindowClickForPopup, { once:true });
    function onWindowClickForPopup(e){
      // if click inside popup, keep it open
      if (popup.contains(e.target)) {
        window.addEventListener("click", onWindowClickForPopup, { once:true });
        return;
      }
      hidePopup();
    }
  }

  function hidePopup(){
    els.popup.hidden = true;
  }

  // ==========
  // 5) PAN / ZOOM (drag)
  // ==========
  let scale = 1;
  let panX = 0;
  let panY = 0;

  let isDragging = false;
  let startX = 0, startY = 0;
  let startPanX = 0, startPanY = 0;

  function applyTransform(){
    els.mapStage.style.transform =
      `translate(-50%,-50%) translate3d(${panX}px,${panY}px,0) scale(${scale})`;
  }

  function clampScale(v){
    return Math.max(0.6, Math.min(2.2, v));
  }

  function zoom(delta){
    scale = clampScale(scale + delta);
    applyTransform();
    // reposition popup if visible
    if (!els.popup.hidden && activeStand) {
      const el = els.mapStage.querySelector(`.stand[data-stand="${CSS.escape(activeStand)}"]`);
      const s = STANDS.find(x => x.number === activeStand);
      if (el && s) showPopupAt(el, s);
    }
  }

  function resetView(){
    scale = 1;
    panX = 0;
    panY = 0;
    applyTransform();
  }

  function centerOnElement(el){
    const frame = els.mapFrame.getBoundingClientRect();
    const r = el.getBoundingClientRect();

    // difference between element center and frame center
    const dx = (frame.left + frame.width/2) - (r.left + r.width/2);
    const dy = (frame.top + frame.height/2) - (r.top + r.height/2);

    // translate pan by that amount (because stage is transformed)
    panX += dx;
    panY += dy;
    applyTransform();
  }

  function initPan(){
    els.mapFrame.addEventListener("mousedown", (e) => {
      // if clicking on panel overlay etc ignore
      if (els.panel.classList.contains("open") && els.panel.contains(e.target)) return;

      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      startPanX = panX;
      startPanY = panY;
      els.mapFrame.style.cursor = "grabbing";
    });

    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      panX = startPanX + dx;
      panY = startPanY + dy;
      applyTransform();
    });

    window.addEventListener("mouseup", () => {
      isDragging = false;
      els.mapFrame.style.cursor = "default";
      if (!els.popup.hidden && activeStand) {
        const el = els.mapStage.querySelector(`.stand[data-stand="${CSS.escape(activeStand)}"]`);
        const s = STANDS.find(x => x.number === activeStand);
        if (el && s) showPopupAt(el, s);
      }
    });

    // wheel zoom
    els.mapFrame.addEventListener("wheel", (e) => {
      e.preventDefault();
      zoom(e.deltaY > 0 ? -0.08 : 0.08);
    }, { passive:false });
  }

  // ==========
  // 6) PANEL open/close (fix “se cierra solo”)
  // ==========
  function openPanel(){
    els.panel.classList.add("open");
    els.panel.setAttribute("aria-hidden", "false");
    els.overlay.hidden = false;
  }

  function closePanel(){
    els.panel.classList.remove("open");
    els.panel.setAttribute("aria-hidden", "true");
    els.overlay.hidden = true;
  }

  function wireUI(){
    els.btnOpenPanel.addEventListener("click", (e) => { e.stopPropagation(); openPanel(); });
    els.btnClosePanel.addEventListener("click", (e) => { e.stopPropagation(); closePanel(); });
    els.overlay.addEventListener("click", closePanel);

    els.btnZoomIn.addEventListener("click", () => zoom(0.12));
    els.btnZoomOut.addEventListener("click", () => zoom(-0.12));
    els.btnResetView.addEventListener("click", () => {
      resetView();
      // NO borro selección, solo reseteo vista
      if (!els.popup.hidden && activeStand) {
        const el = els.mapStage.querySelector(`.stand[data-stand="${CSS.escape(activeStand)}"]`);
        const s = STANDS.find(x => x.number === activeStand);
        if (el && s) showPopupAt(el, s);
      }
    });

    // click empty on stage: close popup only (no “romper” panel)
    els.mapStage.addEventListener("click", (e) => {
      if (e.target.classList.contains("stand") || e.target.closest(".stand")) return;
      hidePopup();
    });
  }

  // ==========
  // BOOT
  // ==========
  buildFloor();
  initPanel();
  initPan();
  wireUI();
  applyTransform();

  // Panel abierto por defecto en desktop: opcional
  // openPanel();

})();
