// Interfaz del asistente. La lógica y los filtros están en asistente-motor.js (pruebas: tests/adversarial.mjs).
// Todo se pinta con nodos y textContent. No se descarga nada hasta abrir el panel; el 106 está siempre, aun sin red.

// Con token vacío todo se responde en el navegador. Ojo: un token puesto aquí es público.
const TUNKY = { url: "https://ai.tunky.net/v1/chat", project: "dengue-peru", token: "" };
const MAX = 300, GUARDADO = "asis-charla", calma = matchMedia("(prefers-reduced-motion: reduce)").matches, movil = matchMedia("(max-width: 640px)");
const el = (t, c, tx) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; return e; };
const emo = (x) => { const s = el("span", "asis-emo", x); s.setAttribute("aria-hidden", "true"); return s; };
const tel = (n, tx, c) => { const a = el("a", c, tx); a.href = `tel:${n}`; return a; };
const bt = (c, tx, aria) => { const b = el("button", c, tx); b.type = "button"; if (aria) b.setAttribute("aria-label", aria); return b; };

const boton = bt("asis-boton", null, "Asistente: pregunta por tu distrito o a dónde ir"); boton.append(emo("💬"), el("span", "asis-bt", "Pregunta por tu distrito"));
boton.setAttribute("aria-expanded", "false"); boton.setAttribute("aria-controls", "asis-panel");
const panel = el("section", "asis-panel"); panel.id = "asis-panel"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Asistente sobre el dengue en el Perú");
const cab = el("header"), cerrar = bt("asis-cerrar", "✕", "Cerrar"), borrar = bt("asis-borrar", "Borrar", "Borrar la conversación"); cab.append(el("b", "", "Asistente"), tel(106, "SAMU 106", "asis-cab106"), borrar, cerrar);
const msgs = el("div", "asis-msgs"); msgs.setAttribute("role", "log"); msgs.setAttribute("aria-live", "polite"); msgs.tabIndex = 0; msgs.setAttribute("aria-label", "Conversación");
const sug = el("div", "asis-sug"); sug.setAttribute("aria-label", "Sugerencias"); sug.setAttribute("role", "group");
const form = el("form", "asis-form"), input = el("input"), enviar = el("button", "", "Enviar"); enviar.type = "submit"; input.type = "text"; input.placeholder = "Ej.: ¿cómo está Comas?"; input.maxLength = MAX; input.autocomplete = "off"; input.enterKeyHint = "send"; input.setAttribute("aria-label", "Tu pregunta"); form.append(input, enviar);
const pie = el("p", "asis-pie"); pie.append("No diagnostica ni reemplaza al personal de salud. Emergencia: ", tel(106, "106"), " · Orientación: ", tel(113, "113"));
panel.append(cab, msgs, sug, form, pie); document.body.append(boton, panel);
if (TUNKY.token) pie.append(" La IA puede redactar respuestas: tu pregunta se envía a ai.tunky.net; no escribas datos personales.");

// ---------- carga diferida ----------
let M = null, permitir = () => true, pMotor = null, ctx = null, leidoEn = 0, carga = null, pHosp = null; const estado = {};
const motor = () => (pMotor ||= import("./asistente-motor.js").then((m) => { M = m; permitir = m.crearLimitador(); ctx ||= m.crearContexto({ entradas: [] }, null); return m; }).catch((e) => { pMotor = null; throw e; }));
const json = (f) => fetch(`data/${f}.json`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
const VIGENCIA = 15 * 60000;
function cargar() {
  if (leidoEn && Date.now() - leidoEn < VIGENCIA) return Promise.resolve();
  return (carga ||= (async () => {
    await motor();
    const [base, nacional, departamentos, distritos] = (await Promise.allSettled(["faq", "nacional", "departamentos", "distritos"].map(json))).map((r) => r.value ?? null);
    const nuevo = M.crearContexto(base || { entradas: [] }, { nacional, departamentos, distritos });
    if (nuevo.datos || !ctx.datos) ctx = { ...nuevo, hosp: ctx?.hosp || null, camas: ctx?.camas || null };
    if (nuevo.datos && base) leidoEn = Date.now();
  })().finally(() => { carga = null; }));
}
// el directorio solo se baja si la pregunta lo pide
function cargarHosp() {
  if (ctx?.hosp) return Promise.resolve();
  return (pHosp ||= Promise.allSettled([json("hospitales"), json("camas")]).then(([h, c]) => { const x = M.crearContexto({ entradas: [] }, null, h.value ?? null, c.value ?? null); ctx = { ...ctx, hosp: x.hosp, camas: x.camas }; }).finally(() => { pHosp = null; }));
}

// ---------- pintar bloques ----------
const hrefOk = (u) => (M ? M.enlaceBoton(u) : /^tel:(106|113)$/.test(u) ? u : null);
function botonDe(x, c = "asis-b") {
  if (x.accion === "ubicacion") { const b = bt(c, x.texto); b.dataset.hosp = "ubicacion"; return b; }
  const h = hrefOk(x.href); if (!h) return null;
  const a = el("a", x.clase === "sos" ? "asis-b asis-106" : c, x.texto); a.href = h; if (h.startsWith("https:")) { a.target = "_blank"; a.rel = "noopener noreferrer"; a.referrerPolicy = "no-referrer"; } return a;
}
const filaBotones = (items, c) => { const d = el("div", "asis-bs"); for (const x of items || []) { const b = botonDe(x, c); if (b) d.append(b); } return d; };
const ancho = (v) => `${Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 100)}%`;
const barra = (v) => { const p = el("span", "asis-pista"), i = el("i"); p.setAttribute("aria-hidden", "true"); i.style.width = ancho(v); p.append(i); return p; };
const SVG = "http://www.w3.org/2000/svg", sv = (t, o) => { const e = document.createElementNS(SVG, t); for (const k in o) e.setAttribute(k, o[k]); return e; };
const PINTA = {
  titulo(b) { const h = el("h3", "asis-t"); if (b.emoji) h.append(emo(b.emoji), " "); h.append(String(b.texto)); return h; },
  parrafo: (b) => el("p", "", b.texto),
  nota(b) { const p = el("p", "asis-nota"); if (b.emoji) p.append(emo(b.emoji), " "); p.append(el("span", "", b.texto)); return p; },
  pie: (b) => el("small", "", b.texto),
  lista(b) { const u = el("ul", "asis-ul"); for (const x of b.items || []) u.append(el("li", "", x)); return u; },
  kpis(b) { const d = el("div", `asis-kpis${b.sobrio ? " sobrio" : ""}`); for (const x of b.items || []) { const k = el("div", "asis-kpi"); const v = el("b", "", x.valor); if (x.emoji) v.prepend(emo(x.emoji), " "); k.append(v, el("span", "", x.rotulo)); d.append(k); } return d; },
  ranking(b) {
    const o = el("ol", `asis-rk${b.sobrio ? " sobrio" : ""}`);
    for (const x of b.items || []) { const li = el("li"), n = el("span", `asis-n p${Math.min(5, x.puesto)}`, x.puesto), c = el("div", "asis-rc"), l = el("div", "asis-rl"), v = el("span", "asis-rv"); n.setAttribute("aria-hidden", "true"); v.append(el("b", "", x.valor), x.unidad ? ` ${x.unidad}` : ""); const nm = el("span", "asis-rn", x.nombre); if (x.detalle) nm.append(el("small", "", x.detalle)); l.append(nm, v); c.append(l, barra(x.barra)); li.append(n, c); o.append(li); }
    return o;
  },
  comparacion(b) { const d = el("div", "asis-cmp"); for (const f of b.filas || []) { const t = el("h3", "asis-t"); if (f.emoji) t.append(emo(f.emoji), " "); t.append(f.rotulo); const g = el("div", "asis-cols"); for (const x of f.items || []) { const k = el("div", "asis-kpi"); k.append(el("span", "", x.nombre), el("b", "", x.valor), barra(x.barra)); g.append(k); } d.append(t, g); } return d; },
  barras(b) {
    const it = b.items || [], n = it.length || 1, W = 300, H = 92, w = W / n, s = sv("svg", { viewBox: `0 0 ${W} ${H + 16}`, role: "img", class: "asis-svg", "aria-label": b.rotulo || "Casos por semana" });
    it.forEach((x, i) => { const h = Math.max(1, Math.min(1, Number(x.alto) || 0) * (H - 6)); s.append(sv("rect", { x: (i * w + 1).toFixed(1), y: (H - h).toFixed(1), width: Math.max(1, w - 2).toFixed(1), height: h.toFixed(1), rx: 1.5, class: x.incompleta ? "inc" : "fir", ...(x.incompleta ? { "stroke-dasharray": "3 2" } : {}) })); if (i === 0 || i === n - 1) { const t = sv("text", { x: i ? W : 0, y: H + 12, "text-anchor": i ? "end" : "start" }); t.textContent = `SE ${Number(x.se) || ""}`; s.append(t); } });
    const f = el("figure", "asis-fig"); f.append(s, el("figcaption", "", "Punteadas: semanas incompletas")); return f;
  },
  botones: (b) => filaBotones(b.items),
  emergencia(b) { const d = el("div", `asis-emer ${b.nivel === "rojo" ? "rojo" : "ambar"}`); d.append(el("b", "", b.nivel === "rojo" ? "Emergencia" : "Atención"), filaBotones(b.items)); return d; },
  hospital(b) { const d = el("article", "asis-hosp"); d.append(el("p", "asis-rot", b.rotulo), el("h3", "asis-t", b.nombre), el("p", "asis-det", b.detalle)); for (const x of b.notas || []) d.append(el("p", "asis-det fuerte", x)); if (b.origen) d.append(el("p", "asis-det", b.origen)); d.append(filaBotones(b.items)); return d; },
};
function pintar(d, bloques) { for (const b of Array.isArray(bloques) ? bloques : []) { if (!b || !Object.hasOwn(PINTA, String(b.t))) continue; try { const n = PINTA[b.t](b); if (n) d.append(n); } catch { /* bloque mal formado: se omite */ } } return d; }
// salida del LLM: texto plano; solo viñetas «- » y **negrita** pasan a nodos
function pintarLLM(d, txt) {
  d.textContent = txt; if (!/(^|\n)- |\*\*/.test(txt)) return;
  const linea = (e, s) => { s.split("**").forEach((p, i) => { if (p) e.append(i % 2 ? el("b", "", p) : p); }); return e; };
  let ul = null; d.replaceChildren(); for (const l of txt.split("\n")) { if (l.startsWith("- ")) { if (!ul) d.append(ul = el("ul", "asis-ul")); ul.append(linea(el("li"), l.slice(2))); } else if (l.trim()) { ul = null; d.append(linea(el("p"), l)); } }
}
const alFinal = (d, quien) => { msgs.scrollTop = quien === "yo" ? msgs.scrollHeight : Math.max(0, d.offsetTop - msgs.offsetTop - 8); };
function agregar(contenido, quien, clase = "") {
  const d = el("div", `asis-msg ${quien} ${clase}`); if (typeof contenido === "string") d.append(el("p", "", contenido)); else pintar(d, contenido);
  msgs.append(d); while (msgs.children.length > 60) msgs.firstChild.remove(); alFinal(d, quien); return d;
}
function mostrarSug(l) { sug.replaceChildren(...(l || []).slice(0, 8).map((p) => bt("", p))); }

// ---------- conversación en la pestaña: sin síntomas, ubicación, dirección ni hospitales propuestos ----------
let charla = [];
const guardar = (q, v) => { charla.push({ q, v }); charla = charla.slice(-20); try { sessionStorage.setItem(GUARDADO, JSON.stringify(charla)); } catch { /* sin almacenamiento */ } };
function restaurar() {
  let l = []; try { l = JSON.parse(sessionStorage.getItem(GUARDADO) || "[]"); } catch { l = []; }
  charla = (Array.isArray(l) ? l : []).filter((x) => x && (x.q === "yo" ? typeof x.v === "string" : x.q === "bot" && Array.isArray(x.v))).slice(-20);
  for (const x of charla) agregar(x.q === "yo" ? x.v.slice(0, MAX) : x.v, x.q);
  return charla.length > 0;
}
const privado = (q, r) => !M || /^(clinica|hospital)/.test(r?.tipo || "") || r?.hosp || M.pideHospital(q) || M.diceLugar(q) || M.quitarCalles(q).hubo || /-?\d{1,2}[.,]\d{3,}/.test(q) || /\b(mi (casa|distrito|barrio|direccion)|vivo|estoy en)\b/i.test(q);

// ---------- preguntar ----------
// red de seguridad mientras el motor baja (o si no baja): no espera nada
const RIESGO = /sangr|v[oó]mi|b[oó]mi|desma|convuls|inconsc|respir|ahog|asfix|muri|agoniz|grav|emergenc|ambulan|auxili|hospit|cl[ií]nic|posta|azul|morad|no (despiert|respond|reacc|contest)|dolor|duele|fiebre|beb[eé]|embaraz|llevo|somnol|delir|negr[ao]|🩸|🤮|🆘|bleed|breath|passed out/i;
const SIN_MOTOR = [{ t: "emergencia", nivel: "rojo", items: [{ texto: "Llamar 106", href: "tel:106", clase: "sos" }, { texto: "113 orientación", href: "tel:113" }] }, { t: "parrafo", texto: "Si alguien está grave, llama al SAMU 106 y ve ya al establecimiento de salud más cercano; si puedes, que alguien llame mientras lo llevas. Si no responde, no respira o convulsiona: 106 ya." }];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function preguntar(q) {
  q = String(q).trim(); if (!q) return;
  agregar(q.slice(0, MAX), "yo"); mostrarSug([]);
  let previo = null;
  if (!M) {
    if (RIESGO.test(q)) { previo = agregar(SIN_MOTOR, "bot", "clinica"); previo.setAttribute("role", "alert"); }
    try { await motor(); } catch { if (!previo) agregar([{ t: "parrafo", texto: "No pude cargar el asistente: revisa tu conexión." }, ...SIN_MOTOR], "bot"); return; }
  }
  const c = M.clinica(q);                                   // no espera a ninguna descarga
  if (c) {
    previo?.remove(); agregar(c.bloques, "bot", "clinica").setAttribute("role", "alert"); if (!c.hosp) return;
    estado.hosp = 4; input.placeholder = "Escribe tu distrito"; try { await cargar(); await cargarHosp(); } catch { return; }
    const x = M.complementoHospital(ctx, q); if (x) { agregar(x.bloques, "bot", "hosp"); mostrarSug(x.sugerencias); } return;
  }
  previo?.remove();
  const urg = M.pideHospital(q) || M.diceLugar(q) || estado.hosp > 0;
  let puntos = null; if (urg && M.pideHospital(q) && !ctx?.hosp) puntos = agregar(SIN_MOTOR, "bot", "clinica");
  else if (!calma) { puntos = agregar("…", "bot", "escribe"); puntos.setAttribute("aria-hidden", "true"); }
  const ini = Date.now();
  try { await cargar(); if (urg) await cargarHosp(); } catch { /* responde con lo que haya */ }
  if (!urg && !calma) await espera(Math.max(0, 220 - (Date.now() - ini)));
  puntos?.remove();
  const r = M.responder(ctx, q, permitir, estado); if (r.tipo === "vacia") return;
  input.placeholder = estado.hosp > 0 ? "Escribe tu distrito" : "Ej.: ¿cómo está Comas?";
  if (TUNKY.token && r.texto && r.tipo !== "ambigua" && r.tipo !== "hospital") {
    const d = agregar("…", "bot"); const txt = await M.consultarLLM(TUNKY, r, q); d.replaceChildren();
    if (txt) { pintarLLM(d, txt); d.append(el("small", "", `Redactado por IA con los datos de esta página. ${ctx.datos ? M.corteTx(ctx.datos) : ""}`)); } else pintar(d, r.bloques);
  } else agregar(r.bloques, "bot", r.tipo === "hospital" ? "hosp" : "");
  if (!privado(q, r)) { guardar("yo", q.slice(0, MAX)); guardar("bot", r.bloques); }
  mostrarSug(r.sugerencias);
}
async function usarUbicacion(b) {
  b.disabled = true; const av = agregar("Buscando tu ubicación… (se usa solo en este teléfono)", "bot");
  try {
    await motor(); const HP = await import("./hospitales.js");
    let p; try { p = await HP.ubicar(); } catch (e) { estado.hosp = 4; av.replaceChildren(el("p", "", `${HP.MSG_UBIC[e?.code] || HP.MSG_UBIC[2]} Escríbelo aquí abajo.`)); input.placeholder = "Escribe tu distrito"; input.focus(); return; }
    await cargarHosp(); const r = M.hospitalesDesde(ctx, { punto: { lat: p.lat, lon: p.lon }, prec: p.prec }); av.remove(); agregar(r.bloques, "bot", "hosp");
  } catch { av.replaceChildren(el("p", "", "No pude leer el directorio. Llama al 106 o ve al establecimiento más cercano que conozcas.")); } finally { b.disabled = false; }
}
const INICIO = ["¿A dónde llevo a un familiar grave?", "¿Cómo está Comas?", "Compara Piura y Lambayeque", "¿Está subiendo?", "¿Qué distrito de Lima está peor?", "¿Cuáles son los signos de alarma?"];
function saludo() {
  agregar([{ t: "parrafo", texto: "Hola. Pregúntame por tu distrito o región, por prevención, o a dónde llevar a alguien grave." }, { t: "nota", emoji: "⚠️", texto: "Sangrado, vómitos que no paran, dolor fuerte de barriga o mucho sueño: acude YA a un establecimiento de salud o llama al 106." }], "bot"); mostrarSug(INICIO);
}
sug.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) preguntar(b.textContent); });
form.addEventListener("submit", (ev) => { ev.preventDefault(); const q = input.value; input.value = ""; preguntar(q); });
msgs.addEventListener("click", (ev) => { const b = ev.target.closest("[data-hosp='ubicacion']"); if (b) return usarUbicacion(b); if (ev.target.closest("a[href^='#']") && movil.matches) abrir(false); });
borrar.addEventListener("click", () => { charla = []; estado.hosp = 0; try { sessionStorage.removeItem(GUARDADO); } catch { /* nada */ } msgs.replaceChildren(); saludo(); input.focus(); });
function abrir(si) {
  panel.hidden = !si; boton.hidden = si && movil.matches; boton.setAttribute("aria-expanded", String(si)); document.documentElement.classList.toggle("asis-abierto", si && movil.matches);
  if (!si) return;
  cargar().catch(() => {});
  if (!msgs.children.length) { motor().then(() => { if (!msgs.children.length) restaurar() ? mostrarSug(INICIO) : saludo(); }, () => { if (!msgs.children.length) saludo(); }); }
  input.focus();
}
boton.addEventListener("click", () => abrir(panel.hidden));
cerrar.addEventListener("click", () => { abrir(false); boton.focus(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { abrir(false); boton.focus(); } });
// teclado móvil: el panel sigue a la zona visible
const vv = window.visualViewport, ajusta = () => { if (!vv) return; panel.style.setProperty("--asis-h", `${Math.round(vv.height)}px`); panel.style.setProperty("--asis-y", `${Math.round(vv.offsetTop)}px`); };
vv?.addEventListener("resize", ajusta); vv?.addEventListener("scroll", ajusta); ajusta();
// al desplazarse el botón se hace compacto
const compacta = () => boton.classList.toggle("mini-b", scrollY > 140); addEventListener("scroll", compacta, { passive: true }); compacta();
