// Módulos de exploración: cada uno se monta solo si existe su contenedor. Sin dependencias.
const raiz = document.documentElement, esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TIL={ANCASH:"ÁNCASH",APURIMAC:"APURÍMAC",HUANUCO:"HUÁNUCO",JUNIN:"JUNÍN",MARTIN:"MARTÍN",ANCON:"ANCÓN",LURIN:"LURÍN",RIMAC:"RÍMAC",JESUS:"JESÚS",MARIA:"MARÍA",PACHACAMAC:"PACHACÁMAC",PERU:"PERÚ",VICTOR:"VÍCTOR",JOSE:"JOSÉ",ANDRES:"ANDRÉS",BELEN:"BELÉN",RAMON:"RAMÓN",JERONIMO:"JERÓNIMO",SEBASTIAN:"SEBASTIÁN"};
const T=s=>String(s).replace(/[A-ZÑ]+/g,w=>TIL[w]||w).toLowerCase().replace(/(^|[\s(.-])([a-záéíóúñ])/g,(m,a,b)=>a+b.toUpperCase()).replace(/ (De|Del|La|Las|Los|Y|El) /g,m=>m.toLowerCase());
const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const f = n => n == null || !isFinite(n) ? "—" : Math.round(n).toLocaleString("en-US").replace(/,/g, " ");
const f1 = (n, d = 1) => n == null || !isFinite(n) ? "—" : Number(n).toLocaleString("en-US", {minimumFractionDigits: d, maximumFractionDigits: d}).replace(/,/g, " ");
const r1 = n => Math.round(n * 10) / 10, css = v => getComputedStyle(raiz).getPropertyValue(v).trim();
const corto = n => n >= 1e4 ? r1(n / 1e3) + " mil" : n >= 10 || Number.isInteger(n) ? f(n) : f1(n);
const quieto = matchMedia("(prefers-reduced-motion:reduce)");
const cache = {}, J = n => cache[n] ||= fetch(`data/${n}.json`, {cache: "no-cache"}).then(r => { if (!r.ok) throw Error(n); return r.json(); }).catch(e => { delete cache[n]; throw e; });
const fecha = s => new Date(s + "T12:00").toLocaleDateString("es-PE", {day: "numeric", month: "long", year: "numeric"});
const sum = a => a.reduce((x, y) => x + y, 0);
const SIERRA = new Set(["CAJAMARCA","HUANCAVELICA","AYACUCHO","APURIMAC","CUSCO","PUNO","JUNIN","HUANUCO","PASCO"]), SELVA = new Set(["LORETO","AMAZONAS","SAN MARTIN","UCAYALI","MADRE DE DIOS"]);
const MAC = ["Costa", "Sierra", "Selva"], mac = d => SELVA.has(d) ? 2 : SIERRA.has(d) ? 1 : 0, CX = ["--x1", "--x2", "--x3"];
const CORTAS = {"MADRE DE DIOS": "M. de Dios", "HUANCAVELICA": "Huancavel."}, Tc = d => CORTAS[d] || T(d);
const RAY = "incompletas";

// ---------- tooltip propio
const tip = document.createElement("div"); tip.id = "x-tip"; tip.hidden = true; tip.setAttribute("aria-hidden", "true"); document.body.append(tip);
const tipOff = () => { if (!tip.hidden) { tip.hidden = true; document.querySelectorAll(".x-hl").forEach(e => e.remove()); } };
addEventListener("scroll", tipOff, {passive: true}); addEventListener("keydown", e => e.key === "Escape" && tipOff());
addEventListener("pointerdown", e => { if (!e.target.closest?.(".x-svg")) tipOff(); });
const paneles = new Set();
new MutationObserver(() => { tipOff(); paneles.forEach(p => p.pinta()); }).observe(raiz, {attributes: true, attributeFilter: ["data-tema"]});
let nid = 0;

// ---------- SVG: colores en línea (así el PNG sale igual)
const est = () => ({tinta: css("--tinta"), tenue: css("--tenue"), borde: css("--borde"), panel: css("--panel")});
const txt = (x, y, t, o = {}) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${o.a || "start"}" style="fill:${o.c || css("--tenue")};font:${o.b ? 700 : 400} ${o.s || 12}px system-ui,-apple-system,'Segoe UI',Roboto,sans-serif${o.halo ? `;stroke:${css("--panel")};stroke-width:4;paint-order:stroke` : ""}">${esc(t)}</text>`;
const lin = (x1, y1, x2, y2, c, w = 1, o = "") => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" style="stroke:${c};stroke-width:${w}" ${o}/>`;
const rec = (x, y, w, h, c, o = "") => w > 0 && h > 0 ? `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" style="fill:${c}" ${o}/>` : "";
const barH = (x, y, w, h, c) => { if (w <= 0) return ""; const r = Math.min(4, w); return `<path d="M${r1(x)} ${r1(y)}h${r1(w - r)}q${r1(r)} 0 ${r1(r)} ${r1(r)}v${r1(h - 2 * r)}q0 ${r1(r)} ${r1(-r)} ${r1(r)}h${r1(r - w)}z" style="fill:${c}"/>`; };
const barHi = (x, y, w, h, c) => { if (w <= 0) return ""; const r = Math.min(4, w); return `<path d="M${r1(x)} ${r1(y)}h${r1(r - w)}q${r1(-r)} 0 ${r1(-r)} ${r1(r)}v${r1(h - 2 * r)}q0 ${r1(r)} ${r1(r)} ${r1(r)}h${r1(w - r)}z" style="fill:${c}"/>`; };
const rayas = (id, c) => `<pattern id="${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.2" height="5" style="fill:${c}"/></pattern>`;
const marcas = (max, n = 4) => { if (!(max > 0)) return [0]; const b = 10 ** Math.floor(Math.log10(max / n)), p = [1, 2, 2.5, 5, 10].map(a => a * b).find(a => max / a <= n + .5) || b * 10, r = []; for (let v = 0; v <= max * 1.0001; v += p) r.push(+v.toPrecision(6)); return r; };
const llave = k => { const c = k.c; return k.t === "lin" ? `<path d="M1 6h16" style="stroke:${c};stroke-width:3" ${k.d ? 'stroke-dasharray="3 3"' : ""}/>` : k.t === "ray" ? `<rect x=".5" y=".5" width="17" height="11" rx="3" style="fill:none;stroke:${c}"/><path d="M3 11L12 1M8 11L17 1" style="stroke:${c};stroke-width:2"/>` : k.t === "pto" ? `<circle cx="9" cy="6" r="5.5" style="fill:${c}"/>` : `<rect width="18" height="12" rx="3" style="fill:${c}${k.o ? `;opacity:${k.o}` : ""}"/>`; };

const descarga = (blob, n) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = n; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3); };
async function aPNG(p) {
  const W = 960, k = 2, g0 = p.dibuja(W - 48), E = est(), c = document.createElement("canvas"), g = c.getContext("2d"), F = (s, b) => `${b || 400} ${s}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
  const parte = (t, font) => { g.font = font; const r = [""]; for (const w of String(t || "").split(" ")) { const q = r.at(-1) ? r.at(-1) + " " + w : w; g.measureText(q).width > W - 48 && r.at(-1) ? r.push(w) : r[r.length - 1] = q; } return r.filter(Boolean); };
  const tt = parte(p.tit(), F(24, 700)), ss = parte(p.sub(), F(15)), nn = [...parte(p.nota(), F(13)), ...parte(p.fuente(), F(13))], ley = g0.ley || [];
  const filas = [[]]; let x = 24; g.font = F(14); for (const l of ley) { const w = g.measureText(l.n).width + 44; if (x + w > W - 24) { filas.push([]); x = 24; } filas.at(-1).push([l, x]); x += w; }
  const H = 24 + tt.length * 30 + ss.length * 20 + (ley.length ? filas.length * 24 + 10 : 8) + g0.h + 16 + nn.length * 18 + 34;
  c.width = W * k; c.height = H * k; g.scale(k, k); g.fillStyle = E.panel; g.fillRect(0, 0, W, H);
  const img = (s, w, h) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`); });
  let y = 24; g.textBaseline = "top"; g.fillStyle = E.tinta; g.font = F(24, 700); for (const t of tt) { g.fillText(t, 24, y); y += 30; }
  g.fillStyle = E.tenue; g.font = F(15); for (const t of ss) { g.fillText(t, 24, y); y += 20; } y += 8;
  if (ley.length) { for (const r of filas) { for (const [l, lx] of r) { g.drawImage(await img(llave(l), 18, 12), lx, y + 2, 18, 12); g.fillStyle = E.tenue; g.font = F(14); g.fillText(l.n, lx + 24, y); } y += 24; } y += 2; }
  g.drawImage(await img(g0.svg, W - 48, g0.h), 24, y, W - 48, g0.h); y += g0.h + 16; g.fillStyle = E.tenue; g.font = F(13); for (const t of nn) { g.fillText(t, 24, y); y += 18; }
  g.fillText("unimauro.github.io/dengue-peru", 24, y + 4);
  return new Promise(r => c.toBlob(r, "image/png"));
}

/* panel(host,o): o.{id,tit,sub,nota,fuente,aria,csv} funciones; o.dibuja(w) → {svg,h,pts,ley,modo,paso,eje}.
   pts: {x,y,w,h,(r),t:[título,[valor,etiqueta,color?]...]}; modo "caja" | "x" | "cerca" */
function panel(host, o) {
  const fg = document.createElement("figure"), id = `x-p${++nid}`; fg.className = "x-fig";
  fg.innerHTML = `<figcaption><h3></h3><p></p></figcaption><div class="x-ctl-h"></div><div class="x-ley"></div><div class="x-svg" tabindex="0" role="group" aria-roledescription="gráfico interactivo"></div><p class="nota" data-r="nota"></p><p class="nota" data-r="fuente"></p><div class="x-acc"><button type="button" class="x-b" data-a="png">Descargar PNG</button><button type="button" class="x-b" data-a="csv">Descargar CSV</button></div><details><summary>Ver como tabla</summary><div class="x-tab" tabindex="0" role="region"></div></details><div class="x-sr" role="status" aria-live="polite"></div>`;
  host.append(fg);
  const q = s => fg.querySelector(s), caja = q(".x-svg"), ley = q(".x-ley"), vivo = q(".x-sr"), det = q("details"); let G = null, i = -1;
  const p = {fg, ctl: q(".x-ctl-h"), dibuja: o.dibuja, tit: o.tit, sub: o.sub || (() => ""), nota: o.nota || (() => ""), fuente: o.fuente, pinta(rap) {
    const w = Math.floor(caja.clientWidth); if (!w) return; G = o.dibuja(w);
    caja.innerHTML = `<svg viewBox="0 0 ${w} ${G.h}" role="img" aria-label="${esc(o.aria())}">${G.svg}</svg>`; if (rap) return; i = -1; tipOff();
    q("h3").textContent = p.tit(); q("figcaption p").textContent = p.sub(); q("[data-r=nota]").textContent = p.nota(); q("[data-r=fuente]").textContent = p.fuente();
    ley.innerHTML = (G.ley || []).map(l => `<span><svg viewBox="0 0 18 12" aria-hidden="true">${llave(l)}</svg>${esc(l.n)}</span>`).join(""); ley.hidden = !G.ley?.length;
    caja.setAttribute("aria-label", `${p.tit()}. Usa las flechas para recorrer los valores.`); q(".x-tab").setAttribute("aria-label", "Tabla: " + p.tit()); if (det.open) tabla();
  }, marca(k) { muestra(k); }};
  const tabla = () => { const [c, ...r] = o.csv(); q(".x-tab").innerHTML = `<table><thead><tr>${c.map(x => `<th scope="col">${esc(x)}</th>`).join("")}</tr></thead><tbody>${r.map(x => `<tr>${x.map(v => `<td>${esc(typeof v === "number" && !Number.isInteger(v) ? f1(v, 2) : v ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table>`; };
  det.ontoggle = () => det.open && tabla();
  function muestra(k, ev, voz) {
    const a = G?.pts?.[k]; if (!a) return tipOff(); i = k; document.querySelectorAll(".x-hl").forEach(e => e.remove());
    const E = est(), s = caja.querySelector("svg"), b = s.getBoundingClientRect();
    s.insertAdjacentHTML("beforeend", `<g class="x-hl" style="pointer-events:none">${G.modo === "x" ? lin(a.x + a.w / 2, G.y0 ?? 0, a.x + a.w / 2, G.y1 ?? G.h, E.tinta) : a.r ? `<circle cx="${a.x + a.w / 2}" cy="${a.y + a.h / 2}" r="${a.r + 3}" style="fill:none;stroke:${E.tinta};stroke-width:2"/>` : `<rect x="${a.x - 1}" y="${a.y - 1}" width="${a.w + 2}" height="${a.h + 2}" rx="3" style="fill:none;stroke:${E.tinta};stroke-width:2"/>`}</g>`);
    tip.innerHTML = `<b>${esc(a.t[0])}</b>` + a.t.slice(1).map(l => Array.isArray(l) ? `<div>${l[2] ? `<i style="background:${l[2]}"></i>` : ""}<strong>${esc(l[0])}</strong> ${esc(l[1])}</div>` : `<div>${esc(l)}</div>`).join("");
    tip.hidden = false; const tw = tip.offsetWidth, th = tip.offsetHeight, cx = ev ? ev.clientX : b.left + a.x + a.w / 2, cy = ev ? ev.clientY : b.top + (G.modo === "x" ? 40 : a.y);
    tip.style.left = Math.max(6, Math.min(innerWidth - tw - 6, cx + 14 + tw > innerWidth ? cx - tw - 14 : cx + 14)) + "px"; tip.style.top = Math.max(6, Math.min(innerHeight - th - 6, cy - th - 14 < 6 ? cy + 18 : cy - th - 14)) + "px";
    if (voz) vivo.textContent = a.t.map(l => Array.isArray(l) ? l[0] + " " + l[1] : l).join(". ");
  }
  function busca(e) {
    const s = caja.querySelector("svg"); if (!G?.pts?.length || !s) return -1; const b = s.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let m = -1, md = Infinity;
    G.pts.forEach((a, k) => { const cx = a.x + a.w / 2, cy = a.y + a.h / 2, d = G.modo === "x" ? Math.abs(cx - x) : G.modo === "cerca" ? Math.max(0, Math.hypot(cx - x, cy - y) - (a.r || 0) * .6) : x >= a.x - 1 && x < a.x + a.w + 1 && y >= a.y - 1 && y < a.y + a.h + 1 ? 0 : Infinity; if (d < md) { md = d; m = k; } });
    return md <= (G.modo === "x" ? 60 : G.modo === "cerca" ? 24 : 0) ? m : -1;
  }
  const mueve = e => { if (e.pointerType !== "mouse" && e.type === "pointermove" && !e.buttons && !e.pressure) return; const k = busca(e); k < 0 ? tipOff() : muestra(k, e); };
  caja.onpointermove = mueve; caja.onpointerdown = mueve; caja.onpointerleave = e => { if (e.pointerType === "mouse") tipOff(); };
  caja.onclick = e => { const k = busca(e); if (k >= 0 && o.elige) o.elige(G.pts[k]); };
  caja.onblur = tipOff;
  caja.onkeydown = e => { const n = G?.pts?.length; if (!n) return; const ps = G.paso || 1, d = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: ps, ArrowUp: -ps}[e.key];
    let k; if (d) k = i < 0 ? 0 : i + d < 0 || i + d >= n ? i : i + d; else if (e.key === "Home") k = 0; else if (e.key === "End") k = n - 1; else if ((e.key === "Enter" || e.key === " ") && o.elige && i >= 0) { e.preventDefault(); return o.elige(G.pts[i]); } else return; e.preventDefault(); muestra(k, null, true); };
  fg.querySelector(".x-acc").onclick = async e => { const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.a === "csv") { const c = w => { let v = String(w ?? ""); if (typeof w !== "number" && /^\s*[=+\-@]/.test(v)) v = "'" + v; return /[",\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; }; return descarga(new Blob(["﻿" + [...o.csv(), [], [p.fuente()], [p.nota()]].map(r => r.map(c).join(",")).join("\n")], {type: "text/csv;charset=utf-8"}), o.id + ".csv"); }
    b.disabled = true; try { descarga(await aPNG(p), o.id + ".png"); } catch { vivo.textContent = "No se pudo crear la imagen."; b.textContent = "PNG no disponible"; } b.disabled = false; };
  let wa = 0; new ResizeObserver(() => { const w = Math.floor(caja.clientWidth); if (w && w !== wa) { wa = w; requestAnimationFrame(() => p.pinta()); } }).observe(caja);
  paneles.add(p); return p;
}
const boton = (t, pr, dat = "") => `<button type="button" class="x-b" aria-pressed="${!!pr}" ${dat}>${t}</button>`;
const prende = (c, b) => c.querySelectorAll("[aria-pressed]").forEach(k => k.setAttribute("aria-pressed", k === b));
const FTE = N => `Fuente: CDC-MINSA, sala diaria de dengue. Corte ${fecha(N.corte.fin_se)}, ${N.corte.hora}; semana epidemiológica ${N.corte.se} en curso. Casos confirmados y probables.`;
const INC = N => `Semanas ${N.corte.se - 2} a ${N.corte.se}: incompletas por retraso de notificación; todavía van a subir y una caída ahí no es una mejora.`;
const ejeSE = (X, y, n) => [1, 10, 20, 30, 40, 50].filter(w => w <= n).map(w => txt(X(w), y, w === 1 ? "SE 1" : w, {a: "middle"})).join("");

// ---------- 1. mapa de calor
async function calor(host) {
  const [N, D] = await Promise.all([J("nacional"), J("departamentos")]), SE = N.corte.se, LC = SE - 3, A = N.corte.anio, LIM = [0, 1, 5, 15, 40], NIV = ["sin casos", "menos de 1", "1 a 4.9", "5 a 14.9", "15 a 39.9", "40 o más"], UMB = 3;
  const R = D.map(d => { const ts = d.sem.map(c => c / d.pob * 1e5); let k = LC; while (k > 0 && ts[k - 1] >= UMB) k--; return {...d, ts, ini: ts[LC - 1] >= UMB ? k + 1 : 99}; }); let ord = "tasa";
  const orden = () => [...R].sort((a, b) => ord === "ini" ? a.ini - b.ini || b.tasa - a.tasa : ord === "n" ? T(a.d).localeCompare(T(b.d)) : b.tasa - a.tasa);
  const p = panel(host, {id: "dengue-calor-region-semana", tit: () => `Cada región, semana a semana en ${A}`, sub: () => "Casos por 100 mil habitantes en cada semana epidemiológica" + (ord === "ini" ? `. Orden: semana desde la que supera ${UMB} por 100 mil sin interrupción hasta la SE ${LC}` : ""), nota: () => INC(N), fuente: () => FTE(N), aria: () => `Mapa de calor de casos por 100 mil por región y semana de ${A}`,
    csv: () => [["region", "semana", "casos", "por_100mil", "incompleta"], ...orden().flatMap(d => d.sem.map((c, i) => [T(d.d), i + 1, c, d.ts[i], i + 1 > LC ? "si" : "no"]))],
    dibuja(w) { const O = orden(), l = w < 500 ? 84 : 112, h = 18, cw = (w - l - 4) / SE, E = est(), C = [0, 1, 2, 3, 4, 5].map(i => css("--h" + i)), g = cw > 7 ? 1.5 : .6, pts = []; let s = `<defs>${rayas("rc", E.panel)}</defs>`;
      O.forEach((d, j) => { const y = j * (h + 2); s += txt(l - 6, y + 13, w < 500 ? Tc(d.d) : T(d.d), {a: "end"}); d.ts.forEach((v, i) => { const x = l + i * cw, n = v === 0 ? 0 : LIM.filter(u => v >= u).length; s += rec(x, y, cw - g, h, C[n]); if (i >= LC) s += rec(x, y, cw - g, h, "url(#rc)");
          pts.push({x, y, w: cw - g, h, t: [`${T(d.d)} · SE ${i + 1}`, [f1(v), "por 100 mil"], [f(d.sem[i]), "casos"], [f1(d.tasa), "por 100 mil en el año"], ...(ord === "ini" && d.ini < 99 ? [`Subida sostenida desde la SE ${d.ini}`] : []), ...(i >= LC ? ["Semana incompleta: subirá"] : [])]}); });
        if (ord === "ini" && d.ini < 99) s += `<path d="M${r1(l + (d.ini - 1) * cw)} ${y}v${h}" style="stroke:${E.tinta};stroke-width:2.5"/>`; });
      const y = O.length * (h + 2); s += ejeSE(k => l + (k - .5) * cw, y + 14, SE); return {svg: s, h: y + 20, pts, paso: SE, modo: "caja", ley: [...NIV.map((n, i) => ({n, c: C[i]})), {n: RAY, c: E.tenue, t: "ray"}, ...(ord === "ini" ? [{n: "inicio de la subida", c: E.tinta, t: "lin"}] : [])]}; }});
  p.ctl.innerHTML = `<div class="x-ctl" role="group" aria-label="Ordenar">${boton("Mayor tasa", 1, 'data-o="tasa"')}${boton("Subió primero", 0, 'data-o="ini"')}${boton("A–Z", 0, 'data-o="n"')}</div>`;
  p.ctl.onclick = e => { const b = e.target.closest("[data-o]"); if (b) { ord = b.dataset.o; prende(p.ctl, b); p.pinta(); } };
}

// ---------- 2. carrera
async function carrera(host) {
  const [N, D] = await Promise.all([J("nacional"), J("departamentos")]), SE = N.corte.se, LC = SE - 3, A = N.corte.anio, TOP = 12; let t = SE, tasa = false, vel = 1, anda = false, raf = 0, ant = 0, yy = {};
  const R = D.map(d => { const a = [0]; d.sem.forEach(c => a.push(a.at(-1) + c)); return {d: d.d, k: mac(d.d), pob: d.pob, a}; });
  const v = (r, s) => { const i = Math.floor(s), x = r.a[i] + (s - i) * ((r.a[i + 1] ?? r.a[i]) - r.a[i]); return tasa ? x / r.pob * 1e5 : x; };
  const num = x => tasa ? f1(x) : f(x), uni = () => tasa ? "por 100 mil" : "casos";
  const pinta = (w, suave) => { const O = R.map(r => ({...r, v: v(r, t), b: v(r, Math.min(t, LC))})).sort((a, b) => b.v - a.v), M = Math.max(O[0].v, tasa ? 10 : 50), l = w < 500 ? 92 : 124, rt = 62, h = 20, al = 30, E = est(), X = x => x / M * (w - l - rt), pts = [], ch = w < 500, H = TOP * al + (ch ? 90 : 48); let s = `<defs>${CX.map((c, i) => rayas("rk" + i, css(c))).join("")}</defs>`;
    for (const m of marcas(M, w < 500 ? 3 : 5)) s += lin(l + X(m), 20, l + X(m), 20 + TOP * al, E.borde) + txt(l + X(m), 13, corto(m), {a: "middle"});
    O.forEach((r, j) => { const y0 = 22 + j * al; yy[r.d] = suave && yy[r.d] != null ? yy[r.d] + (y0 - yy[r.d]) * .18 : y0; const y = suave ? yy[r.d] : y0; if (y > 22 + (TOP - .4) * al) return; const c = css(CX[r.k]), b = X(r.b), z = X(r.v);
      s += txt(l - 6, y + 15, w < 500 ? Tc(r.d) : T(r.d), {a: "end", c: E.tinta}); s += barH(l, y, b, h, c); if (z - b > .4) s += `<rect x="${r1(l + b + 1)}" y="${r1(y + .5)}" width="${r1(Math.max(.5, z - b - 1))}" height="${h - 1}" style="fill:url(#rk${r.k});stroke:${c}"/>`; s += txt(l + z + 6, y + 15, num(r.v), {c: E.tinta, b: 1});
      if (j < TOP) pts.push({x: 0, y, w, h, t: [`${T(r.d)} · hasta la SE ${Math.round(t)}`, [num(r.v), tasa ? "por 100 mil acumulados" : "casos acumulados"], ...(t > LC ? [[num(r.v - r.b), `de las SE ${LC + 1} en adelante, incompletas`]] : [])]}); });
    const tt = sum(R.map(r => r.a[Math.round(t)])); s += (ch ? "" : `<rect x="${w - 168}" y="${H - 92}" width="168" height="66" style="fill:${E.panel};opacity:.82"/>`) + txt(ch ? w - 160 : w - 8, ch ? H - 32 : H - 58, `SE ${Math.round(t)}`, {a: "end", s: 32, b: 1, c: E.tinta}) + txt(w - 8, H - (ch ? 34 : 36), `${f(tt)} casos en el país`, {a: "end", s: 13, c: E.tinta});
    return {svg: s, h: H - 22, pts, modo: "caja", ley: [...MAC.map((n, i) => ({n, c: css(CX[i])})), {n: RAY, c: E.tenue, t: "ray"}]}; };
  let suave = false;
  const p = panel(host, {id: "dengue-como-avanzo", tit: () => `Cómo avanzó el dengue en ${A}`, sub: () => `Las ${TOP} regiones con más ${uni()} acumulados, desde la semana 1`, nota: () => INC(N) + " El color es la macrorregión de la región completa, no del distrito.", fuente: () => FTE(N), aria: () => `Barras de casos acumulados por región hasta la semana ${Math.round(t)}`,
    csv: () => [["region", "macrorregion", "semana", "casos_acumulados", "acumulado_por_100mil", "incompleta"], ...R.flatMap(r => r.a.slice(1).map((c, i) => [T(r.d), MAC[r.k], i + 1, c, c / r.pob * 1e5, i + 1 > LC ? "si" : "no"]))], dibuja: w => pinta(w, suave)});
  p.ctl.innerHTML = `<div class="x-ctl"><button type="button" class="x-b x-play">▶ Iniciar</button><input type="range" min="1" max="${SE}" step="1" value="${SE}" aria-label="Semana epidemiológica"></div><div class="x-ctl"><label>Velocidad <select aria-label="Velocidad"><option value=".5">Lenta</option><option value="1" selected>Normal</option><option value="2.5">Rápida</option></select></label>${boton("Casos", 1, 'data-t="0"')}${boton("Por 100 mil", 0, 'data-t="1"')}</div>`;
  const pl = p.ctl.querySelector(".x-play"), rg = p.ctl.querySelector("input"), voz = () => rg.setAttribute("aria-valuetext", `Semana ${Math.round(t)}${t > LC ? ", incompleta" : ""}`); voz();
  const para = () => { anda = false; suave = false; cancelAnimationFrame(raf); t = Math.round(t); pl.textContent = t >= SE ? "▶ Repetir" : "▶ Seguir"; p.pinta(); voz(); };
  const cuadro = ts => { if (!anda) return; const dt = Math.max(0, Math.min(80, ts - ant)), red = quieto.matches; if (red) { if (ts - ant >= 900 / vel) { ant = ts; t = Math.min(SE, Math.floor(t) + 1); p.pinta(true); } } else { ant = ts; t = Math.min(SE, t + dt / 1000 * 2.4 * vel); suave = true; p.pinta(true); } rg.value = Math.round(t); if (t >= SE) return para(); raf = requestAnimationFrame(cuadro); };
  pl.onclick = () => { if (anda) return para(); if (t >= SE) { t = 1; yy = {}; } anda = true; tipOff(); pl.textContent = "❚❚ Pausa"; ant = performance.now(); raf = requestAnimationFrame(cuadro); };
  rg.oninput = () => { const n = +rg.value; if (anda) para(); t = n; yy = {}; voz(); p.pinta(); pl.textContent = t >= SE ? "▶ Repetir" : "▶ Seguir"; };
  p.ctl.querySelector("select").onchange = e => vel = +e.target.value;
  p.ctl.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (b) { tasa = b.dataset.t === "1"; yy = {}; prende(p.ctl, b); p.pinta(); } });
  new IntersectionObserver(es => { if (!es.at(-1).isIntersecting && anda) para(); }).observe(p.fg);
}

// ---------- 3. comparador
async function compara(host) {
  const [N, D, H] = await Promise.all([J("nacional"), J("departamentos"), J("historico_depa")]), SE = N.corte.se, LC = SE - 3, A = N.corte.anio, Y = Array.from({length: 11}, (_, i) => String(2015 + i)), NS = 52;
  const cuant = (a, q) => { const s = [...a].sort((x, y) => x - y), k = (s.length - 1) * q, i = Math.floor(k); return s[i] + (k - i) * ((s[i + 1] ?? s[i]) - s[i]); };
  const R = Object.fromEntries(D.map(d => [d.d, {d: d.d, pob: d.pob, sem: d.sem, q: Array.from({length: NS}, (_, w) => { const a = Y.map(y => H[d.d]?.[y]?.[w] ?? 0); return [cuant(a, .25), cuant(a, .5), cuant(a, .75)]; })}]));
  const sel = [null, null, null]; [...D].sort((a, b) => b.tasa_se - a.tasa_se).slice(0, 3).forEach((d, i) => sel[i] = d.d); let tasa = true;
  const val = (r, c) => tasa ? c / r.pob * 1e5 : c, num = x => tasa ? f1(x) : f(x), act = () => sel.map((d, i) => d && {...R[d], i}).filter(Boolean);
  const p = panel(host, {id: "dengue-compara-regiones", tit: () => act().length ? act().map(r => T(r.d)).join(", ").replace(/, ([^,]*)$/, " y $1") + `: ${A} frente a su historia` : "Elige hasta tres regiones", sub: () => `${tasa ? "Casos por 100 mil habitantes" : "Casos"} por semana. Detrás, 2015 a 2025: línea de puntos = mediana; franja = la mitad central de los años (p25 a p75)`, nota: () => INC(N) + " Historia: otra base (CDC-MINSA, datos abiertos); un año sin registros en la región se cuenta como cero y la tasa usa la población actual en todos los años.", fuente: () => FTE(N), aria: () => `Curvas semanales de ${act().map(r => T(r.d)).join(", ")} en ${A} con rango histórico`,
    csv: () => [["region", "semana", `casos_${A}`, `por_100mil_${A}`, "incompleta", "hist_p25", "hist_mediana", "hist_p75"], ...act().flatMap(r => r.q.map((q, i) => [T(r.d), i + 1, r.sem[i] ?? "", r.sem[i] == null ? "" : r.sem[i] / r.pob * 1e5, i < SE && i >= LC ? "si" : "no", ...q]))],
    dibuja(w) { const l = 46, h = w < 500 ? 280 : 360, b = h - 24, tp = 18, rs = act(), E = est(), M = Math.max(tasa ? 1 : 5, ...rs.flatMap(r => [...r.sem, ...r.q.map(q => q[2])].map(c => val(r, c)))) * 1.06, X = k => l + (k - 1) / (NS - 1) * (w - l - 12), Yy = v => b - v / M * (b - tp); let s = `<defs>${rayas("ri", E.borde)}</defs>`;
      for (const m of marcas(M)) s += lin(l, Yy(m), w - 12, Yy(m), E.borde) + txt(l - 6, Yy(m) + 4, corto(m), {a: "end"});
      s += rec(X(LC + .5), tp, X(Math.min(NS, SE + .5)) - X(LC + .5), b - tp, "url(#ri)", 'opacity=".7"') + txt(X(LC), tp - 5, RAY, {a: w < 500 ? "end" : "start"});
      const cam = a => a.map(([x, y], i) => `${i ? "L" : "M"}${r1(x)} ${r1(y)}`).join("");
      for (const r of rs) { const c = css(CX[r.i]); s += `<path d="${cam([...r.q.map((q, i) => [X(i + 1), Yy(val(r, q[2]))]), ...r.q.map((q, i) => [X(i + 1), Yy(val(r, q[0]))]).reverse()])}Z" style="fill:${c};opacity:.16"/><path d="${cam(r.q.map((q, i) => [X(i + 1), Yy(val(r, q[1]))]))}" style="fill:none;stroke:${c};stroke-width:1.5;opacity:.85" stroke-dasharray="2 4"/>`; }
      for (const r of rs) { const c = css(CX[r.i]), P = r.sem.map((v, i) => [X(i + 1), Yy(val(r, v))]), u = P[LC - 1]; s += `<path d="${cam(P.slice(LC - 1))}" style="fill:none;stroke:${c};stroke-width:2;opacity:.4" stroke-dasharray="4 3"/><path d="${cam(P.slice(0, LC))}" style="fill:none;stroke:${c};stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round"/><circle cx="${r1(u[0])}" cy="${r1(u[1])}" r="4.5" style="fill:${c};stroke:${E.panel};stroke-width:2"/>`; }
      let last = -99; for (const r of [...rs].map(r => ({r, y: Yy(val(r, r.sem[LC - 1]))})).sort((a, z) => a.y - z.y)) if (r.y - last > 15) { s += txt(X(LC) - 9, r.y - 4, T(r.r.d), {a: "end", c: E.tinta, b: 1, halo: 1}); last = r.y; }
      s += ejeSE(X, h - 6, NS); const pts = rs.length ? Array.from({length: NS}, (_, i) => ({x: X(i + 1) - 2, y: tp, w: 4, h: b - tp, t: [`Semana ${i + 1}`, ...rs.map(r => [r.sem[i] == null ? "—" : num(val(r, r.sem[i])), `${T(r.d)} · mediana ${num(val(r, r.q[i][1]))} (${num(val(r, r.q[i][0]))} a ${num(val(r, r.q[i][2]))})`, css(CX[r.i])]), ...(i >= LC && i < SE ? ["Semana incompleta: subirá"] : [])]})) : [];
      return {svg: s, h, pts, modo: "x", y0: tp, y1: b, ley: [...rs.map(r => ({n: T(r.d), c: css(CX[r.i]), t: "lin"})), ...(rs.length ? [{n: "mediana 2015-2025", c: E.tenue, t: "lin", d: 1}, {n: "p25 a p75", c: E.tenue, o: .3}] : []), {n: RAY, c: E.tenue, t: "ray"}]}; }});
  const chips = () => { const n = act().length; p.ctl.innerHTML = `<div class="x-ctl" role="group" aria-label="Medida">${boton("Por 100 mil", tasa, 'data-t="1"')}${boton("Casos", !tasa, 'data-t="0"')}</div><p class="nota">${n >= 3 ? "Quita una región (×) para elegir otra." : `Elige hasta tres regiones (${n} de 3).`}</p><div class="x-chips" role="group" aria-label="Regiones, hasta tres">${D.map(d => d.d).sort((a, b) => (sel.includes(b) - sel.includes(a)) || T(a).localeCompare(T(b))).map(d => { const k = sel.indexOf(d); return `<button type="button" class="x-b" aria-pressed="${k >= 0}" data-d="${esc(d)}" ${k < 0 && n >= 3 ? "disabled" : ""}>${k >= 0 ? `<i style="background:var(${CX[k]})"></i>` : ""}${esc(T(d))}${k >= 0 ? " ×" : ""}</button>`; }).join("")}</div>`; }; chips();
  p.ctl.onclick = e => { const b = e.target.closest("button"); if (!b) return; const {d, t} = b.dataset; if (t) tasa = t === "1"; else { const k = sel.indexOf(d), v = sel.indexOf(null); if (k >= 0) sel[k] = null; else if (v >= 0) sel[v] = d; } chips(); p.pinta(); [...p.ctl.querySelectorAll("button")].find(x => d ? x.dataset.d === d : x.dataset.t === t)?.focus({preventScroll: true}); };
}

// ---------- 4. distritos
async function burbujas(host) {
  const [N, X0] = await Promise.all([J("nacional"), J("distritos")]), A = N.corte.anio, X = X0.filter(x => x.c > 0 && x.t > 0).map(x => ({...x, k: mac(x.d), pob: x.c / x.t * 1e5})).sort((a, b) => b.pob - a.pob), on = [1, 1, 1]; let sel = null;
  const mx = Math.max(...X.map(x => x.c)), mt = Math.max(...X.map(x => x.t)), ti = Math.min(...X.map(x => x.t)), PM = Math.max(...X.map(x => x.pob)), l10 = Math.log10;
  const p = panel(host, {id: "dengue-distritos", tit: () => "Los distritos: cuántos casos y qué tan concentrados", sub: () => `${f(X.length)} distritos con casos en ${A}. A la derecha, más casos; arriba, más casos por 100 mil. El tamaño es la población`, nota: () => `Escalas logarítmicas: cada marca multiplica por diez. No se dibujan los ${f(X0.length - X.length)} distritos sin casos. En distritos pequeños, pocos casos dan tasas muy altas. Población estimada a partir de casos y tasa. El color es la macrorregión de la región completa: los distritos de ceja de selva de Junín, Cusco, Pasco o Huánuco van en «Sierra».`, fuente: () => FTE(N), aria: () => `Dispersión de ${X.length} distritos por casos y casos por 100 mil`,
    csv: () => [["ubigeo", "distrito", "provincia", "region", "macrorregion", "casos", "por_100mil", "fallecidos"], ...[...X].sort((a, b) => b.c - a.c).map(x => [x.u, T(x.n), T(x.p), T(x.d), MAC[x.k], x.c, x.t, x.f])],
    elige: a => { sel = a.u; pinta2(); },
    dibuja(w) { const l = 46, h = w < 500 ? 380 : 480, b = h - 38, tp = 20, E = est(), lo = l10(ti) - .1, hi = l10(mt) + .12, xM = l10(mx) + .12, Xx = v => l + 12 + l10(v) / xM * (w - l - 28), Yy = v => b - (l10(v) - lo) / (hi - lo) * (b - tp), rm = w < 500 ? 15 : 22, pts = []; let s = "";
      for (let e = 0; e <= xM; e++) s += lin(Xx(10 ** e), tp, Xx(10 ** e), b, E.borde) + txt(Xx(10 ** e), b + 16, f(10 ** e), {a: "middle"});
      for (let e = Math.ceil(lo); e <= hi; e++) s += lin(l, Yy(10 ** e), w - 4, Yy(10 ** e), E.borde) + txt(l - 5, Yy(10 ** e) + 4, e < 0 ? String(10 ** e) : f(10 ** e), {a: "end"});
      s += txt(w - 6, h - 5, "casos en el año →", {a: "end"}) + txt(2, 12, "↑ por 100 mil"); let top = "";
      for (const x of X) { if (!on[x.k] && x.u !== sel) continue; const r = Math.max(3.5, Math.sqrt(x.pob / PM) * rm), cx = Xx(x.c), cy = Yy(x.t), es = x.u === sel, c = css(CX[x.k]), o = `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" style="fill:${c};fill-opacity:${es ? 1 : sel ? .28 : .72};stroke:${es ? E.tinta : E.panel};stroke-width:${es ? 3 : 1.2}"/>`;
        if (es) top = o + `<text x="${r1(cx > w * .6 ? cx - r - 6 : cx + r + 6)}" y="${r1(cy + 5)}" text-anchor="${cx > w * .6 ? "end" : "start"}" style="fill:${E.tinta};stroke:${E.panel};stroke-width:4;paint-order:stroke;font:700 14px system-ui,sans-serif">${esc(T(x.n))}</text>`; else s += o;
        pts.push({u: x.u, x: cx - r, y: cy - r, w: 2 * r, h: 2 * r, r, t: [T(x.n), `${T(x.p)}, ${T(x.d)} · ${MAC[x.k]}`, [f(x.c), "casos"], [f1(x.t), "por 100 mil"], [f(x.f), "fallecidos, incluye en investigación"]]}); }
      return {svg: s + top, h, pts, modo: "cerca", ley: MAC.map((n, i) => ({n, c: css(CX[i]), t: "pto"}))}; }});
  p.ctl.innerHTML = `<div class="x-ctl"><input type="search" placeholder="Busca un distrito" aria-label="Busca un distrito" autocomplete="off"><div role="group" aria-label="Mostrar" class="x-sug">${MAC.map((m, i) => boton(`<i style="background:var(${CX[i]})"></i>${m}`, 1, `data-k="${i}"`)).join("")}</div></div><div class="x-sug" data-s role="group" aria-label="Distritos encontrados"></div><p class="nota" data-f aria-live="polite"></p>`;
  const q = p.ctl.querySelector("input"), sg = p.ctl.querySelector("[data-s]"), fi = p.ctl.querySelector("[data-f]");
  const pinta2 = () => { const x = X.find(k => k.u === sel); fi.textContent = x ? `${T(x.n)} (${T(x.d)}): ${f(x.c)} casos, ${f1(x.t)} por 100 mil. Puesto ${f(X.filter(k => k.t > x.t).length + 1)} de ${f(X.length)} por tasa.` : ""; p.pinta(); };
  q.oninput = () => { const t = norm(q.value.trim()); fi.textContent = ""; if (!t) { sg.innerHTML = ""; sel = null; return pinta2(); } const r = X.filter(x => norm(T(x.n)).includes(t)).sort((a, b) => norm(T(b.n)).startsWith(t) - norm(T(a.n)).startsWith(t) || b.c - a.c).slice(0, 6); sg.innerHTML = r.length ? r.map(x => `<button type="button" class="x-b" data-u="${esc(x.u)}">${esc(T(x.n))} · ${esc(T(x.d))}</button>`).join("") : `<span class="nota">Sin casos en ${A} o el nombre no coincide.</span>`; };
  q.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); sg.querySelector("button")?.click(); } };
  p.ctl.addEventListener("click", e => { const u = e.target.closest("[data-u]"), k = e.target.closest("[data-k]"); if (u) { sel = u.dataset.u; sg.innerHTML = ""; q.value = T(X.find(x => x.u === sel).n); pinta2(); } if (k) { const i = +k.dataset.k; on[i] ^= 1; if (!on.some(Boolean)) on[i] = 1; k.setAttribute("aria-pressed", !!on[i]); p.pinta(); } });
}

// ---------- 5. niños y edades
async function ninos(host) {
  const [N, D, Ed] = await Promise.all([J("nacional"), J("departamentos"), J("edades")]), A = N.corte.anio, E5 = N.edad_sexo.slice(0, 5), tc = sum(E5.map(x => x.q_cne)), td = sum(E5.map(x => x.q_def));
  const NOM = ["Niños", "Adolescentes", "Jóvenes", "Adultos", "Adultos mayores"], RAN = ["0 a 11", "12 a 17", "18 a 29", "30 a 59", "60 y más"], et = i => `${NOM[i]} (${RAN[i]})`, EC = [0, 1, 2, 3, 4].map(i => "--e" + i);
  const P = E5.map((x, i) => ({i, c: x.q_cne, d: x.q_def, pc: x.q_cne / tc * 100, pd: x.q_def / td * 100, t: x.q_cne_t, l: x.q_def / x.q_cne * 1000})), men = P[0].c + P[1].c, md = P[0].d + P[1].d, mt = P.reduce((a, b) => b.t > a.t ? b : a), ml = P.reduce((a, b) => b.l > a.l ? b : a);
  const NF = `Fallecidos = confirmados y en investigación (${f(td)}; ${f(N.fallecidos)} confirmados y ${f(N.en_investigacion)} en investigación).`;
  host.insertAdjacentHTML("beforeend", `<div class="x-kpis">${[["--e0", f(P[0].c), `niños de 0 a 11 años con dengue en ${A}: ${f1(P[0].pc)} % de los casos`], ["--e1", f(P[1].c), `adolescentes de 12 a 17 años: ${f1(P[1].t)} por 100 mil`], ["--x1", `${Math.round(men / tc * 100)} %`, "de los casos tiene menos de 18 años"], ["--x2", f(md), `fallecidos menores de 18 (${f(P[0].d)} niños y ${f(P[1].d)} adolescentes): ${f1(md / td * 100)} % del total, incluye en investigación`]].map(([c, b, s]) => `<div class="x-kpi" style="--c:var(${c})"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join("")}</div><div class="x-dos" data-a></div><div class="x-base"><b>Desde aquí, otra base: ${Ed.cobertura[0]} a ${Ed.cobertura[1]}.</b> Los gráficos de abajo usan el registro histórico del CDC-MINSA. No incluyen ${A} y no se deben sumar ni comparar directamente con la sala diaria de arriba.</div><div data-ctl></div><div class="x-dos" data-b></div>`);
  const ha = host.querySelector("[data-a]"), hb = host.querySelector("[data-b]"), hc = host.querySelector("[data-ctl]");
  panel(ha, {id: "dengue-edad-tasa", tit: () => `${NOM[mt.i]}: el grupo con más casos por 100 mil en ${A}`, sub: () => "Casos por 100 mil personas de cada etapa de vida", fuente: () => FTE(N), aria: () => "Casos por 100 mil por etapa de vida", csv: () => [["etapa", "edad", "casos", "por_100mil"], ...P.map(x => [NOM[x.i], RAN[x.i], x.c, x.t])],
    dibuja(w) { const al = 52, l = 4, M = mt.t, E = est(), pts = []; let s = ""; P.forEach((x, j) => { const y = j * al, z = x.t / M * (w - 90); s += txt(l, y + 15, et(x.i), {c: E.tinta, s: 13}) + barH(l, y + 21, z, 20, css(EC[x.i])) + txt(l + z + 8, y + 36, f1(x.t), {c: E.tinta, b: 1, s: 14}); pts.push({x: l, y, w: w - 8, h: al - 6, t: [et(x.i), [f1(x.t), "por 100 mil"], [f(x.c), "casos"], [f1(x.pc) + " %", "de los casos"]]}); }); return {svg: s, h: al * 5, pts, modo: "caja"}; }});
  panel(ha, {id: "dengue-edad-fallecidos", tit: () => `${NOM[ml.i]}: ${f1(ml.pc)} % de los casos, ${f1(ml.pd)} % de los fallecidos`, sub: () => `Qué parte de los casos y de los fallecidos de ${A} pone cada etapa de vida`, nota: () => NF + " Se calcula sobre casos notificados: no es el riesgo individual de una persona.", fuente: () => FTE(N), aria: () => "Porcentaje de casos y de fallecidos por etapa de vida", csv: () => [["etapa", "edad", "casos", "pct_casos", "fallecidos_conf_e_investigacion", "pct_fallecidos", "fallecidos_por_1000_casos"], ...P.map(x => [NOM[x.i], RAN[x.i], x.c, x.pc, x.d, x.pd, x.l])],
    dibuja(w) { const al = 58, M = Math.max(...P.flatMap(x => [x.pc, x.pd])), E = est(), a = css("--x1"), b = css("--x2"), pts = []; let s = ""; P.forEach((x, j) => { const y = j * al, K = v => v / M * (w - 80); s += txt(4, y + 14, et(x.i), {c: E.tinta, s: 13}) + barH(4, y + 20, K(x.pc), 13, a) + barH(4, y + 35, K(x.pd), 13, b) + txt(10 + K(x.pc), y + 31, f1(x.pc) + " %", {c: E.tinta}) + txt(10 + K(x.pd), y + 46, f1(x.pd) + " %", {c: E.tinta}); pts.push({x: 2, y, w: w - 6, h: al - 6, t: [et(x.i), [`${f1(x.pc)} %`, `de los casos (${f(x.c)})`, a], [`${f1(x.pd)} %`, `de los fallecidos (${f(x.d)})`, b], [f1(x.l), "fallecidos por cada 1 000 casos"]]}); }); return {svg: s, h: al * 5, pts, modo: "caja", ley: [{n: "% de los casos", c: a}, {n: "% de los fallecidos", c: b}]}; }});

  // histórico
  const Y = Object.keys(Ed.anual); let dep = "", an = Y.at(-1), modo = "p";
  const cel = y => (dep ? Ed.dep[dep]?.[y] : Ed.nac[y]) || null, tot5 = v => !v ? [0, 0, 0, 0, 0] : v.length === 5 ? v : [0, 1, 2, 3, 4].map(i => v[i] + v[i + 5]), lug = () => dep ? T(dep) : "Perú", MINP = 30;
  const FH = () => `Fuente: ${Ed.fuente}, ${Ed.cobertura[0]}-${Ed.cobertura[1]}. Base histórica distinta de la sala diaria de ${A}${N.corte.leido ? ` (sitio actualizado el ${fecha(N.corte.fin_se)})` : ""}.`;
  const sinE = y => dep ? Ed.sin_dep[dep]?.[y] || 0 : Ed.anual[y].sin_edad + Ed.anual[y].sin_sexo, SIN = sum(Y.map(y => Ed.anual[y].sin_edad));
  const ph = panel(hb, {id: "dengue-edades-por-anio", tit: () => { const t = tot5(cel(an)), n = sum(t); return n >= MINP ? `${lug()}, ${an}: ${f1((t[0] + t[1]) / n * 100)} % de los casos tenía menos de 18 años` : `${lug()}, ${an}: ${n ? `solo ${f(n)} casos` : "sin casos registrados"}`; }, sub: () => (modo === "p" ? "Reparto de los casos de cada año por edad (%)" : "Casos de cada año por edad") + ". Toca un año para ver su pirámide", nota: () => `${modo === "p" ? `Con menos de ${MINP} casos el porcentaje no se dibuja. ` : ""}Se excluyen ${f(SIN)} casos del país con edad imposible (más de ${Ed.edad_max} años). Registra diagnósticos: cambia también con quién llega a ser diagnosticado.`, fuente: FH, aria: () => `Casos de dengue por grupo de edad y año en ${lug()}`,
    csv: () => [["lugar", "anio", ...RAN, "sin_edad_util"], ...Y.map(y => [lug(), y, ...tot5(cel(y)), sinE(y)])], elige: a => pon(a.yr),
    dibuja(w) { const l = 48, h = 320, b = h - 24, tp = 8, E = est(), M = modo === "p" ? 100 : Math.max(1, ...Y.map(y => sum(tot5(cel(y))))) * 1.04, bw = (w - l - 4) / Y.length, cw = Math.min(24, bw - 2), Yy = v => b - v / M * (b - tp), pts = []; let s = "";
      for (const m of marcas(M)) s += lin(l, Yy(m), w - 4, Yy(m), E.borde) + txt(l - 5, Yy(m) + 4, modo === "p" ? m + " %" : corto(m), {a: "end"});
      Y.forEach((y, i) => { const t = tot5(cel(y)), n = sum(t), x = l + i * bw + (bw - cw) / 2, ok = modo !== "p" || n >= MINP; let ac = 0; if (ok) t.forEach((v, g) => { const k = modo === "p" ? v / n * 100 : v, y1 = Yy(ac + k), hh = Yy(ac) - y1; s += rec(x, y1, cw, Math.max(0, hh - (hh > 4 ? 1.5 : 0)), css(EC[g])); ac += k; });
        if (y === an) s += rec(x, b + 2, cw, 4, E.tinta); if (i % (w < 500 ? 5 : 4) === 0) s += txt(i > Y.length - 2 ? w - 2 : x + cw / 2, h - 4, y, {a: i > Y.length - 2 ? "end" : "middle"});
        pts.push({yr: y, x: l + i * bw, y: tp, w: bw, h: b - tp, t: [`${lug()} · ${y}`, ...t.map((v, g) => [n ? `${f1(v / n * 100)} %` : "—", `${et(g)} · ${f(v)}`, css(EC[g])]).reverse(), [f(n), "casos con edad"], ...(sinE(y) ? [[f(sinE(y)), "sin edad utilizable"]] : [])]}); });
      return {svg: s, h, pts, modo: "caja", ley: EC.map((c, g) => ({n: et(g), c: css(c)}))}; }});
  const datosP = () => { if (!dep) return {l: Ed.tramos, F: Ed.quinquenal[an].F, M: Ed.quinquenal[an].M}; const v = cel(an); return v?.length === 10 ? {l: RAN, F: v.slice(0, 5), M: v.slice(5)} : null; };
  const pp = panel(hb, {id: "dengue-piramide", tit: () => `Pirámide de edades: ${lug()}, ${an}`, sub: () => { const d = datosP(); return d ? `${f(sum(d.F))} mujeres y ${f(sum(d.M))} hombres con dengue` : `Menos de ${Ed.min_sexo} casos: no se abre por sexo`; }, nota: () => dep ? "Los cinco grupos abarcan distinta cantidad de años: los largos no se comparan entre sí, sino mujeres con hombres." : "Tramos de cinco años; el último es 80 y más.", fuente: FH, aria: () => `Pirámide de casos por edad y sexo, ${lug()} ${an}`,
    csv: () => { const d = datosP(); return [["lugar", "anio", "edad", "mujeres", "hombres"], ...(d ? d.l.map((t, i) => [lug(), an, t, d.F[i], d.M[i]]) : [[lug(), an, "todas", "", ""]])]; },
    dibuja(w) { const d = datosP(), E = est(), a = css("--xf"), b = css("--xm"), ley = [{n: "Mujeres", c: a}, {n: "Hombres", c: b}]; if (!d) { const n = sum(tot5(cel(an))); return {svg: txt(w / 2, 80, n ? `${f(n)} casos en ${an}: muy pocos para la pirámide` : `Sin casos registrados en ${an}`, {a: "middle", s: 14}), h: 160, pts: [], ley}; }
      const L = d.l.length, al = L > 6 ? 18 : 44, mid = 62, H = (w - mid - 8) / 2, M = Math.max(1, ...d.F, ...d.M), pts = [], x0 = 4 + H, x1 = x0 + mid, tp = 4, h = L * al + 26, n = sum(d.F) + sum(d.M), bh = Math.min(22, al - 3); let s = "";
      for (const m of marcas(M, 2)) { const z = m / M * (H - 4); s += lin(x0 - z, tp, x0 - z, h - 22, E.borde) + lin(x1 + z, tp, x1 + z, h - 22, E.borde) + txt(x0 - z, h - 6, corto(m), {a: "middle", s: 11}) + txt(x1 + z, h - 6, corto(m), {a: "middle", s: 11}); }
      for (let i = L - 1, j = 0; i >= 0; i--, j++) { const y = tp + j * al, zf = d.F[i] / M * (H - 4), zm = d.M[i] / M * (H - 4), yb = y + (al - bh) / 2; s += barHi(x0, yb, zf, bh, a) + barH(x1, yb, zm, bh, b) + txt(x0 + mid / 2, y + al / 2 + 4, d.l[i].replace("80+", "80 y más"), {a: "middle", c: E.tinta}); pts.push({x: 2, y, w: w - 4, h: al, t: [`${d.l[i].replace("+", " y más")} años · ${an}`, [f(d.F[i]), "mujeres", a], [f(d.M[i]), "hombres", b], [n ? f1((d.F[i] + d.M[i]) / n * 100) + " %" : "—", "de los casos"]]}); }
      return {svg: s, h, pts, modo: "caja", ley}; }});
  hc.innerHTML = `<div class="x-ctl"><label>Región <select data-d><option value="">Todo el Perú</option>${Object.keys(Ed.dep).sort((a, b) => T(a).localeCompare(T(b))).map(d => `<option value="${esc(d)}">${esc(T(d))}</option>`).join("")}</select></label><span role="group" aria-label="Medida" class="x-sug">${boton("% por edad", 1, 'data-m="p"')}${boton("Casos", 0, 'data-m="c"')}</span></div><div class="x-ctl"><button type="button" class="x-b x-play">▶ Años</button><input type="range" min="0" max="${Y.length - 1}" value="${Y.length - 1}" aria-label="Año"><b data-y>${esc(an)}</b></div>`;
  const rg = hc.querySelector("input"), play = hc.querySelector(".x-play"); let tm = 0; rg.setAttribute("aria-valuetext", an);
  const pon = y => { an = y; rg.value = Y.indexOf(y); rg.setAttribute("aria-valuetext", y); hc.querySelector("[data-y]").textContent = y; ph.pinta(); pp.pinta(); }, alto = () => { clearInterval(tm); tm = 0; play.textContent = "▶ Años"; };
  rg.oninput = () => { alto(); pon(Y[+rg.value]); }; hc.querySelector("select").onchange = e => { dep = e.target.value; pon(an); };
  play.onclick = () => { if (tm) return alto(); if (an === Y.at(-1)) pon(Y[0]); play.textContent = "❚❚ Pausa"; tm = setInterval(() => { const i = Y.indexOf(an) + 1; if (i >= Y.length) return alto(); pon(Y[i]); }, quieto.matches ? 1600 : 750); };
  new IntersectionObserver(es => { if (!es.at(-1).isIntersecting) alto(); }).observe(hb);
  hc.addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (b) { modo = b.dataset.m; prende(hc, b); ph.pinta(); } });
}

// ---------- montaje perezoso
for (const [id, fn] of Object.entries({"x-calor": calor, "x-carrera": carrera, "x-compara": compara, "x-burbujas": burbujas, "x-ninos": ninos})) {
  const el = document.getElementById(id); if (!el) continue; if (!el.offsetHeight) el.style.minHeight = "60px";
  new IntersectionObserver((es, ob) => { if (!es.some(e => e.isIntersecting)) return; ob.disconnect(); fn(el).then(() => el.style.minHeight = "").catch(e => { console.error(id, e); el.innerHTML = '<p class="nota">No se pudo cargar este gráfico. Recarga la página.</p>'; }); }, {rootMargin: "400px"}).observe(el);
}
