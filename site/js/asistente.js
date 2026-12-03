// Interfaz del asistente. La lógica y los filtros están en asistente-motor.js (pruebas: tests/adversarial.mjs).
import { crearContexto, responder as motor, clinica, crearLimitador, consultarLLM, esc, corteTx, MAX_PREGUNTA } from "./asistente-motor.js";

// Con token vacío todo se responde en el navegador. Ojo: un token puesto aquí es público.
const TUNKY = { url: "https://ai.tunky.net/v1/chat", project: "dengue-peru", token: "" };

const boton = document.createElement("button");
boton.className = "asis-boton"; boton.type = "button"; boton.textContent = "💬 Pregunta por tu distrito";
boton.setAttribute("aria-expanded", "false"); boton.setAttribute("aria-controls", "asis-panel");
const panel = document.createElement("section");
panel.className = "asis-panel"; panel.id = "asis-panel"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Asistente sobre el dengue en el Perú");
panel.innerHTML = `<header><b>Asistente · Dengue Perú</b><button type="button" class="asis-cerrar" aria-label="Cerrar">✕</button></header>
  <div class="asis-msgs" role="log" aria-live="polite"></div>
  <div class="asis-sug" aria-label="Sugerencias"></div>
  <form class="asis-form"><input type="text" placeholder="Ej.: ¿cómo está Comas?" aria-label="Tu pregunta" maxlength="${MAX_PREGUNTA}" autocomplete="off" enterkeyhint="send"><button type="submit">Enviar</button></form>
  <p class="asis-pie">No diagnostica ni reemplaza al personal de salud. Emergencia: <a href="tel:106">106</a> · Orientación: <a href="tel:113">113</a>.</p>`;
document.body.append(boton, panel);
const msgs = panel.querySelector(".asis-msgs"), sug = panel.querySelector(".asis-sug"), input = panel.querySelector("input");
if (TUNKY.token) panel.querySelector(".asis-pie").append(" La IA puede redactar respuestas: tu pregunta se envía a ai.tunky.net; no escribas datos personales.");

const VIGENCIA = 15 * 60000; // se vuelven a leer los datos pasado este tiempo
let ctx = crearContexto({ entradas: [] }, null), leidoEn = 0, carga = null;
const permitir = crearLimitador();
const json = (f) => fetch(`data/${f}.json`, { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
function cargar() {
  if (leidoEn && Date.now() - leidoEn < VIGENCIA) return Promise.resolve();
  return (carga ||= (async () => {
    const [base, nacional, departamentos, distritos] = (await Promise.allSettled(["faq", "nacional", "departamentos", "distritos"].map(json))).map((r) => r.value ?? null);
    const nuevo = crearContexto(base || { entradas: [] }, { nacional, departamentos, distritos });
    if (nuevo.datos || !ctx.datos) ctx = nuevo;
    if (nuevo.datos && base) leidoEn = Date.now();
  })().finally(() => { carga = null; }));
}
function agregar(html, quien) { const d = document.createElement("div"); d.className = `asis-msg ${quien}`; d.innerHTML = html; msgs.append(d); d.scrollIntoView({ block: quien === "yo" ? "end" : "nearest" }); return d; }
async function preguntar(q) {
  q = String(q).trim(); if (!q) return;
  agregar(esc(q.slice(0, MAX_PREGUNTA)), "yo"); mostrarSug([]);
  const c = clinica(q);                                   // no espera a ninguna descarga
  if (c) { agregar(c.html, "bot clinica").setAttribute("role", "alert"); return; }
  await cargar();
  const r = motor(ctx, q, permitir); if (r.tipo === "vacia") return;
  if (TUNKY.token && r.texto && r.tipo !== "ambigua") {
    const d = agregar("…", "bot"); const txt = await consultarLLM(TUNKY, r, q);
    if (txt) {
      d.textContent = txt;
      const p = document.createElement("small"); p.textContent = `Redactado por IA con los datos de esta página. ${ctx.datos ? corteTx(ctx.datos) : ""}`; d.append(p);
    } else d.innerHTML = r.html;
  } else agregar(r.html, "bot");
  mostrarSug(r.sugerencias);
}
function mostrarSug(lista) {
  sug.replaceChildren(...lista.map((p) => { const b = document.createElement("button"); b.type = "button"; b.textContent = p; return b; }));
}
sug.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) preguntar(b.textContent); });
panel.querySelector("form").addEventListener("submit", (ev) => { ev.preventDefault(); const q = input.value; input.value = ""; preguntar(q); });
msgs.addEventListener("click", (ev) => { if (ev.target.closest("a[href^='#']") && matchMedia("(max-width: 640px)").matches) abrir(false); });
function abrir(si) {
  panel.hidden = !si; boton.setAttribute("aria-expanded", String(si));
  if (!si) return;
  cargar();
  if (!msgs.children.length) {
    agregar("Hola. Pregúntame por tu distrito, provincia o región, o por cómo prevenir el dengue. Si hay sangrado, vómitos que no paran, dolor fuerte de barriga o mucho sueño, acude YA a un establecimiento de salud o llama al 106.", "bot");
    mostrarSug(["¿Cómo está Comas?", "Compara Piura y Lambayeque", "¿Está subiendo?", "¿Qué distrito de Lima está peor?", "¿Cuáles son los signos de alarma?"]);
  }
  input.focus();
}
boton.addEventListener("click", () => abrir(panel.hidden));
panel.querySelector(".asis-cerrar").addEventListener("click", () => { abrir(false); boton.focus(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { abrir(false); boton.focus(); } });
