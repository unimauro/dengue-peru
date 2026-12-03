// Centro de datos en #t-app. Independiente de app.js: usa sus propios parámetros de URL (t, dep, q, cmin, tmin, fal, an, gr, ord, dir, pag) y no toca ?d=.
const raiz=document.getElementById("t-app"),QS=new URLSearchParams(location.search);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
const nf=d=>new Intl.NumberFormat("es-PE",{minimumFractionDigits:d,maximumFractionDigits:d}),N0=nf(0),N1=nf(1),N2=nf(2);
const num=(v,d=0)=>v==null?"—":[N0,N1,N2][d].format(v).replace(/,/g,"\u202f");
const titulo=s=>String(s).toLowerCase().replace(/(^|[\s(.-])([a-záéíóúñü])/g,(m,a,b)=>a+b.toUpperCase()).replace(/ (De|Del|La|Las|Los|Y|El)(?= )/g,m=>m.toLowerCase());
const suma=(a,k)=>a.reduce((s,x)=>s+(x[k]||0),0);
const J=n=>fetch(n,{cache:"no-cache"}).then(r=>{if(!r.ok)throw Error(n);return r.json()});

// ---- exportación
export const seguro=v=>typeof v==="string"&&/^\s*[=+\-@]|^[\t\r\n]/.test(v)?"'"+v:v;
const val=v=>v==null?"":Array.isArray(v)?v.join(" "):v;
export const aCSV=(cols,filas)=>"\ufeff"+[cols.map(c=>c.x),...filas.map(r=>cols.map(c=>val(r[c.k])))].map(r=>r.map(v=>{const s=String(seguro(v));return/[",\r\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s}).join(",")).join("\r\n")+"\r\n";
const aTSV=(cols,filas)=>[cols.map(c=>c.x),...filas.map(r=>cols.map(c=>val(r[c.k])))].map(r=>r.map(v=>String(seguro(v)).replace(/[\t\r\n]+/g," ")).join("\t")).join("\n");
function baja(nombre,txt,tipo){const u=URL.createObjectURL(new Blob([txt],{type:tipo})),a=document.createElement("a");a.href=u;a.download=nombre;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
async function copia(t){try{await navigator.clipboard.writeText(t);return true}catch{const a=document.createElement("textarea");a.value=t;a.style.cssText="position:fixed;opacity:0";document.body.append(a);a.select();let ok=false;try{ok=document.execCommand("copy")}catch{}a.remove();return ok}}

// ---- columnas: k clave, t rótulo, x nombre al exportar, d decimales (número), txt texto, b barra, s secundaria en móvil
const inestable=r=>r.c>0&&(r.c<20||r.t>0&&r.c/r.t*1e5<5000);
function modelo(N,D,X){
 const A=N.corte.anio,SE=N.corte.se,SN=N.corte.se_nivel,y=i=>A-5+i,fs=Object.fromEntries(N.fallecidos_semana.map(x=>[x.se,x.total]));
 const ind=t=>N.indicadores.find(x=>x.tipo===t)||{},I=[ind("Tasa de incidencia x 100 mil Hab."),ind("Defunciones totales"),ind("Letalidad (%)")];
 const an=(a,c,par)=>({an:+a,c,t:I[0][a]??null,f:I[1][a]??null,let:I[2][a]??null,par:par?"sí":"no"});
 const num_=(k,t,x,o={})=>({k,t,x,d:0,...o}),te=(k,t,x,o={})=>({k,t,x,txt:1,...o});
 const nota_f="Los fallecidos incluyen los que siguen en investigación.";
 return{
 distritos:{n:"Distritos",cap:`Casos por distrito, ${A}`,ord:"c",busca:["n","p","d","u"],ph:"Distrito, provincia o ubigeo",fil:["dep","cmin","tmin","fal"],
  cols:[te("n","Distrito","distrito"),te("p","Provincia","provincia"),te("d","Región","region"),num_("c","Casos","casos",{b:1}),num_("t","Por 100 mil","tasa_100mil",{d:1,b:1}),num_("f","Fallecidos*","fallecidos_incl_investigacion"),te("u","Ubigeo","ubigeo",{s:1,cod:1}),te("ine","Tasa inestable","tasa_inestable",{oculta:1})],
  filas:X.map(x=>({...x,ine:inestable(x)?"sí":"no"})),
  tot:r=>[[num(r.length),"distritos"],[num(suma(r,"c")),"casos"],[num(suma(r,"c")/N.total*100,2)+" %","de los casos del país"],[num(suma(r,"f")),"fallecidos*"]],
  nota:`* ${nota_f} ≈ marca tasas inestables: menos de 20 casos o población estimada menor de 5 000 habitantes. Los distritos suman ${num(suma(X,"c"))}; ${num(N.total-suma(X,"c"))} casos del total nacional no figuran asignados a un distrito.`},
 regiones:{n:"Regiones",cap:`Todas las columnas por región, ${A}`,ord:"casos",busca:["d"],ph:"Región",fil:["dep","cmin","tmin","fal"],
  cols:[te("d","Región","region"),num_("casos","Casos","casos",{b:1}),{k:"sem",t:`Semanas 1 a ${SE}`,x:"casos_por_semana",spark:1},num_("tasa","Por 100 mil","tasa_100mil",{d:1,b:1}),num_("se_ult",`Casos SE ${SN}`,`casos_se${SN}`),num_("tasa_se",`Por 100 mil SE ${SN}`,`tasa_se${SN}_100mil`,{d:1}),num_("nivel","Nivel (no oficial)","nivel_no_oficial"),num_("fall","Fallecidos","fallecidos"),num_("inv","En investigación","fallecidos_en_investigacion"),
   num_("let","Letalidad %","letalidad_pct",{d:2,s:1}),num_("conf","Confirmados","confirmados",{s:1}),num_("prob","Probables","probables",{s:1}),num_("alarma","Con alarma","con_signos_alarma",{s:1}),num_("grave","Graves","graves",{s:1}),num_("pob","Población","poblacion",{s:1}),
   ...[25,50,75,90].map(p=>num_("p"+p,`Percentil ${p}`,"p"+p,{d:1,s:1})),...[0,1,2,3,4,5].map(i=>num_("a"+i,y(i)<A?`${y(i)} a SE ${SE-1}`:`${A} al corte`,`acumulado_${y(i)}`,{s:1}))],
  filas:D.map(({acum_misma_se:a,...x})=>({...x,...Object.fromEntries(a.map((v,i)=>["a"+i,v]))})),
  tot:r=>[[num(r.length),r.length===1?"región":"regiones"],[num(suma(r,"casos")),"casos"],[num(r.length?suma(r,"casos")/suma(r,"pob")*1e5:null,1),"por 100 mil en el conjunto"],[`${num(suma(r,"fall"))} + ${num(suma(r,"inv"))}`,"fallecidos + en investigación"]],
  nota:`Nivel 0 a 4: cálculo propio, no oficial, con la SE ${SN}. Percentiles: casos semanales de 2015–2025 para esas fechas. Letalidad incluye fallecimientos en investigación. Lima reúne Lima Metropolitana y Lima Provincias. Las barras claras del minigráfico son semanas incompletas; cada minigráfico tiene su propia escala.`,alias:{c:"casos",t:"tasa",f:r=>r.fall+r.inv}},
 semanas:{n:"Semanas",cap:`Casos por semana, 2021 a ${A}`,ord:"s",busca:["s"],ph:"Semana, ej.: 2023-20",fil:["an","cmin","fal"],
  cols:[te("s","Semana","anio_semana"),num_("c","Casos","casos",{b:1}),num_("conf","Confirmados","confirmados"),num_("prob","Probables","probables"),num_("f",`Fallecidos* (${A})`,"fallecidos_incl_investigacion"),te("inc","Incompleta","incompleta")],
  filas:N.semanal.map(x=>{const w=+x.s.slice(5),a=+x.s.slice(0,4)===A;return{s:x.s,c:x.conf+x.prob,conf:x.conf,prob:x.prob,f:a?fs[w]??0:null,inc:a&&w>SE-3?"sí":"no",an:x.s.slice(0,4)}}),
  tot:r=>[[num(r.length),"semanas"],[num(suma(r,"c")),"casos"],[num(suma(r,"conf")),"confirmados"],[num(suma(r,"prob")),"probables"]],
  nota:`* ${nota_f} Por semana solo hay fallecidos de ${A}; «—» es sin dato. Semana epidemiológica, de domingo a sábado.`},
 anios:{n:"Años",cap:`Casos por año, 2000 a ${A}`,ord:"an",busca:["an"],ph:"Año",fil:["cmin","tmin","fal"],
  cols:[num_("an","Año","anio",{crudo:1}),num_("c","Casos","casos",{b:1}),num_("t","Por 100 mil","tasa_100mil",{d:1,b:1}),num_("f","Defunciones*","defunciones"),num_("let","Letalidad %","letalidad_pct",{d:2}),te("par","Año parcial","parcial")],
  filas:[...Object.entries(N.anual_historico).map(([a,c])=>an(a,c)),{...an(A,N.total,true),f:N.fallecidos+N.en_investigacion}],
  tot:r=>[[num(r.length),"años"],[num(suma(r,"c")),"casos"],[r.length?num(suma(r,"c")/r.length):"—","promedio por año"]],
  nota:`* Tasa, defunciones y letalidad: desde 2021; ${A} incluye en investigación y va hasta la SE ${SE}. Filtrar por tasa o fallecidos deja fuera los años sin ese dato.`},
 edad:{n:"Edad y sexo",cap:`Casos por edad y sexo, ${A}`,ord:null,busca:["v"],ph:"Grupo, ej.: adulto",fil:["gr","cmin","tmin","fal"],
  cols:[te("g","Corte","corte"),te("v","Grupo","grupo"),num_("c","Casos","casos",{b:1}),num_("por","% del país","porcentaje",{d:1}),num_("t","Por 100 mil","tasa_100mil",{d:1,b:1}),num_("f","Fallecidos*","fallecidos_incl_investigacion"),num_("let","Letalidad %","letalidad_pct",{d:2})],
  filas:N.edad_sexo.map(x=>({g:/^(Femenino|Masculino)$/.test(x.variable)?"Sexo":"Edad",v:x.variable.replace(/ a más/," y más"),c:x.q_cne,por:x.porcentaje,t:x.q_cne_t,f:x.q_def,let:x.letalidad})),
  tot:r=>new Set(r.map(x=>x.g)).size>1?[[num(r.length),"grupos"],["No se suman","edad y sexo son dos cortes del mismo total"]]:[[num(r.length),"grupos"],[num(suma(r,"c")),"casos"],[num(suma(r,"f")),"fallecidos*"]],
  nota:`* ${nota_f}`}};
}
// ---- filtro y orden (puros)
export function aplica(M,e){
 const g=(r,k)=>{const a=M.alias?.[k];return typeof a==="function"?a(r):r[a||k]},q=norm(e.q||"").split(" ").filter(Boolean),F=new Set(M.fil);
 let r=M.filas.filter(x=>(!F.has("dep")||!e.dep||x.d===e.dep)&&(!F.has("an")||!e.an||x.an===e.an)&&(!F.has("gr")||!e.gr||x.g===e.gr)&&(!F.has("cmin")||!e.cmin||g(x,"c")>=e.cmin)&&(!F.has("tmin")||!e.tmin||g(x,"t")>=e.tmin)&&(!F.has("fal")||!e.fal||g(x,"f")>0)&&(!q.length||(t=>q.every(p=>t.includes(p)))(x._b??=norm(M.busca.map(k=>x[k]).join(" ")))));
 if(!e.ord)return r;
 const c=M.cols.find(c=>c.k===e.ord),s=e.dir==="asc"?1:-1,v=c.spark?x=>x[c.k].at(-1):x=>x[c.k];
 return r.map((x,i)=>[x,i]).sort(([a,i],[b,j])=>{const m=v(a),n=v(b);if(m==null||n==null)return(m==null)-(n==null)||i-j;return(c.txt?String(m).localeCompare(String(n),"es")*s:(m-n)*s)||i-j}).map(x=>x[0]);
}
const limpia=r=>{const{_b,...x}=r;return x};
const POR=50;

async function monta(){
 let N,D,X;raiz.innerHTML='<p class="nota" role="status">Cargando cuadros…</p>';
 try{[N,D,X]=await Promise.all(["nacional","departamentos","distritos"].map(n=>J(`data/${n}.json`)))}catch{raiz.innerHTML='<p class="nota" role="alert">No se pudieron cargar los cuadros. Recarga la página.</p>';return}
 const MS=modelo(N,D,X),SE=N.corte.se,A=N.corte.anio,deps=D.map(x=>x.d).sort((a,b)=>a.localeCompare(b,"es")),anios=[...new Set(MS.semanas.filas.map(x=>x.an))].reverse();
 const pos=k=>{const n=Number(QS.get(k));return Number.isFinite(n)&&n>0?Math.min(n,1e7):0},uno=(k,l)=>l.includes(QS.get(k))?QS.get(k):"";
 const tq=QS.get("t"),vino=Object.hasOwn(MS,tq||"");
 let t=vino?tq:"distritos",todas=false,tocado=false,timer;
 // los demás parámetros solo valen si el enlace trae ?t=
 const e={q:vino?(QS.get("q")||"").slice(0,80):"",dep:vino?uno("dep",deps):"",an:vino?uno("an",anios):"",gr:vino?uno("gr",["Edad","Sexo"]):"",cmin:vino?pos("cmin"):0,tmin:vino?pos("tmin"):0,fal:vino&&QS.get("fal")==="1",ord:null,dir:"desc",pag:0};
 const visibles=M=>M.cols.filter(c=>!c.oculta);
 const defecto=()=>{e.ord=MS[t].ord;e.dir="desc";e.pag=0};
 defecto();if(vino){const o=QS.get("ord");if(visibles(MS[t]).some(c=>c.k===o))e.ord=o;if(QS.get("dir")==="asc")e.dir="asc";e.pag=Math.max(0,Math.floor(pos("pag"))-1)}

 raiz.classList.add("tx");
 raiz.innerHTML=`<div class="tx-aviso"><b>Antes de comparar:</b> con pocos casos o poca población las tasas son inestables (≈). Las semanas desde la SE ${SE-2} de ${A} están incompletas y suben después: una caída ahí no es mejora. El nivel es un cálculo propio, no oficial.</div>
<div class="tx-tabs" role="tablist" aria-label="Cuadros de datos">${Object.entries(MS).map(([k,m])=>`<button type="button" role="tab" id="tx-t-${k}" data-t="${k}" aria-controls="tx-panel">${esc(m.n)}</button>`).join("")}</div>
<div id="tx-panel" role="tabpanel"><div class="tx-fil" role="search" aria-label="Filtros del cuadro"><label class="tx-q">Buscar<input type="search" data-f="q" autocomplete="off" maxlength="80"></label>
<label data-l="dep">Región<select data-f="dep"><option value="">Todas</option>${deps.map(d=>`<option value="${esc(d)}">${esc(titulo(d))}</option>`).join("")}</select></label>
<label data-l="an">Año<select data-f="an"><option value="">Todos</option>${anios.map(a=>`<option>${esc(a)}</option>`).join("")}</select></label>
<label data-l="gr">Corte<select data-f="gr"><option value="">Edad y sexo</option><option>Edad</option><option>Sexo</option></select></label>
<label data-l="cmin">Casos mínimos<input type="number" inputmode="numeric" min="0" data-f="cmin" placeholder="0"></label><label data-l="tmin">Tasa mínima<input type="number" inputmode="decimal" min="0" step="any" data-f="tmin" placeholder="0"></label>
<label data-l="fal" class="tx-chk"><input type="checkbox" data-f="fal">Solo con fallecidos</label>
<label class="tx-ord">Ordenar<select data-f="ord"></select></label><button type="button" class="mini tx-ord" data-a="dir"></button><button type="button" class="mini" data-a="limpia">Limpiar</button></div>
<div class="tx-tot" role="status" aria-live="polite"></div>
<div class="tx-acc"><button type="button" class="mini" data-a="csv">CSV</button><button type="button" class="mini" data-a="json">JSON</button><button type="button" class="mini" data-a="copia">Copiar</button><button type="button" class="mini" data-a="enlace">Copiar enlace</button><button type="button" class="mini tx-mas" data-a="mas" aria-pressed="false">Todas las columnas</button><span class="nota" role="status" id="tx-msg"></span></div>
<div class="tx-tabla" tabindex="0" role="region"></div><div class="tx-pag"></div><p class="nota tx-nota"></p></div>
<div class="tx-desc"></div>`;
 const $=s=>raiz.querySelector(s),F=k=>$(`[data-f="${k}"]`);
 const msg=s=>{$("#tx-msg").textContent=s;clearTimeout(msg.t);msg.t=setTimeout(()=>$("#tx-msg").textContent="",3500)};
 const params=()=>{const p=new URLSearchParams(location.search);for(const k of["t","q","dep","an","gr","cmin","tmin","fal","ord","dir","pag"])p.delete(k);
  const M=MS[t];p.set("t",t);if(e.q)p.set("q",e.q);for(const k of M.fil)if(e[k])p.set(k,k==="fal"?"1":e[k]);if(e.ord&&e.ord!==M.ord)p.set("ord",e.ord);if(e.dir==="asc")p.set("dir","asc");if(e.pag)p.set("pag",e.pag+1);return p};
 const guarda=()=>{tocado=true;clearTimeout(timer);timer=setTimeout(()=>{try{history.replaceState(history.state,"",`${location.pathname}?${params()}${location.hash}`)}catch{}},250)};
 const sinFil=()=>Object.assign(e,{q:"",dep:"",an:"",gr:"",cmin:0,tmin:0,fal:false});
 function llena(){const M=MS[t];F("q").value=e.q;F("q").placeholder=M.ph;for(const k of["dep","an","gr"])F(k).value=e[k];for(const k of["cmin","tmin"])F(k).value=e[k]||"";F("fal").checked=e.fal;
  for(const l of raiz.querySelectorAll("[data-l]"))l.hidden=!M.fil.includes(l.dataset.l);
  F("ord").innerHTML=(M.ord?"":'<option value="">Original</option>')+visibles(M).map(c=>`<option value="${c.k}">${esc(c.t)}</option>`).join("");
  for(const b of raiz.querySelectorAll("[role=tab]")){const on=b.dataset.t===t;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1}
  $("#tx-panel").setAttribute("aria-labelledby","tx-t-"+t);$(".tx-nota").textContent=M.nota;$(".tx-mas").hidden=!M.cols.some(c=>c.s)}
 const spark=s=>{const m=Math.max(1,...s),n=s.length,w=120/n;return`<svg class="tx-sp" viewBox="0 0 120 26" preserveAspectRatio="none" role="img" aria-label="Máximo semanal ${num(Math.max(...s))}; última semana ${num(s[n-1])}">${s.map((v,i)=>`<rect x="${(i*w).toFixed(2)}" y="${(26-v/m*25).toFixed(2)}" width="${(w*.8).toFixed(2)}" height="${(v/m*25).toFixed(2)}" fill="var(${i>=n-3?"--s2":"--s1"})"/>`).join("")}</svg>`};
 function celda(c,r,mx,i){const v=r[c.k];let h,cl=[c.s?"tx-s":"",c.txt&&c.k!=="inc"?"tx-tx":""];
  if(c.spark)h=spark(v);
  else if(t==="distritos"&&c.k==="n")h=`<button type="button" class="tx-dis" data-u="${esc(r.u)}">${esc(titulo(v))}</button>`;
  else if(c.txt)h=esc(c.cod||!["n","p","d"].includes(c.k)?v:titulo(v));
  else if(c.k==="nivel")h=`<span class="tx-niv n${Number(v)||0}">${num(v)}</span>`;
  else{h=c.crudo?esc(v):num(v,c.d);if(c.k==="t"&&r.ine==="sí")h=`<span title="Tasa inestable" aria-hidden="true">≈ </span><span class="tx-sr">tasa inestable: </span>`+h}
  if(c.b&&v>0){cl.push("tx-b");return`<td role="cell" class="${cl.join(" ")}" data-c="${esc(c.t)}"><span>${h}</span><i style="width:${(v/mx[c.k]*100).toFixed(1)}%"></i></td>`}
  cl=cl.filter(Boolean).join(" ");return i===0?`<th scope="row" role="rowheader" class="${cl}" data-c="${esc(c.t)}"><span>${h}</span></th>`:`<td role="cell" class="${cl}" data-c="${esc(c.t)}"><span>${h}</span></td>`}
 let filas=[];
 function dibuja(){const M=MS[t],cs=visibles(M);filas=aplica(M,e);const np=Math.max(1,Math.ceil(filas.length/POR));e.pag=Math.min(e.pag,np-1);
  const mx=Object.fromEntries(cs.filter(c=>c.b).map(c=>[c.k,filas.reduce((m,r)=>Math.max(m,r[c.k]||0),0)||1])),ini=e.pag*POR,pg=filas.slice(ini,ini+POR);
  $(".tx-tot").innerHTML=M.tot(filas).map(([a,b])=>`<span><b>${esc(a)}</b> ${esc(b)}</span>`).join("");
  F("ord").value=e.ord||"";const bd=$('[data-a="dir"]');bd.textContent=e.dir==="asc"?"↑ Ascendente":"↓ Descendente";bd.disabled=!e.ord;
  $(".tx-tabla").setAttribute("aria-label",M.cap);raiz.classList.toggle("tx-todas",todas);
  $(".tx-tabla").innerHTML=filas.length?`<table role="table"><caption class="tx-sr">${esc(M.cap)}</caption><thead role="rowgroup"><tr role="row">${cs.map(c=>`<th scope="col" role="columnheader" aria-sort="${e.ord===c.k?e.dir==="asc"?"ascending":"descending":"none"}"><button type="button" data-o="${c.k}">${esc(c.t)}<span aria-hidden="true">${e.ord===c.k?e.dir==="asc"?" ↑":" ↓":""}</span></button></th>`).join("")}</tr></thead><tbody role="rowgroup">${pg.map(r=>`<tr role="row"${r.inc==="sí"||r.par==="sí"?' class="tx-inc"':""}>${cs.map((c,i)=>celda(c,r,mx,i)).join("")}</tr>`).join("")}</tbody></table>`:'<p class="nota">Ninguna fila cumple esos filtros.</p>';
  $(".tx-pag").innerHTML=filas.length>POR?`<button type="button" class="mini" data-p="-1"${e.pag?"":" disabled"}>‹ Anterior</button><span>${num(ini+1)}–${num(ini+pg.length)} de ${num(filas.length)}</span><button type="button" class="mini" data-p="1"${e.pag<np-1?"":" disabled"}>Siguiente ›</button>`:""}
 function cambia(k,foco){if(k===t)return;t=k;sinFil();todas=false;$(".tx-mas").setAttribute("aria-pressed",false);defecto();llena();dibuja();guarda();if(foco)$(`#tx-t-${k}`).focus()}
 let deb;
 raiz.addEventListener("input",ev=>{const k=ev.target.dataset?.f;if(!k)return;
  if(k==="ord"){e.ord=ev.target.value||null}else if(k==="fal")e.fal=ev.target.checked;else if(k==="cmin"||k==="tmin"){const n=Number(ev.target.value);e[k]=Number.isFinite(n)&&n>0?Math.min(n,1e7):0}else e[k]=ev.target.value;
  e.pag=0;clearTimeout(deb);deb=setTimeout(()=>{dibuja();guarda()},k==="q"?120:0)});
 $(".tx-tabs").addEventListener("keydown",ev=>{const ks=Object.keys(MS),i=ks.indexOf(t),n={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:ks.length-1}[ev.key];if(n==null)return;ev.preventDefault();cambia(ks[(n+ks.length)%ks.length],true)});
 raiz.addEventListener("click",async ev=>{const b=ev.target.closest("button");if(!b)return;const s=b.dataset,M=MS[t];
  if(s.t)return cambia(s.t);
  if(s.u)return void dispatchEvent(new CustomEvent("dengue:distrito",{detail:s.u}));
  if(s.o){if(e.ord===s.o)e.dir=e.dir==="asc"?"desc":"asc";else{e.ord=s.o;e.dir=M.cols.find(c=>c.k===s.o).txt?"asc":"desc"}e.pag=0;dibuja();guarda();return $(`[data-o="${s.o}"]`)?.focus()}
  if(s.p){e.pag+=+s.p;dibuja();guarda();$(".tx-tabla").focus({preventScroll:true});return $(".tx-tot").scrollIntoView({block:"start"})}
  const nom=`dengue-peru-${t}-${N.corte.fin_se}`;
  if(s.a==="csv"){baja(nom+".csv",aCSV(M.cols,filas),"text/csv;charset=utf-8");msg(`${num(filas.length)} filas`)}
  else if(s.a==="json"){baja(nom+".json",JSON.stringify({fuente:"CDC-MINSA, sala diaria de dengue; datos abiertos del MINSA. Sitio no oficial",sitio:"https://unimauro.github.io/dengue-peru/",corte:N.corte,cuadro:M.cap,notas:M.nota,filtros:Object.fromEntries(params()),columnas:Object.fromEntries(M.cols.map(c=>[c.x,c.t])),filas:filas.map(limpia).map(r=>Object.fromEntries(M.cols.map(c=>[c.x,r[c.k]??null])))},null,1),"application/json");msg(`${num(filas.length)} filas`)}
  else if(s.a==="copia")msg(await copia(aTSV(M.cols,filas))?`Copiado: ${num(filas.length)} filas`:"No se pudo copiar");
  else if(s.a==="enlace")msg(await copia(`${location.origin}${location.pathname}?${params()}#${raiz.closest("section")?.id||"t-app"}`)?"Enlace copiado":"No se pudo copiar");
  else if(s.a==="limpia"){sinFil();defecto();llena();dibuja();guarda()}
  else if(s.a==="dir"){e.dir=e.dir==="asc"?"desc":"asc";e.pag=0;dibuja();guarda()}
  else if(s.a==="mas"){todas=!todas;b.setAttribute("aria-pressed",todas);raiz.classList.toggle("tx-todas",todas)}});
 llena();dibuja();
 if(vino&&!QS.get("d")&&["","#t-app","#"+raiz.closest("section")?.id].includes(location.hash))setTimeout(()=>{if(!tocado)raiz.scrollIntoView({block:"start"})},500);
 J("descargas/indice.json").then(I=>{const kb=b=>b<1024?`${b} B`:b<1048576?`${num(b/1024)} KB`:`${num(b/1048576,1)} MB`,ok=(I.archivos||[]).filter(a=>/^[\w-]+\.(csv|xlsx)$/.test(a.f));
  $(".tx-desc").innerHTML=`<h3>Descargar toda la data</h3><p class="nota">Corte ${esc(I.corte)} ${esc(I.hora)}, SE ${esc(I.se)} · ${num(I.total)} casos. Datos agregados, sin información personal.${I.corte!==N.corte.fin_se||I.total!==N.total?" <b>Estos archivos son de un corte anterior al de los cuadros.</b>":""}</p><ul class="tx-arch">${ok.map(a=>`<li><a href="descargas/${esc(a.f)}" download><b>${esc(a.n)}</b><small>${esc(a.f.split(".").pop().toUpperCase())} · ${kb(Number(a.b)||0)}${a.filas?` · ${num(a.filas)} filas`:""} · corte ${esc(I.corte)}</small></a></li>`).join("")}</ul>`}).catch(()=>{$(".tx-desc").innerHTML='<p class="nota">Las descargas completas no están disponibles ahora; usa los botones CSV y JSON.</p>'});
}
if(raiz){if(QS.has("t")||!("IntersectionObserver"in window))monta();else new IntersectionObserver((v,o)=>{if(v.some(x=>x.isIntersecting)){o.disconnect();monta()}},{rootMargin:"800px"}).observe(raiz)}
export{modelo};
