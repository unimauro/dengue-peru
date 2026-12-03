"""Lee la sala situacional pública de metaxénicas del CDC-MINSA (Shiny) → data/crudo/*.json.

Uso: ~/.venvs/dengue-peru/bin/python etl/cdc_sala.py
Una sola carga de página por corrida (el servidor corta cada sesión al minuto y no acepta consultas por departamento). Si la página cambia o falla, termina con error
y NO toca los datos publicados.
"""
import asyncio, json, random, re, string, time, urllib.request
from pathlib import Path
import websockets

RAIZ = Path(__file__).resolve().parent.parent
CRUDO = RAIZ / "data" / "crudo"
HOST, RUTA = "app7.dge.gob.pe", "/maps2/shiny_metaxenicas_web/"
SERIE = "ten-fig02a-echart"


def iniciales(html):
    """Los mismos valores que envía un navegador al abrir la página."""
    outs = []
    for t in re.findall(r"<[a-z]+ [^>]*>", html):
        i, c = re.search(r'\bid="([^"]+)"', t), re.search(r'class="([^"]*)"', t)
        if i and c and re.search(r"html-widget-output|shiny-[a-z]+-output|reactable", c[1]) and not i[1].startswith("spinner"):
            outs.append(i[1])
    d = {}
    for o in outs:
        d.update({f".clientdata_output_{o}_hidden": o.startswith("dir-"), f".clientdata_output_{o}_width": 900, f".clientdata_output_{o}_height": 400})
    for p in ("ten", "dir"):
        for t in ("tog01", "tog02a", "tog02b", "tog02c", "tog03a", "tog03b"):
            d[f"{p}-{t}"] = "1"
        anio = re.search(rf'id="{p}-fyear".*?value="(\d{{4}})" selected', html, re.S)
        d.update({f"{p}-fyear": anio[1], f"{p}-fenfe": "DENGUE", f"{p}-fdepa-filter": "1", f"{p}-run:shiny.action": 0})
    d.update({"ten-fprov-filter": "0", "ten-fdist-filter": "0", ".clientdata_pixelratio": 1, ".clientdata_url_protocol": "https:",
              ".clientdata_url_hostname": HOST, ".clientdata_url_port": "", ".clientdata_url_pathname": RUTA, ".clientdata_url_search": "",
              ".clientdata_url_hash_initial": "", ".clientdata_url_hash": "", ".clientdata_singletons": ""})
    return outs, d


async def main():
    req = urllib.request.Request(f"https://{HOST}{RUTA}", headers={"User-Agent": "Mozilla/5.0"})
    outs, init = iniciales(urllib.request.urlopen(req, timeout=90).read().decode())
    al = string.ascii_letters + string.digits
    url = f"wss://{HOST}{RUTA}__sockjs__/n={''.join(random.choices(al, k=18))}/{random.randint(100,999)}/{''.join(random.choices(string.ascii_lowercase, k=8))}/websocket"
    n = 0
    async with websockets.connect(url, max_size=None, open_timeout=60, ping_interval=None) as w:
        async def enviar(p):
            nonlocal n
            await w.send(json.dumps([f"{n:X}#0|{p}"])); n += 1

        async def leer(listo, espera=240):
            vals, fin = {}, time.time() + espera
            while time.time() < fin:
                m = await asyncio.wait_for(w.recv(), max(1, fin - time.time()))
                if m == "o":
                    await enviar("o|"); await enviar("m|" + json.dumps({"method": "init", "data": init})); continue
                if not m.startswith("a["): continue
                for x in json.loads(m[1:]):
                    p = x.split("|", 2)
                    if len(p) < 3: continue
                    if p[0].endswith("#0") and p[1] == "c": raise SystemExit(f"sesión cerrada: {p[2][:200]}")
                    j = json.loads(p[2])
                    if j.get("errors"): print("aviso:", str(j["errors"])[:200])
                    vals.update(j.get("values") or {})
                if listo(vals): return vals
            raise SystemExit("tiempo agotado")

        vals = await leer(lambda v: {SERIE, "ten-tbl08a-tbl", "ten-map07-echart01", "ten-map07-echart02", "ten-map07-echart03", "ten-tbl06b-tbl"} <= set(v))
        CRUDO.mkdir(parents=True, exist_ok=True)
        (CRUDO / "nacional.json").write_text(json.dumps(vals, ensure_ascii=False))
        print("nacional ok", flush=True)

if __name__ == "__main__":
    asyncio.run(main())
