// Prevención interactiva. Todo el contenido de salud sale de data/recomendaciones.json.
// Única excepción: el número 106 del SAMU, que ya figura en la franja de emergencia del sitio.
const app = document.getElementById("p-app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const urlOk = u => { try { const p = new URL(u); return /^https?:$/.test(p.protocol) ? p.href : ""; } catch { return ""; } };
const slug = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const arr = x => Array.isArray(x) ? x : [];
const SITIO = "https://unimauro.github.io/dengue-peru/", CLAVE = "dengue-lista-semanal", SEMANA = 7 * 864e5;
const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];

const zancudo = `<svg class="pv-z" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><g fill="none" stroke="#2b1236" stroke-width="1.8" stroke-linecap="round"><path d="M16 23 8 33M19 25l-3 11M23 25l5 10M25 22l8 8M11 17 4 13"/></g><ellipse cx="15" cy="11" rx="4" ry="9" transform="rotate(-28 15 11)" fill="#cfe4ff" stroke="#2b1236"/><ellipse cx="26" cy="11" rx="4" ry="9" transform="rotate(28 26 11)" fill="#cfe4ff" stroke="#2b1236"/><ellipse cx="23" cy="21" rx="10" ry="4.5" transform="rotate(14 23 21)" fill="#4a2358" stroke="#2b1236"/><path d="m21 17-2 7m7-6-2 8m6-5-2 6" stroke="#fff" stroke-width="1.6"/><circle cx="13" cy="18" r="4" fill="#2b1236"/></svg>`;

// Puntos de la casa: cada uno apunta a un ítem de `criaderos` (por texto). x, y en el sistema 400×480.
const PUNTOS = [
  ["tanque", "Tanque del techo", /tanque/i, 325, 66],
  ["balde", "Balde del baño", /balde/i, 205, 208],
  ["florero", "Florero de la sala", /florero/i, 310, 196],
  ["refri", "Refrigeradora de la cocina", /refrigeradora/i, 350, 330],
  ["cilindro", "Cilindro del patio", /cilindro/i, 60, 292],
  ["bebedero", "Bebedero de la mascota", /bebedero/i, 48, 428],
  ["llantas", "Llantas y botellas del jardín", /llanta/i, 150, 422],
  ["envases", "Envases a la lluvia", /envase/i, 252, 428],
  ["planta", "Planta acuática y macetas", /planta/i, 350, 420]
];

const agua = "#4aa8d8";
function casa() {
  const mal = s => `<g class="pv-mal">${s}</g>`, bien = s => `<g class="pv-bien">${s}</g>`;
  const o = (id, s) => `<g data-obj="${id}">${s}</g>`;
  return `<svg class="pv-casa" viewBox="0 0 400 480" aria-hidden="true" focusable="false">
<rect width="400" height="480" fill="var(--pv-cielo)"/><circle cx="60" cy="58" r="28" fill="#f9c74f"/>
<path d="M0 250 70 170l60 60 80-110 90 120 100-90v260H0z" fill="var(--pv-cerro)"/>
<rect y="372" width="400" height="108" fill="var(--pv-pasto)"/><rect y="372" width="126" height="26" fill="#c9b89a"/>
<rect y="262" width="112" height="112" fill="#b96f4a"/><path d="M0 290h112M0 318h112M0 346h112M28 262v28M84 262v28M56 290v28M28 318v28M84 318v28M56 346v28" stroke="#8d4f33" stroke-width="2"/>
<rect x="112" y="122" width="280" height="252" fill="#f3a65a" stroke="#6b3a1e" stroke-width="3"/>
<path d="M106 112h292v14H106z" fill="#8d4f33"/><path d="M128 112V86m4 26V92m228 20V88m4 24V94" stroke="#777" stroke-width="3"/>
<rect x="124" y="136" width="118" height="108" fill="#bfe3e6"/><path d="M124 166h118M124 196h118M153 136v108M182 136v108M212 136v108" stroke="#9accd0"/>
<rect x="250" y="136" width="132" height="108" fill="#fbe3a6"/><rect x="124" y="252" width="258" height="122" fill="#f7cdb6"/>
<path d="M124 244h118v5H124zM250 244h132v5H250z" fill="#8d4f33"/>
<rect x="270" y="148" width="40" height="30" fill="#9ed0f5" stroke="#6b3a1e" stroke-width="3"/><path d="M290 148v30" stroke="#6b3a1e" stroke-width="2"/>
<path d="M134 214h34c0 14-7 18-12 18v12h-14v-12c-5 0-8-8-8-18z" fill="#fff" stroke="#7a8d91"/><rect x="130" y="186" width="14" height="30" rx="3" fill="#fff" stroke="#7a8d91"/>
<path d="M150 150v14h14" fill="none" stroke="#7a8d91" stroke-width="4"/>
<rect x="136" y="300" width="50" height="74" fill="#8b1e3f"/><circle cx="178" cy="340" r="3" fill="#f9c74f"/>
<rect x="204" y="318" width="90" height="56" fill="#b7794e"/><path d="M200 312h98v8h-98z" fill="#6b3a1e"/><path d="M249 320v54" stroke="#6b3a1e"/><ellipse cx="232" cy="306" rx="18" ry="7" fill="#888"/><rect x="216" y="292" width="32" height="14" fill="#a7a7a7"/>
<g class="pv-rot"><text x="128" y="148">Baño</text><text x="338" y="148">Sala</text><text x="204" y="270">Cocina</text><text x="8" y="280">Patio</text><text x="170" y="388">Jardín</text><text x="210" y="106">Techo</text></g>
${o("tanque", `<path d="M296 64h58l-5 48h-48z" fill="#3c6e9f" stroke="#1f3c5b" stroke-width="2"/><path d="M299 84h52" stroke="#1f3c5b"/>${mal(`<ellipse cx="325" cy="64" rx="29" ry="7" fill="${agua}" stroke="#1f3c5b" stroke-width="2"/>`)}${bien(`<path d="M292 66q33-26 66 0z" fill="#1f3c5b"/><rect x="319" y="46" width="12" height="7" fill="#1f3c5b"/>`)}`)}
${o("balde", `<path d="M184 208h42l-6 35h-30z" fill="#e0527d" stroke="#82274a" stroke-width="2"/>${mal(`<ellipse cx="205" cy="208" rx="21" ry="5" fill="${agua}" stroke="#82274a"/>`)}${bien(`<path d="M180 202h50v7h-50z" fill="#82274a"/><rect x="200" y="196" width="10" height="6" fill="#82274a"/>`)}`)}
${o("florero", `<path d="M280 224h62v5h-62zM288 229v15M334 229v15" stroke="#6b3a1e" stroke-width="3" fill="#6b3a1e"/><path d="M302 196c-6-10 22-10 16 0l5 28h-26z" fill="#d7efff" stroke="#3a6d8c" stroke-width="2"/>${mal(`<path d="M301 206h18l4 18h-26z" fill="${agua}"/>`)}${bien(`<path d="M301 206h18l4 18h-26z" fill="#d9a860"/>`)}<path d="M310 194v-18M310 190l-11-12M310 190l12-11" stroke="#2f7d4f" stroke-width="3"/><circle cx="310" cy="174" r="6" fill="#e0527d"/><circle cx="298" cy="177" r="5" fill="#f9c74f"/><circle cx="323" cy="178" r="5" fill="#e0527d"/>`)}
${o("refri", `<rect x="322" y="268" width="52" height="92" rx="5" fill="#eef3f6" stroke="#5d6d78" stroke-width="2"/><path d="M322 300h52M330 280v12M330 308v20" stroke="#5d6d78" stroke-width="3"/><rect x="316" y="362" width="64" height="9" fill="#5d6d78"/>${mal(`<rect x="318" y="359" width="60" height="7" fill="${agua}"/>`)}${bien(`<path d="m384 356 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/>`)}`)}
${o("cilindro", `<rect x="34" y="292" width="52" height="84" fill="#2f7d8c" stroke="#174650" stroke-width="2"/><path d="M34 318h52M34 348h52" stroke="#174650" stroke-width="3"/>${mal(`<ellipse cx="60" cy="292" rx="26" ry="7" fill="${agua}" stroke="#174650" stroke-width="2"/>`)}${bien(`<path d="M29 284h62v9H29z" fill="#174650"/>`)}`)}
${o("bebedero", `<path d="M18 434h60l-7 18H25z" fill="#d94f30" stroke="#7d2411" stroke-width="2"/>${mal(`<ellipse cx="48" cy="434" rx="30" ry="6" fill="#7c9a4a" stroke="#7d2411"/>`)}${bien(`<ellipse cx="48" cy="434" rx="30" ry="6" fill="#f5b7a6" stroke="#7d2411"/><path d="m86 424 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff"/>`)}`)}
${o("llantas", mal(`<g fill="#2d2d33"><ellipse cx="136" cy="446" rx="32" ry="14"/><ellipse cx="148" cy="430" rx="30" ry="13"/></g><ellipse cx="148" cy="429" rx="17" ry="6" fill="${agua}"/><path d="M186 456v-22l3-6v-8h8v8l3 6v22z" fill="#4f9d69" stroke="#25583a"/>`) + bien(`<path d="M126 460c-8-30 6-38 22-38s30 8 22 38z" fill="#3b3b46"/><path d="m140 424 8-12 8 12z" fill="#3b3b46"/><path d="M138 424h20" stroke="#f9c74f" stroke-width="3"/>`))}
${o("envases", mal(`<path d="M226 434h26l-4 26h-18z" fill="#f28c38" stroke="#7a3e0c"/><ellipse cx="239" cy="434" rx="13" ry="4" fill="${agua}"/><path d="M258 438h24l-3 22h-18z" fill="#9b5de5" stroke="#4a2580"/><ellipse cx="270" cy="438" rx="12" ry="4" fill="${agua}"/>`) + bien(`<path d="M230 434h18l4 26h-26z" fill="#f28c38" stroke="#7a3e0c"/><path d="M261 438h18l3 22h-24z" fill="#9b5de5" stroke="#4a2580"/>`))}
${o("planta", `<path d="M324 430h52l-7 30h-38z" fill="#b5532d" stroke="#5f2611" stroke-width="2"/>${mal(`<ellipse cx="350" cy="430" rx="26" ry="6" fill="${agua}" stroke="#5f2611"/>`)}${bien(`<ellipse cx="350" cy="430" rx="26" ry="6" fill="#d9a860" stroke="#5f2611"/>`)}<path d="M350 430c-2-20-18-26-24-24 4 14 14 20 24 24zm0 0c2-24 18-30 26-27-4 16-14 23-26 27z" fill="#2f7d4f"/><path d="M302 440h22l-3 20h-16z" fill="#c96a40"/><path d="M313 440v-18m0 8-8-8m8 8 7-8" stroke="#2f7d4f" stroke-width="3" fill="none"/>`)}
</svg>`;
}

function iniciar(R) {
  const fuentes = arr(R.fuentes), porId = new Map(fuentes.map((f, i) => [f.id, { ...f, n: i + 1 }]));
  const usadas = new Set();
  const ref = ids => [].concat(ids ?? []).map(id => {
    const f = porId.get(id); if (!f) return "";
    usadas.add(id);
    const u = urlOk(f.url), t = `Fuente ${f.n}: ${f.institucion}, ${f.titulo}`;
    return u ? ` <a class="pv-ref" href="${esc(u)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t)} (se abre en otra pestaña)" title="${esc(t)}">[${f.n}]</a>` : ` <span class="pv-ref" title="${esc(t)}">[${f.n}]</span>`;
  }).join("");
  const criaderos = arr(R.criaderos), mitos = arr(R.mitos), grupos = arr(R.grupos), signos = arr(R.signos_alarma), hacer = arr(R.que_hacer);
  const aviso = esc(R.aviso), avisoHtml = `<p class="pv-aviso">${aviso}</p>`;
  const tel113 = arr(R.telefonos).find(t => String(t.numero).trim() === "113");
  const momento = re => hacer.find(h => re.test(h.momento));
  const pasos = h => h ? `<ul>${arr(h.pasos).map(p => `<li>${esc(p)}</li>`).join("")}</ul><p class="pv-fuente">Fuente${ref(h.fuente_id)}</p>` : "";
  const puntos = PUNTOS.map(([id, nombre, re, x, y]) => ({ id, nombre, x, y, c: criaderos.find(c => re.test(c.objeto)) })).filter(p => p.c);
  const frec = c => /no indicada/i.test(c.frecuencia || "no indicada") ? "La fuente no indica cada cuánto." : `Frecuencia: ${c.frecuencia.toLowerCase()}.`;
  const semanal = arr(grupos.find(g => g.id === "familia")?.acciones).find(a => /semana/i.test(a.texto));
  const emergencia = `<p class="pv-ya">Ve ya a un establecimiento de salud</p><p>Con un solo signo de alarma, no esperes.</p><p class="pv-tels"><a class="pv-tel" href="tel:106">SAMU 106</a><a class="pv-tel" href="tel:113">Línea 113</a>${tel113 ? ref(tel113.fuente_id) : ""}</p>`;

  const etapas = [
    ["fiebre", "Fiebre", momento(/tienes fiebre/i), ""],
    ["critica", "Fase crítica", momento(/despu[eé]s de la fiebre/i), ""],
    ["recuperacion", "Recuperación", momento(/signos de alarma/i), "Nuestras fuentes no dan pasos propios de esta etapa. Lo que sí dicen sobre los signos de alarma:"]
  ];
  const secciones = [["casa", "Casa segura"], ["lista", "Lista semanal"], ["etapas", "Etapas"], ["mitos", "Mito o verdad"], ["roles", "Según tu rol"], ["cartel", "Cartel"]];

  app.classList.add("pv");
  app.innerHTML = `${avisoHtml}
<nav class="pv-nav" aria-label="Actividades de prevención">${secciones.map(([i, t]) => `<a href="#pv-${i}">${t}</a>`).join("")}</nav>

<div class="pv-bloque pv-c1" id="pv-casa"><h3>Casa segura</h3><p>Toca cada zancudo para practicar. Hay ${puntos.length} lugares donde puede criarse.</p>
<div class="pv-dos"><div class="pv-escena" role="group" aria-label="Casa con lugares donde se cría el zancudo">${casa()}${puntos.map(p => `<button type="button" class="pv-punto" data-p="${p.id}" aria-pressed="false" aria-label="${esc(p.nombre)}: ${esc(p.c.accion)}. Marcar como resuelto" style="left:${p.x / 4}%;top:${p.y / 4.8}%">${zancudo}<span class="pv-ok" aria-hidden="true">✓</span></button>`).join("")}</div>
<div><div class="pv-puntaje"><b id="pv-pts">0</b><span>de ${puntos.length} resueltos</span></div><div class="pv-barra" role="progressbar" id="pv-pbar" aria-label="Lugares resueltos" aria-valuemin="0" aria-valuemax="${puntos.length}" aria-valuenow="0"><i></i></div>
<div class="pv-detalle" id="pv-det" aria-live="polite"><p>Elige un punto de la casa.</p></div><button type="button" class="pv-btn" id="pv-otra">Empezar de nuevo</button></div></div></div>

<div class="pv-bloque pv-c2" id="pv-lista"><h3>Mi lista semanal</h3>${semanal ? `<p>${esc(semanal.texto)}${ref(semanal.fuente_id)}</p>` : ""}
<div class="pv-barra" role="progressbar" id="pv-lbar" aria-label="Avance de la semana" aria-valuemin="0" aria-valuemax="${criaderos.length}" aria-valuenow="0"><i></i></div><p id="pv-lmsg" class="pv-fuerte" role="status"></p>
<ul class="pv-checks">${criaderos.map(c => `<li><label><input type="checkbox" data-c="${esc(slug(c.objeto))}"><span><b>${esc(c.objeto)}</b><br>${esc(c.accion)}. <small>${esc(frec(c))}</small></span></label>${ref(c.fuente_id)}</li>`).join("")}</ul>
<p class="pv-honesto">Hacer la lista reduce criaderos. No garantiza que no te enfermes.</p><p class="pv-mini" id="pv-guardado"></p>
<div class="pv-acc"><a class="pv-btn pv-lleno" id="pv-wa" target="_blank" rel="noopener noreferrer" href="#">Compartir por WhatsApp</a><button type="button" class="pv-btn" id="pv-ics">Bajar recordatorio semanal</button><button type="button" class="pv-btn" id="pv-cero">Reiniciar lista</button></div></div>

<div class="pv-bloque pv-c3" id="pv-etapas"><h3>¿En qué etapa estoy?</h3><p>Es una guía para leer. <b>No es un diagnóstico</b> ni decide qué tan grave estás.</p>
<div class="pv-linea" role="group" aria-label="Etapas del dengue">${etapas.map((e, i) => `<button type="button" data-e="${i}" aria-pressed="${!i}" aria-controls="pv-etapa"><i aria-hidden="true">${i + 1}</i>${e[1]}</button>`).join("")}</div><div class="pv-detalle" id="pv-etapa" aria-live="polite"></div>
<fieldset class="pv-signos"><legend>¿Hay algún signo de alarma?</legend>${signos.map((s, i) => `<div class="pv-signo"><label><input type="checkbox" data-s="${i}"><span>${esc(s.texto)}</span></label>${ref(s.fuente_id)}</div>`).join("")}</fieldset>
<div id="pv-alarma" role="alert"></div><p class="pv-mini">No marcar ninguno no significa que estés bien. Lo que marcas no se guarda. ${avisoTxt()}</p></div>

<div class="pv-bloque pv-c4" id="pv-mitos"><h3>¿Mito o verdad?</h3><p>Responde y mira qué dice la fuente. <span id="pv-mpts" role="status"></span></p><div class="pv-grilla">${mitos.map((m, i) => `<article class="pv-mito" data-m="${i}"><h4>«${esc(m.mito)}»</h4><div class="pv-acc"><button type="button" class="pv-btn" data-r="mito" aria-pressed="false">Mito</button><button type="button" class="pv-btn" data-r="verdad" aria-pressed="false">Verdad</button></div><div aria-live="polite"></div></article>`).join("")}</div></div>

<div class="pv-bloque pv-c1" id="pv-roles"><h3>¿Qué puedo hacer según mi rol?</h3><div class="pv-chips" role="group" aria-label="Filtrar por rol"><button type="button" data-g="" aria-pressed="true">Todos</button>${grupos.map(g => `<button type="button" data-g="${esc(g.id)}" aria-pressed="false">${esc(g.titulo)}</button>`).join("")}</div>
<label class="pv-sel">Evidencia <select id="pv-ev"><option value="">Toda</option>${[...new Set(grupos.flatMap(g => arr(g.acciones).map(a => a.evidencia)))].filter(Boolean).map(e => `<option value="${esc(e)}">${esc(e)}</option>`).join("")}</select></label>
<p class="pv-mini" id="pv-gn" role="status"></p><div class="pv-grilla">${grupos.map((g, i) => `<article class="pv-rol pv-r${i % 4}" data-g="${esc(g.id)}"><h4>${esc(g.titulo)}</h4><ul>${arr(g.acciones).map(a => `<li data-ev="${esc(a.evidencia)}">${esc(a.texto)} <span class="pv-ev">evidencia: ${esc(a.evidencia)}</span>${ref(a.fuente_id)}</li>`).join("")}</ul></article>`).join("")}</div></div>

<div class="pv-bloque pv-c3" id="pv-cartel"><h3>Cartel para imprimir o compartir</h3><p>Signos de alarma, en una imagen de 1080 × 1350.</p><div class="pv-previa" id="pv-previa"></div><div class="pv-acc"><button type="button" class="pv-btn pv-lleno" id="pv-png">Descargar PNG</button><button type="button" class="pv-btn" id="pv-imp">Imprimir</button></div><p class="pv-mini" id="pv-cmsg" role="status"></p></div>
${avisoHtml}<details class="pv-fuentes"><summary>Fuentes de esta sección</summary><ol></ol></details>`;
  function avisoTxt() { return aviso; }

  // 1. Casa
  const hechos = new Set();
  const barra = (id, n, t) => { const b = $(id); b.setAttribute("aria-valuenow", n); b.firstElementChild.style.width = (t ? n / t * 100 : 0) + "%"; };
  function pintaCasa(p) {
    for (const q of puntos) { const on = hechos.has(q.id); $(`.pv-punto[data-p="${q.id}"]`).setAttribute("aria-pressed", on); $(`[data-obj="${q.id}"]`).classList.toggle("ok", on); }
    $("#pv-pts").textContent = hechos.size; barra("#pv-pbar", hechos.size, puntos.length);
    $("#pv-det").innerHTML = p ? `<p class="pv-estado">${hechos.has(p.id) ? "Resuelto" : "Pendiente"}</p><h4>${esc(p.nombre)}</h4><p><b>${esc(p.c.objeto)}:</b> ${esc(p.c.accion)}. ${esc(frec(p.c))}${ref(p.c.fuente_id)}</p>${hechos.size === puntos.length ? `<p class="pv-fuerte">¡Casa completa! Ahora hazlo en la tuya con la lista semanal.</p>` : ""}` : "<p>Elige un punto de la casa.</p>";
  }
  const tocar = id => { const p = puntos.find(q => q.id === id); if (!p) return; hechos.has(id) ? hechos.delete(id) : hechos.add(id); pintaCasa(p); };
  $(".pv-escena").addEventListener("click", e => { const b = e.target.closest("[data-p],[data-obj]"); if (b) tocar(b.dataset.p || b.dataset.obj); });
  $("#pv-otra").addEventListener("click", () => { hechos.clear(); pintaCasa(); });

  // 2. Lista semanal
  const ids = criaderos.map(c => slug(c.objeto));
  let guarda = true, est = { inicio: 0, hechos: [] };
  const vence = () => { const d = Date.now() - est.inicio; if (est.inicio && (d >= SEMANA || d < 0)) { est = { inicio: 0, hechos: [] }; graba(); return true; } return false; };
  function graba() { try { est.inicio ? localStorage.setItem(CLAVE, JSON.stringify(est)) : localStorage.removeItem(CLAVE); } catch { guarda = false; } }
  try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g && Number.isFinite(g.inicio)) est = { inicio: g.inicio, hechos: [...new Set(arr(g.hechos))].filter(h => ids.includes(h)) }; } catch { /* sin datos previos */ }
  function pintaLista() {
    const n = est.hechos.length, t = ids.length;
    for (const c of $$("[data-c]")) c.checked = est.hechos.includes(c.dataset.c);
    barra("#pv-lbar", n, t);
    $("#pv-lmsg").textContent = !n ? `0 de ${t}: aún no empiezas esta semana.` : n < t ? `${n} de ${t} listos esta semana.` : `${n} de ${t}: lista completa. Toca repetirla la próxima semana.`;
    $("#pv-guardado").textContent = !guarda ? "Tu navegador no permite guardar: la lista se perderá al cerrar." : est.inicio ? `Se guarda en este dispositivo y se reinicia el ${new Date(est.inicio + SEMANA).toLocaleDateString("es-PE", { weekday: "long", day: "numeric", month: "long" })}.` : "Se guarda solo en este dispositivo y se reinicia a los 7 días de tu primera marca.";
    $("#pv-wa").href = "https://wa.me/?text=" + encodeURIComponent(`Mi lista semanal contra los criaderos de zancudos: ${n} de ${t}.\n${criaderos.map((c, i) => `${est.hechos.includes(ids[i]) ? "[x]" : "[ ]"} ${c.objeto}: ${c.accion}`).join("\n")}\nReduce criaderos, no garantiza no enfermar.\n${R.aviso || ""}\n${SITIO}`);
  }
  $(".pv-checks").addEventListener("change", e => {
    const id = e.target.dataset.c; if (!id) return;
    const on = e.target.checked; vence();
    est.hechos = est.hechos.filter(h => h !== id); if (on) est.hechos.push(id);
    if (!est.hechos.length) est.inicio = 0; else if (!est.inicio) est.inicio = Date.now();
    graba(); pintaLista();
  });
  $("#pv-cero").addEventListener("click", () => { est = { inicio: 0, hechos: [] }; graba(); pintaLista(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && vence()) pintaLista(); });
  addEventListener("storage", e => { if (e.key !== CLAVE) return; try { const g = JSON.parse(e.newValue); est = g && Number.isFinite(g.inicio) ? { inicio: g.inicio, hechos: arr(g.hechos).filter(h => ids.includes(h)) } : { inicio: 0, hechos: [] }; pintaLista(); } catch { /* se ignora */ } });

  function bajar(blob, nombre) { const u = URL.createObjectURL(blob), a = document.createElement("a"); a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  function ics() {
    const z = n => String(n).padStart(2, "0"), d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
    const t = s => String(s).replace(/[\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
    const pliega = l => { let out = "", n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out += "\r\n "; n = 1; } out += ch; n += b; } return out; };
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//dengue-peru//lista semanal//ES", "BEGIN:VEVENT", `UID:lista-${Date.now()}@unimauro.github.io`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}T090000`, "DURATION:PT30M", "RRULE:FREQ=WEEKLY", "SUMMARY:" + t("Lista semanal: eliminar criaderos de zancudos"), "DESCRIPTION:" + t(criaderos.map(c => `- ${c.objeto}: ${c.accion}`).join("\n") + "\nReduce criaderos, no garantiza no enfermar.\n" + (R.aviso || "")), "URL:" + SITIO, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + t("Lista semanal contra criaderos"), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(pliega).join("\r\n");
  }
  $("#pv-ics").addEventListener("click", () => bajar(new Blob([ics()], { type: "text/calendar;charset=utf-8" }), "lista-semanal-dengue.ics"));
  vence(); pintaLista();

  // 3. Etapas y signos
  function etapa(i) {
    const [, t, h, nota] = etapas[i];
    $$("[data-e]").forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    $("#pv-etapa").innerHTML = `<h4>${t}</h4>${nota ? `<p>${nota}</p>` : h ? `<p class="pv-estado">${esc(h.momento)}</p>` : ""}${pasos(h)}`;
  }
  $(".pv-linea").addEventListener("click", e => { const b = e.target.closest("[data-e]"); if (b) etapa(+b.dataset.e); });
  etapa(0);
  let alarma = false;
  $(".pv-signos").addEventListener("change", () => {
    const hay = $$("[data-s]").some(c => c.checked); if (hay === alarma) return;
    alarma = hay; $("#pv-alarma").innerHTML = hay ? emergencia : "";
  });

  // 4. Mitos
  const resp = new Map();
  $("#pv-mitos").addEventListener("click", e => {
    const b = e.target.closest("[data-r]"); if (!b) return;
    const a = b.closest("[data-m]"), m = mitos[+a.dataset.m], bien = b.dataset.r === "mito";
    resp.set(a.dataset.m, bien);
    a.querySelectorAll("[data-r]").forEach(x => x.setAttribute("aria-pressed", x === b));
    a.classList.add("lista");
    a.lastElementChild.innerHTML = `<p class="pv-estado">${bien ? "Acertaste: es un mito." : "Es un mito."}</p><p>${esc(m.realidad)}${ref(m.fuente_id)}</p>`;
    $("#pv-mpts").textContent = `Aciertos: ${[...resp.values()].filter(Boolean).length} de ${resp.size} respondidas.`;
  });

  // 5. Roles
  let rol = "";
  function filtra() {
    const ev = $("#pv-ev").value; let n = 0;
    for (const a of $$(".pv-rol")) {
      let v = 0;
      for (const li of a.querySelectorAll("li")) { li.hidden = !!ev && li.dataset.ev !== ev; if (!li.hidden) v++; }
      a.hidden = !v || (!!rol && a.dataset.g !== rol); if (!a.hidden) n += v;
    }
    $("#pv-gn").textContent = n ? `${n} ${n === 1 ? "acción" : "acciones"}.` : "No hay acciones con ese filtro.";
  }
  $(".pv-chips").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; rol = b.dataset.g; $$(".pv-chips button").forEach(x => x.setAttribute("aria-pressed", x === b)); filtra(); });
  $("#pv-ev").addEventListener("change", filtra); filtra();

  // 6. Cartel
  function cartel() {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350;
    const g = c.getContext("2d"), F = "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
    const caja = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); };
    const lineas = (t, w) => { const out = []; let l = ""; for (const p of String(t).split(/\s+/)) { const k = l ? l + " " + p : p; if (g.measureText(k).width > w && l) { out.push(l); l = p; } else l = k; } if (l) out.push(l); return out; };
    const escribe = (t, x, y, w, lh) => { for (const l of lineas(t, w)) { g.fillText(l, x, y); y += lh; } return y; };
    g.fillStyle = "#fffdf7"; g.fillRect(0, 0, 1080, 1350); g.fillStyle = "#8a1a0d"; g.fillRect(0, 0, 1080, 232);
    g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.font = `800 76px ${F}`; g.fillText("Dengue: signos de alarma", 60, 112, 960);
    g.font = `600 38px ${F}`; g.fillText(momento(/signos de alarma/i)?.pasos?.[0] || "", 60, 180, 960);
    // Ajusta el tamaño hasta que todos los signos entren en el área
    let tam = 38, filas, gap = 14; const alto = 1025 - 258;
    do { g.font = `600 ${tam}px ${F}`; filas = signos.map(s => { const f = porId.get(s.fuente_id); return lineas(s.texto + (f ? ` [${f.n}]` : ""), 830); }); } while (filas.reduce((a, f) => a + Math.max(f.length * tam * 1.22 + 34, 92) + gap, 0) > alto && --tam > 18);
    const cols = ["#b5300f", "#1e5fa8", "#a3246b", "#1f7a4d", "#8a5a00", "#33173f"]; let y = 258;
    filas.forEach((f, i) => {
      const h = Math.max(f.length * tam * 1.22 + 34, 92); caja(50, y, 980, h, 20, "#f3f0e6"); caja(50, y, 92, h, 20, cols[i % 6]);
      g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `800 44px ${F}`; g.fillText(String(i + 1), 96, y + h / 2 + 16); g.textAlign = "left";
      g.fillStyle = "#33173f"; g.font = `600 ${tam}px ${F}`; let t = y + h / 2 - f.length * tam * 1.22 / 2 + tam * .95; for (const l of f) { g.fillText(l, 166, t); t += tam * 1.22; } y += h + gap;
    });
    caja(50, 1035, 980, 112, 24, "#33173f"); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `800 54px ${F}`; g.fillText("SAMU 106   ·   Línea 113", 540, 1110); g.textAlign = "left";
    g.fillStyle = "#33173f"; g.font = `500 24px ${F}`; y = escribe(R.aviso || "", 50, 1186, 980, 30);
    const fs = [...new Set(signos.map(s => s.fuente_id))].map(i => porId.get(i)).filter(Boolean).sort((a, b) => a.n - b.n);
    g.fillStyle = "#6a5873"; g.font = `400 20px ${F}`; escribe("Fuentes: " + fs.map(f => `[${f.n}] ${f.institucion}, ${f.titulo} (${f.fecha})`).join("; ") + `. Revisado: ${R.actualizado || "sin fecha"}.`, 50, y + 2, 980, 24);
    g.fillStyle = "#b5300f"; g.font = `800 28px ${F}`; g.fillText("unimauro.github.io/dengue-peru", 50, 1334);
    return c;
  }
  let lienzo = null;
  try {
    lienzo = cartel(); const img = new Image();
    img.src = lienzo.toDataURL("image/png"); img.width = 1080; img.height = 1350;
    img.alt = `Cartel con los signos de alarma del dengue: ${signos.map(s => s.texto).join(" ")} SAMU 106, Línea 113. ${R.aviso || ""}`; $("#pv-previa").append(img);
  } catch { $("#pv-cmsg").textContent = "Tu navegador no pudo crear el cartel."; $("#pv-png").disabled = $("#pv-imp").disabled = true; }
  $("#pv-png").addEventListener("click", () => lienzo.toBlob(b => { if (b) { bajar(b, "dengue-signos-de-alarma.png"); $("#pv-cmsg").textContent = "Descarga iniciada."; } else $("#pv-cmsg").textContent = "No se pudo crear la imagen."; }, "image/png"));
  $("#pv-imp").addEventListener("click", () => {
    document.getElementById("pv-marco")?.remove();
    const m = document.createElement("iframe"); m.id = "pv-marco"; m.title = "Impresión del cartel"; m.setAttribute("aria-hidden", "true"); m.tabIndex = -1;
    m.onload = () => { try { m.contentWindow.focus(); m.contentWindow.print(); } catch { $("#pv-cmsg").textContent = "No se pudo imprimir. Descarga el PNG e imprímelo."; } };
    m.srcdoc = `<!doctype html><html lang="es"><title>Dengue: signos de alarma</title><style>@page{margin:8mm}body{margin:0;text-align:center}img{max-width:100%;max-height:96vh}</style><img alt="" src="${lienzo.toDataURL("image/png")}"></html>`;
    document.body.append(m);
  });

  // Fuentes: las respuestas de mitos se muestran después, por eso se registran aquí
  mitos.forEach(m => ref(m.fuente_id)); etapas.forEach(e => ref(e[2]?.fuente_id));
  if (tel113) ref(tel113.fuente_id);
  $(".pv-fuentes ol").innerHTML = fuentes.map((f, i) => { if (!usadas.has(f.id)) return ""; const u = urlOk(f.url), t = `${esc(f.institucion)}: ${esc(f.titulo)} (${esc(f.fecha)})`; return `<li value="${i + 1}">${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>` : t}</li>`; }).join("");
  pintaCasa();
}

if (app) {
  fetch("data/recomendaciones.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw Error("datos"); return r.json(); }).then(iniciar).catch(e => {
    console.error(e);
    app.innerHTML = `<p>No se pudo cargar la sección de prevención. Recarga la página.</p><p>Emergencia: <a href="tel:106">SAMU 106</a> · Orientación: <a href="tel:113">113</a></p>`;
  });
}
