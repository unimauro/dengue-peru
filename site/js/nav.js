// Enlaces entre páginas (#seccion → página que la contiene), tema, submenú activo y carga diferida del asistente.
import R from "./rutas.js";
const ir = (id) => Object.hasOwn(R, id) ? `${R[id]}.html#${id}` : null;
const h0 = location.hash.slice(1);
if (h0 && !document.getElementById(h0) && ir(h0)) location.replace(ir(h0));
addEventListener("click", (e) => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute("href").slice(1);
  if (!document.getElementById(id) && ir(id)) { e.preventDefault(); location.href = ir(id); }
});
const actual = document.querySelector(".barra [aria-current]"), tira = actual?.parentElement;
if (tira) tira.scrollLeft = actual.offsetLeft - tira.clientWidth / 2 + actual.clientWidth / 2;
const sub = [...document.querySelectorAll(".sub a")];
if (sub.length) {
  const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) sub.forEach((a) => a.classList.toggle("on", a.hash === "#" + e.target.id)); }), { rootMargin: "-25% 0px -65%" });
  document.querySelectorAll("main section").forEach((s) => o.observe(s));
}
// secciones que crecen al cargar: recolocar el ancla
if (h0 && document.getElementById(h0)) { let n = 0, tocado = false; ["wheel", "touchstart", "keydown"].forEach((t) => addEventListener(t, () => tocado = true, { once: true, passive: true })); const k = setInterval(() => { if (tocado || ++n > 8) return clearInterval(k); document.getElementById(h0).scrollIntoView(); }, 350); }
const b = document.body.dataset, carga = () => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = b.asiscss; document.head.append(l); import("../" + b.asis); };
const libre = () => ("requestIdleCallback" in window ? requestIdleCallback(carga, { timeout: 2500 }) : setTimeout(carga, 1200));
document.readyState === "complete" ? libre() : addEventListener("load", libre);
