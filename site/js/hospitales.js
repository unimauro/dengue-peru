// Hospitales y emergencias. Funciones puras (las usa el asistente y se prueban con node) + interfaz en <div id="hosp-app">.
// El cálculo de distancia ocurre en el teléfono: la ubicación no se guarda ni se envía.
export const CAP = ["II-2", "III-1", "III-2"];            // "mayor capacidad": hospital general con más especialidades
export const CATEGORIA = {
  "I-4": "centro de salud con camas; estabiliza y deriva", "II-1": "hospital con especialidades básicas",
  "II-2": "hospital con más especialidades", "II-E": "establecimiento especializado",
  "III-1": "hospital grande, alta complejidad", "III-2": "instituto o hospital de máxima complejidad", "III-E": "hospital especializado grande",
};
export const LEY = { texto: "Todo establecimiento de salud, sin excepción, está obligado a atender una emergencia mientras haya grave riesgo para la vida o la salud (Ley 26842, art. 3 y 39, según la Ley 27604).", url: "https://www.cmp.org.pe/wp-content/uploads/2020/02/modifica_ley_general_salud.pdf" };
export const AVISO = "Distancia en línea recta, no es tiempo de viaje. La categoría no garantiza UCI ni que haya atención ahora.";
export const KM_CAPACIDAD = 60, KM_EMPATE = 2, HORAS_CAMAS = 24;
export const MAPA_GENERICO = "https://www.google.com/maps/search/?api=1&query=hospital+emergencia+cerca";

const TIL = Object.fromEntries("ÁNCASH APURÍMAC HUÁNUCO JUNÍN MARTÍN ANCÓN LURÍN RÍMAC JESÚS MARÍA PACHACÁMAC PERÚ VÍCTOR JOSÉ ANDRÉS BELÉN RAMÓN JERÓNIMO SEBASTIÁN HUAROCHIRÍ OYÓN CONCEPCIÓN CONVENCIÓN UNIÓN ASUNCIÓN CAMANÁ CARAVELÍ CELENDÍN CONTUMAZÁ JAÉN ROMÁN HUANCANÉ AZÁNGARO TÚPAC NICOLÁS TOMÁS AGUSTÍN JOAQUÍN BOLÍVAR SÁNCHEZ LUCÍA GARCÍA INÉS MORROPÓN HUAMALÍES HUAYTARÁ VIRÚ JULCÁN CHEPÉN CHIMÚ MÁNCORA COLÁN MÓRROPE TÚCUME ÍLLIMO PUCALÁ TUMÁN PÁTAPO MONSEFÚ OYOTÚN CLÍNICA POLICLÍNICO CÉSAR ALARCÓN MARAÑÓN CARRIÓN RODRÍGUEZ FERNÁNDEZ GONZÁLEZ LÓPEZ DÍAZ HIPÓLITO ANGÉLICA MÉDICO CIRUGÍA HERMÓGENES SIMÓN SAMÁN MÁRQUEZ".split(" ").map((w) => [w.normalize("NFD").replace(/[\u0300-\u0302\u0301]/g, "").normalize("NFC"), w]));
const SIGLAS = /^(I{1,3}|IV|VI{0,3}|IX|EIRL|SAC|SRL|SA|CLAS|PNP|FAP|JAMO|IREN|CMI|VRAEM)$/i;
export function bonito(s) {
  return String(s ?? "").replace(/_/g, " ").replace(/\p{L}+/gu, (w) => { const u = w.toUpperCase(); return TIL[u] && w === u ? TIL[u] : w; })
    .toLowerCase().replace(/(^|[\s("-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
    .replace(/ (De|Del|La|Las|Los|El|Y|En)(?= )/g, (m) => m.toLowerCase());
}
export const bonitoEst = (s) => bonito(s).replace(/[A-Za-z]+/g, (w) => (SIGLAS.test(w) && !/^(sa|clas)$/i.test(w) ? w.toUpperCase() : w)).replace(/\bEssalud\b/g, "EsSalud").replace(/\bS\.\s?A\.?(\s?C\.?)?(?=\s|$)/gi, (m) => m.toUpperCase()).replace(/\bPnp\b/g, "PNP");

const rad = (x) => x * Math.PI / 180;
export function km(a, b, c, d) { const p = rad(c - a), q = rad(d - b), h = Math.sin(p / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(q / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))); }
export const dist = (k) => (k < 1 ? `${Math.max(100, Math.round(k * 10) * 100)} m` : `${k < 10 ? k.toFixed(1).replace(".", ",") : Math.round(k)} km`);
export const enPeru = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && lat > -18.6 && lat < 0.2 && lon > -81.6 && lon < -68.4;
const plano = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// hospitales.json → objetos. Lo que no valida se descarta (nunca se completa).
export function preparar(J) {
  if (!J || !Array.isArray(J.columnas) || !Array.isArray(J.filas) || !J.distritos) return null;
  const centros = new Map(Object.entries(J.distritos).filter(([u, v]) => /^\d{6}$/.test(u) && Array.isArray(v)).map(([u, [n, p, d, lat, lon, r]]) => [u, { u, n, p, d, lat, lon, r }]));
  const ests = J.filas.map((f) => Object.fromEntries(J.columnas.map((c, i) => [c, f[i] ?? null]))).filter((x) => typeof x.n === "string" && x.n && Object.hasOwn(CATEGORIA, String(x.k))).map((x) => {
    const z = centros.get(x.u) || {};
    const te = (t) => (/^\+51\d{8,9}$/.test(String(t)) ? String(t) : null);
    return { ...x, t: z.n || "", p: z.p || "", d: z.d || "", te: te(x.te), coord: x.ok === 1 && enPeru(x.lat, x.lon), nombre: bonitoEst(x.n), lugar: [...new Set([z.n, z.p, z.d].filter(Boolean).map(bonito))].join(", "), _q: plano(x.n) };
  });
  // centro poblado: si el distrito tiene establecimientos con coordenada válida, su promedio (el centroide de un distrito extenso cae en el campo)
  const g = new Map(); for (const x of ests) if (x.coord) { const v = g.get(x.u) || []; v.push(x); g.set(x.u, v); }
  for (const [u, l] of g) { const z = centros.get(u); if (!z) continue; const lat = l.reduce((a, x) => a + x.lat, 0) / l.length, lon = l.reduce((a, x) => a + x.lon, 0) / l.length; if (enPeru(lat, lon)) Object.assign(z, { lat, lon, poblado: true }); }
  return ests.length ? { ests, centros, fecha: J.fecha_lectura, fuente: J.fuente, osm: J.coordenadas || "" } : null;
}
// Orden SOLO por distancia, sin límite de distrito ni región. esp = atiende a un grupo (niños, gestantes): no se propone a todos.
export function cercanos(H, p, filtro = () => true) {
  if (!H || !enPeru(p?.lat, p?.lon)) return [];
  return H.ests.filter((x) => x.coord && filtro(x)).map((x) => ({ ...x, km: km(p.lat, p.lon, x.lat, x.lon) })).sort((a, b) => a.km - b.km || String(a.c).localeCompare(String(b.c)));
}
export const telHref = (x) => (x?.te ? `tel:${x.te}` : null);
export const telTx = (t) => { const s = String(t).replace(/^\+51/, ""); return s.length === 9 ? s.replace(/(\d{3})(?=\d)/g, "$1 ") : s[0] === "1" ? `(01) ${s.slice(1, 4)} ${s.slice(4)}` : `(0${s.slice(0, 2)}) ${s.slice(2)}`; };
export const mapaHref = (x) => (x?.coord ? `https://www.google.com/maps/dir/?api=1&destination=${Number(x.lat).toFixed(5)},${Number(x.lon).toFixed(5)}` : null);
export const enlaceHosp = (u) => (typeof u === "string" && (/^tel:(106|113|\+51\d{8,9})$/.test(u) || u === MAPA_GENERICO || /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=-?\d{1,2}\.\d{5},-?\d{2}\.\d{5}$/.test(u)) ? u : null);

// ---------- camas: única lectura de camas.json ----------
const GEN = new Set("hospital de del la el los las y i ii iii iv e 1 2 nivel nacional general apoyo clinica centro medico salud".split(" "));
const tk = (s) => plano(String(s).replace(/\(.*?\)/g, " ")).split(" ").filter((w) => w && !GEN.has(w));
// → null | {libres,total,ocupadas,pct,tipo,fecha,nota,reciente}. reciente: vivo:true, dato del propio establecimiento, con hora y ≤ 24 h.
export function datoCamas(est, camas, H, ahora = Date.now()) {
  for (const x of camas?.establecimientos || []) {
    if (x.codigo) { if (String(x.codigo) !== String(est.c)) continue; }
    else {
      const a = tk(x.nombre), dep = plano(x.departamento); if (!a.length || dep !== plano(est.d)) continue;
      const cabe = (e) => plano(e.d) === dep && a.every((w) => new Set(tk(e.n)).has(w));
      if (!cabe(est) || (H && H.ests.filter(cabe).length !== 1)) continue;   // con duda, no se asigna
    }
    if (!/^\d{4}-\d\d-\d\d/.test(x.fecha || "")) continue;
    const n = (v) => (Number.isInteger(v) && v >= 0 ? v : null), hora = x.fecha_hora && /T\d\d:\d\d.*(Z|[+-]\d\d:\d\d)$/.test(x.fecha_hora) ? Date.parse(x.fecha_hora) : NaN;
    const edad = (ahora - hora) / 36e5, r = { libres: n(x.uci_libres), total: n(x.uci_total), ocupadas: n(x.uci_ocupadas), pct: x.uci_pct ?? null, tipo: x.tipo || "camas", fecha: x.fecha, nota: x.nota || "" };
    if (r.libres == null && r.ocupadas == null && r.pct == null) continue;
    return { ...r, reciente: (x.vivo ?? camas.vivo) === true && camas.vivo === true && edad >= 0 && edad <= HORAS_CAMAS, horas: edad };
  }
  return null;
}
const dia = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s); return m ? `${+m[3]}/${+m[2]}/${m[1]}` : ""; };
export function camasTx(c) {
  if (!c) return "";
  const que = c.libres != null ? `${c.libres} ${c.libres === 1 ? "cama" : "camas"} ${c.tipo} libres` : c.ocupadas != null ? `${c.ocupadas}${c.total != null ? ` de ${c.total}` : ""} camas ${c.tipo} ocupadas` : `${c.pct} % de ocupación ${c.tipo}`;
  return `El ${dia(c.fecha)} informaba ${que}; puede haber cambiado: llama antes, sin demorar la salida.`;
}
// (a) el más cercano, siempre. (b) el hospital de mayor capacidad cerca; camas recientes solo desempatan (b) dentro de 2 km.
export function proponer(H, p, camas = null, ahora = Date.now(), filtro = () => true) {
  const l = cercanos(H, p, (x) => !x.esp && filtro(x)); if (!l.length) return null;
  const con = (x) => x && { ...x, camas: datoCamas(x, camas, H, ahora) };
  const a = con(l[0]), cap = l.filter((x) => CAP.includes(x.k) && x.km <= KM_CAPACIDAD).slice(0, 8).map(con);
  let b = cap[0] || null;
  if (b && b.c !== a.c) {
    const empate = cap.filter((x) => x.km - cap[0].km <= KM_EMPATE), puntos = (x) => (x.camas?.reciente && x.camas.libres != null ? (x.camas.libres > 0 ? 1 : -1) : 0);
    b = [...empate].sort((x, y) => puntos(y) - puntos(x) || x.km - y.km)[0];
  }
  return { a, b, misma: !!b && b.c === a.c, otros: l.filter((x) => x.c !== a.c && x.c !== b?.c).slice(0, 2).map(con) };
}
// "hospital cayetano heredia" → establecimientos del directorio cuyo nombre contiene esas palabras
const SALTA = new Set("de del la el los las".split(" "));
export function porNombre(H, q) {
  const s = plano(q), w = s.split(" "); if (!H) return [];
  const igual = H.ests.filter((x) => plano(`${x.nombre} (${x.lugar})`) === s || plano(x.nombre) === s); if (igual.length) return igual;
  const i = w.findIndex((x) => /^(ospital|hospital|hospi|clinica|policlinico|maternidad|instituto|essalud)$/.test(x)); if (i < 0) return [];
  let j = i + 1; while (SALTA.has(w[j])) j++;
  if (/^(en|cerca|cercano|mas|por|para|que|a|donde|mi|se|lo|me|hay|y|o)$/.test(w[j] || "en")) return [];
  for (let n = Math.min(5, w.length - j); n >= 1; n--) {
    const g = w.slice(j, j + n).filter((x) => !SALTA.has(x)); if (!g.length || g.join("").length < 4) continue;
    const r = H.ests.filter((x) => g.every((y) => x._q.split(" ").includes(y))); if (r.length) return r;
  }
  return [];
}

// ---------- interfaz ----------
const el = (t, c, tx) => { const e = document.createElement(t); if (c) e.className = c; if (tx != null) e.textContent = tx; return e; };
export function enlace(href, tx, c) { const h = enlaceHosp(href); if (!h) return null; const a = el("a", c, tx); a.href = h; if (h.startsWith("https")) { a.target = "_blank"; a.rel = "noopener noreferrer"; a.referrerPolicy = "no-referrer"; } return a; }
export function tarjeta(x, { rotulo, extra, clase = "" } = {}) {
  const d = el("article", `hp-tarj ${clase}`); if (rotulo) d.append(el("p", "hp-rot", rotulo));
  const h = el("h4", "hp-nom", x.nombre); d.append(h);
  const inf = el("p", "hp-inf"); if (x.km != null) inf.append(el("b", "", dist(x.km)), " en línea recta · "); inf.append(el("span", "hp-cat", x.k), ` ${CATEGORIA[x.k]}`); d.append(inf);
  d.append(el("p", "hp-sub", [x.i, x.dir, x.lugar].filter(Boolean).join(" · ")));
  if (x.esp) d.append(el("p", "hp-nota", `Atiende sobre todo a: ${x.esp}.`));
  if (extra) d.append(el("p", "hp-nota", extra));
  if (x.camas) d.append(el("p", "hp-nota", camasTx(x.camas)));
  if (!x.coord) d.append(el("p", "hp-nota", "Ubicación del registro dudosa: no calculamos distancia. Guíate por la dirección."));
  else d.append(el("p", "hp-org", ORIGEN[x.o] || ""));
  const b = el("div", "hp-bot"); if (x.te) b.append(enlace(telHref(x), `Llamar ${telTx(x.te)}`, "hp-btn")); else b.append(el("span", "hp-sub", "Sin teléfono válido en el registro"));
  const m = enlace(mapaHref(x), "Cómo llegar", "hp-btn"); if (m) b.append(m); d.append(b); return d;
}
export const ORIGEN = { R: "Ubicación: ficha RENIPRESS-SUSALUD.", O: "Ubicación: © colaboradores de OpenStreetMap (ODbL), no de RENIPRESS." };
export const OSM_TX = "Ubicaciones marcadas «OpenStreetMap»: © colaboradores de OpenStreetMap, licencia ODbL (extracto HOT, 2/12/2026); se usan solo si coinciden en nombre, tipo y distrito con el registro RENIPRESS.";
export const MSG_UBIC = { 1: "No diste permiso de ubicación. Elige tu distrito.", 2: "El teléfono no pudo ubicarte. Elige tu distrito.", 3: "La ubicación tardó demasiado. Elige tu distrito." };
export function ubicar() {
  return new Promise((ok, no) => { if (!navigator.geolocation) return no({ code: 2 }); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude, prec: p.coords.accuracy }), no, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }); });
}
export async function montar(raiz) {
  if (!raiz || raiz.dataset.montado) return; raiz.dataset.montado = "1";
  const top = el("div", "hp-sos"); top.append(enlace("tel:106", "Llamar SAMU 106", "hp-106"), enlace("tel:113", "113 · orientación", "hp-113"));
  raiz.append(top, el("p", "hp-fijo", "¿No responde, no respira o convulsiona? Llama al 106 ya; no pierdas tiempo buscando aquí."));
  const ley = el("p", "hp-sub"); const al = el("a", "", "Leer la ley"); al.href = LEY.url; al.target = "_blank"; al.rel = "noopener noreferrer";
  const f = el("p", "hp-fijo"); f.append(el("b", "", "En emergencia, ve al establecimiento más CERCANO. ")); ley.append(LEY.texto + " ", al); raiz.append(f, ley);
  const caja = el("div", "hp-ctl"), bt = el("button", "hp-btn hp-ubi", "Usar mi ubicación"); bt.type = "button";
  const lb = el("label", "hp-lab", "o escribe tu distrito"), inp = el("input"); inp.type = "search"; inp.autocomplete = "off"; inp.placeholder = "Ej.: Comas"; lb.append(inp);
  const sug = el("div", "hp-sug"); caja.append(bt, el("p", "hp-sub", "Tu ubicación se usa solo en este teléfono: no se guarda ni se envía."), lb, sug); raiz.append(caja);
  const fil = el("div", "hp-fil"); fil.setAttribute("role", "group"); fil.setAttribute("aria-label", "Filtros"); const E = { p: null, hosp: false, es: false, ver: 10 };
  for (const [k, t] of [["hosp", "Solo hospitales"], ["es", "Solo EsSalud"]]) { const b = el("button", "hp-chip", t); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.onclick = () => { E[k] = !E[k]; b.setAttribute("aria-pressed", String(E[k])); pinta(); }; fil.append(b); }
  const est = el("p", "hp-est"); est.setAttribute("role", "status"); est.setAttribute("aria-live", "polite"); const lista = el("div", "hp-lista"); raiz.append(fil, est, lista);
  const pie = el("p", "hp-sub"); raiz.append(pie);
  let H = null, camas = null;
  try {
    const leer = (n) => fetch(`data/${n}.json`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(n); return r.json(); });
    [H, camas] = await Promise.all([leer("hospitales").then(preparar), leer("camas").catch(() => null)]);
  } catch { /* abajo */ }
  if (!H) { est.textContent = "No se pudo leer el directorio. Llama al 106 o ve al establecimiento más cercano que conozcas."; return; }
  const n = H.ests.length, sin = H.ests.filter((x) => !x.coord).length;
  pie.textContent = `${n} establecimientos activos con atención de emergencia o urgencias registrada. Fuente: RENIPRESS-SUSALUD, leído el ${dia(H.fecha)}; no indica si atiende en este momento. ${sin} con ubicación dudosa no entran en el cálculo de distancia. ${AVISO} Las camas no cambian el orden.`;
  const osm = document.createElement("a"); osm.href = "https://www.openstreetmap.org/copyright"; osm.target = "_blank"; osm.rel = "noopener noreferrer"; osm.textContent = "Licencia ODbL";
  pie.append(el("br"), OSM_TX + " ", osm, ". El filtro EsSalud es parcial: el registro no siempre dice la institución.");
  const D = [...H.centros.values()].map((x) => ({ ...x, q: plano(`${x.n} ${x.p} ${x.d}`), tx: [x.n, x.p, x.d].map(bonito).join(", ") }));
  inp.oninput = () => { const q = plano(inp.value); sug.replaceChildren(...(q.length < 2 ? [] : D.filter((x) => q.split(" ").every((w) => x.q.includes(w))).sort((a, b) => (plano(b.n) === q) - (plano(a.n) === q) || (b.d === "LIMA") - (a.d === "LIMA") || a.tx.localeCompare(b.tx)).slice(0, 6).map((x) => { const b = el("button", "hp-op", x.tx); b.type = "button"; b.onclick = () => { E.p = { ...x, aprox: true }; E.ver = 10; inp.value = x.tx; sug.replaceChildren(); pinta(); }; return b; }))); };
  bt.onclick = async () => {
    bt.disabled = true; est.textContent = "Buscando tu ubicación…";
    try { const p = await ubicar(); if (!enPeru(p.lat, p.lon)) { est.textContent = "Tu ubicación está fuera del Perú. Elige tu distrito."; } else { E.p = { ...p, aprox: false }; E.ver = 10; pinta(); } } catch (e) { est.textContent = MSG_UBIC[e?.code] || MSG_UBIC[2]; inp.focus(); } finally { bt.disabled = false; }
  };
  function pinta() {
    if (!E.p) { est.textContent = "Toca «Usar mi ubicación» o escribe tu distrito."; lista.replaceChildren(); return; }
    const l = cercanos(H, E.p, (x) => (!E.hosp || x.k !== "I-4") && (!E.es || /essalud/i.test(x.i || "")));
    est.textContent = !l.length ? "Ningún establecimiento con esos filtros." : E.p.aprox ? `Desde el centro de ${E.p.tx} (aproximado${E.p.r > 8 ? "; distrito extenso, la distancia real puede ser muy distinta: mejor usa tu ubicación" : ""}). Incluye distritos y regiones vecinas.` : `Desde tu ubicación${E.p.prec > 2000 ? ` (imprecisa: ±${dist(E.p.prec / 1000)})` : ""}. Incluye distritos y regiones vecinas.`;
    lista.replaceChildren(...l.slice(0, E.ver).map((x, i) => tarjeta({ ...x, camas: datoCamas(x, camas, H) }, { rotulo: i ? null : E.hosp || E.es ? "El más cercano con este filtro" : x.esp ? null : "El más cercano", clase: i ? "" : "hp-1", extra: E.p.aprox && x.u !== E.p.u && i === 0 ? `Está en ${bonito(x.t)}, pero queda más cerca.` : null })));
    const dud = E.p.aprox ? H.ests.filter((x) => !x.coord && x.u === E.p.u) : []; if (dud.length) lista.append(el("p", "hp-sub", "En tu distrito, con ubicación dudosa en el registro:"), ...dud.map((x) => tarjeta(x)));
    if (l.length > E.ver) { const b = el("button", "hp-btn", "Ver más"); b.type = "button"; b.onclick = () => { E.ver += 10; pinta(); }; lista.append(b); }
  }
  pinta();
}
if (typeof document !== "undefined") { const r = document.getElementById("hosp-app"); if (r) { if (!document.querySelector("link[data-hosp]")) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = new URL("../css/hospitales.css", import.meta.url).href; l.dataset.hosp = "1"; document.head.append(l); } montar(r); } }
