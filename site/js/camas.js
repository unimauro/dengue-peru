// Camas y UCI: monta en <div id="camas-app">. Datos: data/camas.json (cifras fechadas, no en vivo).
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const url=u=>{try{const p=new URL(u);return /^https?:$/.test(p.protocol)?p.href:null}catch{return null}};
const norm=s=>String(s??"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const num=n=>n==null?"—":Number(n).toLocaleString("es-PE",{maximumFractionDigits:1});
const pc=n=>`${Number(n).toLocaleString("es-PE",{minimumFractionDigits:0,maximumFractionDigits:1})} %`;
const dia=s=>s?new Date(s+"T12:00").toLocaleDateString("es-PE",{day:"numeric",month:"short",year:"numeric"}):"sin fecha";
const hace=s=>{const d=Math.round((new Date(new Date().toDateString())-new Date(s+"T00:00"))/864e5);return d<=0?"hoy":d===1?"hace 1 día":`hace ${d} días`};
const enlace=(u,t)=>{const h=url(u);return h?`<a href="${esc(h)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`:esc(t)};
const COLS=[["nombre","Lugar"],["tipo","Tipo"],["pct","Ocupación"],["total","Camas"],["ocupadas","Ocupadas"],["libres","Libres ese día"],["fecha","Fecha del dato"],["certeza","Certeza"]];
const CERT={alta:3,media:2,baja:1};
const nivel=p=>p>=95?["c3","Al límite"]:p>=80?["c2","Alta"]:p>=50?["c1","Media"]:["c0","Baja"];

function medidor(p){
  if(p==null)return'<span class="cm-nd">Ocupación no informada</span>';
  const[k,t]=nivel(p);
  return`<span class="cm-med"><span class="cm-pista" aria-hidden="true"><i class="${k}" style="width:${Math.max(0,Math.min(100,Number(p)||0))}%"></i></span><span class="cm-txt"><b>${pc(p)}</b> ${t}</span></span>`;
}

function montar(R,D){
  const F=Object.fromEntries(D.fuentes.map(x=>[x.id,x]));
  const fte=id=>F[id]?enlace(F[id].url,F[id].institucion):"Sin fuente";
  const filas=[
    ...D.establecimientos.map(x=>({ambito:"Establecimiento",nombre:x.nombre,region:x.departamento,lugar:[x.distrito,x.provincia,x.departamento].filter(Boolean).join(", "),tipo:x.tipo,total:x.uci_total,ocupadas:x.uci_ocupadas,libres:x.uci_libres,pct:x.uci_pct,fecha:x.fecha,certeza:x.certeza,nota:x.nota,fid:x.fuente_id})),
    ...D.regiones.map(x=>({ambito:"Región",nombre:x.departamento,region:x.departamento.replace(/ \(.*/,""),lugar:"Total regional",tipo:x.tipo,total:x.total,ocupadas:x.ocupadas,libres:x.libres,pct:x.pct,fecha:x.fecha,certeza:x.certeza,nota:x.nota,fid:x.fuente_id}))
  ].map(x=>({...x,_q:norm([x.nombre,x.lugar,x.region,x.tipo].join(" "))}));
  const E={q:"",r:"",t:"",k:"fecha",d:-1};
  const ops=a=>[...new Set(a)].sort((x,y)=>x.localeCompare(y,"es")).map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("");
  R.innerHTML=`<p class="cm-aviso" role="note"><b>${D.vivo?"Datos del tablero.":"No es en tiempo real."}</b> ${esc(D.aviso)} <a class="cm-106" href="tel:106">Llamar al SAMU 106</a></p>
<div class="cm-nac">${D.nacional.map(x=>`<div class="cm-kpi"><h3>${esc(x.tipo)} · país</h3>${medidor(x.pct)}<p>${num(x.ocupadas)} de ${num(x.total)} camas ocupadas</p><p class="cm-sub">Dato del ${dia(x.fecha)} (${hace(x.fecha)}) · certeza ${esc(x.certeza)} · ${fte(x.fuente_id)}. ${esc(x.nota)}</p></div>`).join("")}</div>
<div class="cm-ctl"><label class="cm-ancho">Busca hospital o región<input type="search" data-c="q" autocomplete="off" placeholder="Ej.: Sullana, Piura, UVICLIN"></label>
<label>Región<select data-c="r"><option value="">Todas</option>${ops(filas.map(x=>x.region))}</select></label>
<label>Tipo de cama<select data-c="t"><option value="">Todos</option>${ops(filas.map(x=>x.tipo))}</select></label>
<label class="cm-movil">Ordenar por<select data-c="k">${COLS.map(([k,t])=>`<option value="${k}">${t}</option>`).join("")}</select></label>
<button type="button" class="mini cm-movil" data-a="dir"></button>
<button type="button" class="mini" data-a="csv">Descargar CSV</button></div>
<p class="cm-sub" role="status" aria-live="polite"></p>
<div class="cm-tabla" tabindex="0" role="region" aria-label="Tabla de camas, desplazable"><table role="table"><caption>Camas por establecimiento y región; cada fila lleva su fecha</caption><thead role="rowgroup"><tr role="row">${COLS.map(([k,t])=>`<th scope="col" role="columnheader" data-k="${k}"><button type="button" data-s="${k}">${t} <span aria-hidden="true"></span></button></th>`).join("")}</tr></thead><tbody role="rowgroup"></tbody></table></div>
<div class="cm-vacio" hidden><p>Ningún dato publicado coincide con tu búsqueda. Eso no significa que el hospital no tenga camas: solo que no hallamos una cifra abierta y fechada.</p><button type="button" class="mini" data-a="limpia">Limpiar búsqueda</button></div>
<p class="cm-sub">Ocupación: baja (menos de 50 %), media (50 a 79), alta (80 a 94), al límite (95 o más); cortes nuestros, solo para leer la tabla. «—» es dato no publicado. Filas de fuentes distintas pueden contar camas distintas: no las sumes. ${url(D.tablero_oficial)?enlace(D.tablero_oficial,"Abrir el tablero público de camas del Minsa")+".":""}</p>
<details><summary>Fuentes de esta sección</summary><ul>${D.fuentes.map(x=>`<li>${enlace(x.url,x.titulo)} · ${esc(x.institucion)}${x.fecha?" · "+dia(x.fecha):""} · ${x.verificado?"abierta y leída":"no verificada"}${x.nota?". "+esc(x.nota):""}</li>`).join("")}</ul></details>`;
  const q=s=>R.querySelector(s),cuerpo=q("tbody"),est=q('[role="status"]');
  const val=(x,k)=>k==="certeza"?CERT[x.certeza]??0:x[k];
  const ver=()=>{const ts=norm(E.q).trim().split(/\s+/).filter(Boolean);
    return filas.filter(x=>(!E.r||x.region===E.r)&&(!E.t||x.tipo===E.t)&&ts.every(t=>x._q.includes(t))).sort((a,b)=>{
      const m=val(a,E.k),n=val(b,E.k);if(m==null||n==null)return(m==null)-(n==null);
      return(typeof m==="number"?m-n:String(m).localeCompare(String(n),"es"))*E.d||a.nombre.localeCompare(b.nombre,"es")})};
  function pinta(){const v=ver();
    const td=(i,h)=>`<td role="cell" data-l="${COLS[i][1]}">${h}</td>`;
    cuerpo.innerHTML=v.map(x=>`<tr role="row"><th scope="row" role="rowheader"><b>${esc(x.nombre)}</b><small>${esc(x.ambito)} · ${esc(x.lugar)}</small><small>${fte(x.fid)}${x.nota?" · "+esc(x.nota):""}</small></th>${td(1,esc(x.tipo))}${td(2,medidor(x.pct))}${td(3,num(x.total))}${td(4,num(x.ocupadas))}${td(5,num(x.libres))}${td(6,`<span>${dia(x.fecha)}<small>${hace(x.fecha)}</small></span>`)}${td(7,esc(x.certeza))}</tr>`).join("");
    q(".cm-tabla").hidden=!v.length;q(".cm-vacio").hidden=!!v.length;
    est.textContent=`${v.length} ${v.length===1?"dato":"datos"} de ${filas.length}. Archivo revisado el ${dia(D.actualizado)}.`;
    for(const h of R.querySelectorAll("th[data-k]")){const on=h.dataset.k===E.k;on?h.setAttribute("aria-sort",E.d>0?"ascending":"descending"):h.removeAttribute("aria-sort");h.querySelector("span").textContent=on?(E.d>0?"▲":"▼"):"↕"}
    q('[data-c="k"]').value=E.k;q('[data-a="dir"]').textContent=E.d>0?"Ascendente ▲":"Descendente ▼"}
  R.oninput=e=>{const c=e.target.dataset?.c;if(c){E[c]=e.target.value;pinta()}};
  R.onclick=e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.s){if(E.k===b.dataset.s)E.d*=-1;else{E.k=b.dataset.s;E.d=["nombre","tipo"].includes(E.k)?1:-1}pinta()}
    else if(b.dataset.a==="dir"){E.d*=-1;pinta()}
    else if(b.dataset.a==="limpia"){E.q=E.r=E.t="";for(const c of "qrt")q(`[data-c="${c}"]`).value="";pinta();q('[data-c="q"]').focus()}
    else if(b.dataset.a==="csv"){
      const cel=s=>{let t=String(s??"");if(/^[=+\-@\t\r]/.test(t))t="'"+t;return`"${t.replace(/"/g,'""')}"`};
      const K=["ambito","nombre","lugar","tipo","total","ocupadas","libres","pct","fecha","certeza","nota"];
      const t=[[...K,"fuente","url"],...ver().map(x=>[...K.map(k=>x[k]),F[x.fid]?.institucion,url(F[x.fid]?.url)??""])].map(l=>l.map(cel).join(",")).join("\r\n");
      const a=document.createElement("a"),h=URL.createObjectURL(new Blob(["﻿"+t],{type:"text/csv;charset=utf-8"}));
      a.href=h;a.download=`camas-dengue-${D.actualizado}.csv`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(h),1000)}};
  pinta();
}

const raiz=document.getElementById("camas-app");
if(raiz){
  raiz.innerHTML='<p class="cm-sub" role="status">Cargando camas…</p>';
  fetch(new URL("../data/camas.json",import.meta.url),{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>montar(raiz,d))
    .catch(()=>{raiz.innerHTML='<p class="cm-aviso" role="alert">No se pudieron cargar los datos de camas. En una emergencia, ve al establecimiento más cercano o llama al <a class="cm-106" href="tel:106">SAMU 106</a>.</p>'});
}
