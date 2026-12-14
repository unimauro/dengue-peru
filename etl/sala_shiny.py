"""Sala diaria del CDC (desde 13-dic-2026 es una app Shiny). Abre la página UNA vez en Chrome sin ventana,
espera a que se habiliten los botones de descarga oficiales y guarda sus archivos en data/crudo/shiny/.
Sin formularios ni reintentos agresivos: una visita por corrida."""
import asyncio, base64, json, os, shutil, subprocess, sys, tempfile, time
from pathlib import Path
import websockets
URL = "https://app7.dge.gob.pe/maps2/shiny_sala_diaria_web/?enf=dengue"
CH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
OUT = Path(__file__).resolve().parent.parent/"data"/"crudo"/"shiny"
JS_LISTO = """(()=>{const a=[...document.querySelectorAll('a.shiny-download-link')];return {n:a.length,ok:a.filter(x=>x.getAttribute('href')&&!x.classList.contains('disabled')).length,ids:a.filter(x=>x.getAttribute('href')&&!x.classList.contains('disabled')).map(x=>x.id),kpi:(document.getElementById('tab-kpi_row')||{}).innerText||''}})()"""
JS_BAJA = """(async()=>{const r={};for(const a of document.querySelectorAll('a.shiny-download-link')){const h=a.getAttribute('href');if(!h||a.classList.contains('disabled')||/_img$/.test(a.id))continue;try{const q=await fetch(h);const b=new Uint8Array(await q.arrayBuffer());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));r[a.id]={st:q.status,cd:q.headers.get('content-disposition')||'',ct:q.headers.get('content-type')||'',b64:btoa(s)}}catch(e){r[a.id]={err:String(e)}}}
const t={};document.querySelectorAll('[id^=tab-tit_],[id^=tab-foot_],#tab-kpi_row').forEach(e=>t[e.id]=e.innerText);r.__textos={b64:btoa(unescape(encodeURIComponent(JSON.stringify(t))))};return JSON.stringify(r)})()"""
async def main():
    tmp = tempfile.mkdtemp(prefix="sala-"); p = subprocess.Popen([CH, "--headless=new", "--disable-gpu", f"--user-data-dir={tmp}", "--remote-debugging-port=0", "--window-size=1400,2400", "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        f = Path(tmp)/"DevToolsActivePort"
        for _ in range(100):
            if f.exists() and f.read_text().strip(): break
            time.sleep(.1)
        port = f.read_text().split()[0]
        import urllib.request
        tg = json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/json"))
        ws_url = next(t for t in tg if t["type"] == "page")["webSocketDebuggerUrl"]
        async with websockets.connect(ws_url, max_size=200_000_000) as ws:
            n = 0
            async def cmd(m, **pa):
                nonlocal n; n += 1; i = n; await ws.send(json.dumps({"id": i, "method": m, "params": pa}))
                while True:
                    x = json.loads(await ws.recv())
                    if x.get("id") == i: return x.get("result", x)
            ev = lambda e: cmd("Runtime.evaluate", expression=e, awaitPromise=True, returnByValue=True)
            await cmd("Page.navigate", url=URL)
            t0 = time.time(); est = None
            while time.time()-t0 < 120:                      # 1) que carguen los indicadores
                await asyncio.sleep(3); est = (await ev(JS_LISTO))["result"].get("value")
                if est and "CASOS TOTALES" in est["kpi"]: break
            # 2) Shiny solo calcula lo visible: mostrar cada pestaña una vez, sin cambiar filtros
            for nom in ["Tendencia territorial", "Mapa", "Edad y sexo", "Indicadores", "Matrices semanales", "Tendencias"]:
                await ev("(()=>{const e=[...document.querySelectorAll('a[data-bs-toggle],a[data-toggle],button,a.nav-link,label')].find(x=>x.innerText.trim()==%s);if(e)e.click();return !!e})()" % json.dumps(nom))
                for _ in range(10):
                    await asyncio.sleep(2); est = (await ev(JS_LISTO))["result"].get("value")
                    if est["ok"] == est["n"]: break
                if est["ok"] == est["n"]: break
            # 3) botones aún apagados: abrir las pestañas (anidadas) que los contienen
            for _ in range(3):
                faltan = (await ev("""(()=>{const r=[];for(const a of document.querySelectorAll('a.shiny-download-link.disabled')){const ps=[];let e=a;while(e=e.parentElement?.closest('.tab-pane'))ps.unshift(e.id);for(const id of ps){const l=document.querySelector(`[data-bs-target="#${id}"],[href="#${id}"],[data-value][data-bs-target="#${id}"]`);if(l)l.click()}r.push(a.id+':'+ps.join('>'))}return r})()"""))["result"].get("value")
                print("abriendo", faltan)
                if not faltan: break
                for _ in range(8):
                    await asyncio.sleep(2); est = (await ev(JS_LISTO))["result"].get("value")
                    if est["ok"] == est["n"]: break
            if os.environ.get("DEPURA"):
                d=(await ev("JSON.stringify({kpi:(document.getElementById('tab-kpi_row')||{}).innerText,body:document.body.innerText.slice(0,1500),dis:!!document.querySelector('#shiny-disconnected-overlay'),con:!!(window.Shiny&&Shiny.shinyapp&&Shiny.shinyapp.isConnected()),hrefs:[...document.querySelectorAll('a.shiny-download-link')].map(a=>a.id+'='+a.getAttribute('href')+'|'+a.className)})"))["result"]["value"]; print(d)
                sc=await cmd("Page.captureScreenshot"); open(os.environ["DEPURA"],"wb").write(base64.b64decode(sc["data"]))
            print("estado", est and {k: est[k] for k in ("n", "ok")}, round(time.time()-t0), "s")
            print("habilitadas", est["ids"]); assert {"tab-dl_tbl_dep", "tab-dl_tbl_dis", "tab-dl_casos_sem"} <= set(est["ids"]), "la sala no habilitó las descargas"
            await asyncio.sleep(2)
            r = json.loads((await ev(JS_BAJA))["result"]["value"])
            # fallecidos por etapa de vida: el mismo botón, con la opción «DEF» que ofrece la página
            await ev("Shiny.setInputValue('tab-edad_tipo','DEF',{priority:'event'})"); await asyncio.sleep(6)
            r2 = json.loads((await ev(JS_BAJA))["result"]["value"]); r["tab-dl_tbl_edad_def"] = r2["tab-dl_tbl_edad_sexo"]
            await ev("Shiny.setInputValue('tab-edad_tipo','CASOS',{priority:'event'})")
            # serie nacional confirmados/probables: del gráfico principal (no hay botón para ella)
            for nom in ["Tendencias", "Tendencia general"]:
                await ev("(()=>{const e=[...document.querySelectorAll('a.nav-link,button,label,a')].find(x=>x.innerText.trim()==%s);if(e)e.click()})()" % json.dumps(nom))
                await asyncio.sleep(4)
            g = (await ev("""JSON.stringify([...document.querySelectorAll('.echarts4r')].map(el=>{const i=window.echarts&&echarts.getInstanceByDom(el);if(!i)return null;const o=i.getOption();return {id:el.id,titulo:(o.title||[]).map(t=>t.text).join(' '),series:(o.series||[]).map(s=>({name:s.name,data:(s.data||[]).map(d=>d&&d.value!==undefined?d.value:d)}))}}).filter(Boolean))"""))["result"]["value"]
            r["__graficos"] = {"b64": base64.b64encode(g.encode()).decode()}
        nuevo = OUT.with_name("shiny.tmp"); shutil.rmtree(nuevo, ignore_errors=True); nuevo.mkdir(parents=True)
        for k, x in r.items():
            if "b64" not in x: print("falló", k, x); continue
            b = base64.b64decode(x["b64"]); ext = ".json" if k.startswith("__") else (".xlsx" if b[:2] == b"PK" else ".csv")
            assert len(b) < 30_000_000; (nuevo/(k.replace("tab-", "")+ext)).write_bytes(b); print(k, x.get("st"), x.get("ct"), (x.get("cd") or "")[:80], len(b))
        shutil.rmtree(OUT, ignore_errors=True); nuevo.rename(OUT)
    finally:
        p.terminate(); p.wait(10); shutil.rmtree(tmp, ignore_errors=True)
asyncio.run(main())
