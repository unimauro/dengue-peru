"""Videos verticales (1080x1920) desde site/data/*.json. Uso: video.py revisar | voz N | render N | cuadro N t salida.png
Guiones en videos/guion-N.txt; la voz cruda se guarda en videos/crudo/ y NO se vuelve a pagar mientras exista. Requiere pillow, ffmpeg y (solo voz) ELEVENLABS_API_KEY."""
import base64, itertools, json, math, os, re, subprocess, sys, unicodedata, urllib.request
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

R = Path(__file__).resolve().parent.parent; V = R/"videos"; CR = V/"crudo"; OUT = Path.home()/"Downloads"/"dengue-tiktok"
J = lambda n: json.load(open(R/"site"/"data"/f"{n}.json"))
N, D, X, REC = J("nacional"), J("departamentos"), J("distritos"), J("recomendaciones")
FF = "/opt/homebrew/bin/ffmpeg"; FP = "/opt/homebrew/bin/ffprobe"
TIT = {1: "avance-dengue-2026", 2: "lima-distritos", 3: "ninos-senales-alarma"}
SAMU = "106"  # no está en recomendaciones.json; sale de site/atencion.html
L113 = next(t["numero"] for t in REC["telefonos"] if "113" in t["numero"])

# ---------- datos ----------
sin = lambda s: "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
js = (R/"site"/"js"/"app.js").read_text()
LM = json.loads(re.search(r"const LM=(\{.*?\});", js).group(1)); CORTO = json.loads(re.search(r"const CORTO=(\{.*?\});", js).group(1).replace("[.", "[0."))
CORTO = {**CORTO, "ANCON": "Ancón", "BRENA": "Breña", "JESUS MARIA": "Jesús María", "PACHACAMAC": "Pachacámac", "LURIN": "Lurín", "RIMAC": "Rímac", "INDEPENDENCIA": "Independ."}
LIMT = json.loads(re.search(r"LIM=\{.*?\bt:(\[[^\]]*\])", js).group(1).replace("[.", "[0."))
LIMA = {sin(x["n"]).upper(): x for x in X if x["u"].startswith("1501")}
TILD = {"SAN MARTIN": "San Martín", "JUNIN": "Junín", "HUANUCO": "Huánuco", "ANCASH": "Áncash", "MADRE DE DIOS": "Madre de Dios", "LA LIBERTAD": "La Libertad", "APURIMAC": "Apurímac"}
nom = lambda d: TILD.get(d, d.title())
corto = lambda k: CORTO.get(k, k.title())
ACUM = {d["d"]: [0]+list(itertools.accumulate(d["sem"])) for d in D}
NAC = [sum(a[i] for a in ACUM.values()) for i in range(49)]
SEMN = [s["conf"]+s["prob"] for s in N["semanal"] if s["s"].startswith("2026")]
f = lambda n: f"{n:,}".replace(",", " ")
def letras(n):
    U = "cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve".split()
    if n < 30: return U[n]
    if n < 100: return "treinta cuarenta cincuenta sesenta setenta ochenta noventa".split()[n//10-3]+(f" y {U[n%10]}" if n % 10 else "")
    if n == 100: return "cien"
    if n < 1000: return "ciento doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos".split()[n//100-1]+(" "+letras(n % 100) if n % 100 else "")
    return ("mil" if n//1000 == 1 else letras(n//1000)+" mil")+(" "+letras(n % 1000) if n % 1000 else "")
G = {k: (V/f"guion-{k}.txt").read_text().strip() for k in (1, 2, 3)}
RKT = sorted(LIMA, key=lambda k: -LIMA[k]["t"]); RKC = sorted(LIMA, key=lambda k: -LIMA[k]["c"])
ED = {e["variable"].split(" (")[0]: e for e in N["edad_sexo"]}; NI, AD = ED["Niño"]["q_cne"], ED["Adolescente"]["q_cne"]
PCT = 100*(NI+AD)/N["total"]
SIG = [s["texto"].rstrip(".") for s in REC["signos_alarma"]]
FSIG = "Fuentes: OPS, OMS, CDC EE. UU., El Comercio"
def revisar():
    assert all(len(g) <= 480 for g in G.values()) and not any(c.isdigit() for g in G.values() for c in g)
    assert all(g.endswith("porque creemos en el Amor de los Seres Humanos.".replace("porque", "Porque")) for g in G.values())
    assert NAC[48] == N["total"] == sum(d["casos"] for d in D) and all(sum(d["sem"]) == d["casos"] for d in D) and [sum(d["sem"][i] for d in D) for i in range(48)] == SEMN
    g = G[1]; assert letras(N["total"]) in g and letras(ACUM["SAN MARTIN"][20]) in g and max(ACUM, key=lambda k: ACUM[k][20]) == "SAN MARTIN"
    top = sorted(ACUM, key=lambda k: -ACUM[k][48])[:3]; assert top == ["LA LIBERTAD", "LAMBAYEQUE", "PIURA"] and sum(ACUM[k][48] for k in top)*2 > N["total"]
    assert f"{letras(N['fallecidos'])} fallecidos confirmados y {letras(N['en_investigacion'])} en investigación" in g.lower() and "incompletas" in g
    g = G[2].lower(); assert RKT[:4] == ["ANCON", "PUENTE PIEDRA", "PACHACAMAC", "CARABAYLLO"] and f"{letras(round(LIMA['ANCON']['t']))}." in g
    assert RKC[0] == "SAN JUAN DE LURIGANCHO" and f"{letras(LIMA[RKC[0]]['c'])}." in g and set(LM) == set(LIMA) and len(LM) == 43
    g = G[3].lower(); n = math.ceil(PCT); assert n-PCT < .5 and f"casi {letras(n)} de cada cien" in g and L113 == "113" and f"SAMU {SAMU}" in (R/"site"/"atencion.html").read_text()
    t = " ".join(SIG).lower()
    for w in ("dolor de barriga intenso y continuo", "vómitos que no paran", "sangrado", "mucho cansancio", "inquietud", "somnolencia", "respiración rápida", "piel pálida y fría"): assert w in t and w in g, w
    q = json.dumps(REC["que_hacer"], ensure_ascii=False); assert "acude de inmediato a emergencia" in q and "Ve aunque la fiebre ya haya bajado" in q and "No te automediques" in q
    assert "Limpia y tapa cada semana los recipientes de agua" in q and len(SIG) == 6
    print("OK", {k: len(v) for k, v in G.items()}, "corte", N["corte"]["fin_se"], f"{PCT:.2f} %")
CORTE = "3-dic-2026"; assert N["corte"]["fin_se"] == "2026-12-03"

# ---------- voz ----------
def voz(k):
    revisar(); CR.mkdir(parents=True, exist_ok=True); m = CR/f"voz-{k}.mp3"; a = CR/f"voz-{k}.json"
    if m.exists(): return print("ya existe", m)
    q = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/WrKMouCyVAmTemNLZkOw/with-timestamps?output_format=mp3_44100_128", headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"},
        data=json.dumps({"text": G[k], "model_id": "eleven_multilingual_v2", "voice_settings": {"stability": .55, "similarity_boost": .8, "style": .25, "use_speaker_boost": True, "speed": .95}}).encode())
    raw = urllib.request.urlopen(q, timeout=180).read(); (CR/f"respuesta-{k}.json").write_bytes(raw); r = json.loads(raw)
    m.write_bytes(base64.b64decode(r["audio_base64"])); a.write_text(json.dumps({"texto": G[k], **r["alignment"]}, ensure_ascii=False)); (CR/f"respuesta-{k}.json").unlink()
def dur(p): return float(subprocess.run([FP, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True, check=True).stdout)
RET = .2; COLA = 1.8
def palabras(k):
    a = json.load(open(CR/f"voz-{k}.json")); assert a["texto"] == G[k], "el guion cambió después de grabar"
    ch, s, e = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]; t = "".join(ch); assert t == G[k]
    return [(m.group(), s[m.start()]+RET, e[m.end()-1]+RET, m.start()) for m in re.finditer(r"\S+", t)]

# ---------- lienzo ----------
S = 2; W, H = 1080, 1920; X0, X1 = 60, 950; AN = X1-X0
CL = dict(fondo="#f4f1e8", panel="#fffdf7", borde="#dcd5c4", tinta="#2a1238", tenue="#6a5873", acento="#b3300f", m=["#f7ece6", "#fad9d0", "#f4b3a3", "#e8785f", "#d03a12", "#8a1a0d"], s2="#e0a897")
OS = dict(fondo="#1b1022", panel="#2d1b37", borde="#46324f", tinta="#f5edf2", tenue="#c9bacf", acento="#ff8f6b", m=CL["m"], s2="#8f4a3c")
rgb = lambda c: tuple(int(c[i:i+2], 16) for i in (1, 3, 5)) if isinstance(c, str) else c
mix = lambda a, b, t: tuple(round(x+(y-x)*t) for x, y in zip(rgb(a), rgb(b)))
cl = lambda x: max(0., min(1., x)); sua = lambda x: (lambda x: x*x*(3-2*x))(cl(x)); en = lambda t, a, d=.45: sua((t-a)/d)
@lru_cache(None)
def fu(px, w="b", cond=False): return ImageFont.truetype(f"/System/Library/Fonts/Avenir Next{' Condensed' if cond else ''}.ttc", round(px*S), index={"b": 0, "d": 2, "m": 5, "h": 8}[w])
@lru_cache(None)
def anc(s, px, w="b", c=False): return fu(px, w, c).getlength(s)/S
class Lz:
    def __init__(z, P): z.P = P; z.im = Image.new("RGB", (W*S, H*S), P["fondo"]); z.d = ImageDraw.Draw(z.im)
    def r(z, x, y, w, h, c, rad=0, o=None, ow=2):
        if w < 1 or h < 1: return
        z.d.rounded_rectangle([x*S, y*S, (x+w)*S-1, (y+h)*S-1], min(rad, w/2, h/2)*S, fill=rgb(c) if c else None, outline=rgb(o) if o else None, width=int(ow*S))
    def t(z, x, y, s, px, c, w="b", a="ls", cond=False): z.d.text((x*S, y*S), s, rgb(c), fu(px, w, cond), anchor=a)
    def hatch(z, x, y, w, h, c, bg):
        if w < 1 or h < 1: return
        im = Image.new("RGB", (max(1, round(w*S)), max(1, round(h*S))), bg); d = ImageDraw.Draw(im); q = 13*S
        for i in range(-im.height-q*2, im.width+q, q): d.line([i-(round(x*S) % q), im.height, i+im.height-(round(x*S) % q), 0], fill=rgb(c), width=5*S)
        d.rectangle([0, 0, im.width-1, im.height-1], outline=rgb(c), width=2*S); z.im.paste(im, (round(x*S), round(y*S)))
def parte(s, px, an, w="b", c=False):
    o = [""]
    for p in s.split():
        q = (o[-1]+" "+p).strip()
        if anc(q, px, w, c) <= an or not o[-1]: o[-1] = q
        else: o.append(p)
    return o
def subs(ws):
    """grupos de 1-2 líneas que no cruzan el fin de frase"""
    G_, g = [], []
    for w in ws:
        if g and (len(parte(" ".join(x[0] for x in g+[w]), 56, AN-40)) > 2 or g[-1][0][-1] in ".?:!" or (g[-1][0][-1] in ",;" and len(" ".join(x[0] for x in g)) > 26)): G_.append(g); g = []
        g.append(w)
    return G_+[g]
def equi(s):
    n = len(parte(s, 56, AN-40)); a = AN-40
    while len(parte(s, 56, a-10)) == n and max(anc(l, 56) for l in parte(s, 56, a-10)) <= a-10: a -= 10
    return parte(s, 56, a)
def subtit(z, t, gr):
    g = None
    for i, q in enumerate(gr):
        fin = gr[i+1][0][1] if i+1 < len(gr) else q[-1][2]+.5
        if q[0][1]-.06 <= t < fin-.06 and t < q[-1][2]+.5: g = q
    if not g: return
    li = equi(" ".join(x[0] for x in g)); y = 1372 if len(li) == 2 else 1406; cx = (X0+X1)/2
    act = max((i for i, x in enumerate(g) if x[1] <= t+.03), default=0); n = 0
    z.r(X0, 1308, AN, 152, z.P["tinta"], 22)
    for l in li:
        x = cx-anc(l, 56)/2
        for p in l.split():
            w = anc(p, 56)
            if n == act: z.r(x-9, y-50, w+18, 64, "#b3300f" if z.P is CL else "#ff8f6b", 12)
            z.t(x, y, p, 56, ("#ffffff" if z.P is CL else "#1b1022") if n == act else z.P["fondo"]); x += w+anc(" ", 56); n += 1
        y += 68
def marco(z, t, T, tit, sub=None):
    P = z.P; z.r(X0, 172, AN, 12, P["borde"], 6); z.r(X0, 172, max(12, AN*cl(t/T)), 12, P["acento"], 6)
    y = 250
    px = 62
    while any(anc(l, px, "h") > AN for l in tit): px -= 1
    for l in tit: z.t(X0, y, l, px, P["tinta"], "h"); y += 66
    if sub: z.t(X0, y-8, sub, 42, P["tenue"], "d")
    z.t(X0, 1516, f"{'Casos' if P is OS else 'Fuente'}: CDC-MINSA · corte {CORTE}", 42, P["tenue"], "d")
def titulo(z, y, lis, px, c=None):
    for l in lis: z.t(X0, y, l, px, c or z.P["tinta"], "h"); y += px*1.08
    return y
def mezcla(a, b, k):
    if k <= 0: return a
    if k >= 1: return b
    return Image.blend(a, b, k)
def cierre(z, t, t0, frase):
    P = z.P; k = en(t, t0); y = 520+30*(1-k)
    y = titulo(z, y, frase, 84)
    z.r(X0, y-20, 160, 12, P["acento"], 6)
    z.t(X0, y+90, "Busca tu región y tu distrito:", 50, P["tenue"], "d")
    z.r(X0, y+130, AN, 120, P["acento"], 26); z.t((X0+X1)/2, y+208, "unimauro.github.io/dengue-peru", 51, "#ffffff" if P is CL else "#1b1022", a="ms")
    z.t(X0, y+330, "Elaborado por Unimauro", 46, P["tinta"], "d")

# ---------- escenas ----------
def ini(ws, g, frag): # tiempo en que empieza el fragmento
    i = g.index(frag); return next(w[1] for w in ws if w[3]+len(w[0]) > i)
def finf(ws, g, frag):
    i = g.index(frag)+len(frag); return [w for w in ws if w[3] < i][-1][2]
def lerp(a, x): i = min(47, int(x)); return a[i]+(a[i+1]-a[i])*(x-i)
def arma1(ws, T):
    g = G[1]; t20 = ini(ws, g, "veinte"); h20 = finf(ws, g, "casos."); t48 = finf(ws, g, "la mitad."); tv = ini(ws, g, "Van"); tf = ini(ws, g, "Ciento sesenta"); ti = ini(ws, g, "Las últimas"); tc = ini(ws, g, "Porque")
    ks = [k for k in ACUM if any(sorted(ACUM, key=lambda q: -ACUM[q][w]).index(k) < 8 for w in range(1, 49))]
    def sem(t):
        if t < t20: return 1+19*sua((t-1.6)/(t20-1.6)) if t20 > 1.6 else 1
        if t < h20: return 20
        if t < t48: return 20+28*(lambda u: u*u*(3-2*u)*.5+u*.5)(cl((t-h20)/(t48-h20)))
        return 48
    @lru_cache(None)
    def orden(w): return {k: i for i, k in enumerate(sorted(ks, key=lambda k: (-ACUM[k][w], k)))}
    def pos(k, t): # suavizado temporal de la posición
        return sum(orden(max(1, int(sem(max(0, t-.04*j))+1e-6)))[k] for j in range(8))/8
    def carrera(t):
        z = Lz(CL); P = CL; w = sem(t); wi = int(w+1e-6); marco(z, t, T, ["Así avanzó el dengue en 2026"], "Acumulados: confirmados y probables")
        z.t(X0, 400, "Semana", 50, P["tenue"], "d"); z.t(X0+195, 400, str(wi), 88, P["acento"], "h")
        z.t(X1, 400, f(NAC[wi]), 80, P["tinta"], "h", "rs"); z.t(X1-anc("140 594", 80, "h")-16, 400, "país", 46, P["tenue"], "d", "rs")
        mx = max(lerp(ACUM[k], w) for k in ks); pas = 92; nb = 8; BW = AN-170; y0 = 438
        for k in sorted(ks, key=lambda k: -pos(k, t)):
            p = pos(k, t)
            if p > nb-.45: continue
            v = lerp(ACUM[k], w); y = y0+p*pas; an_ = max(6, BW*v/mx); al = cl((nb-.45-p)/.4)
            c = P["acento"] if k in ("LA LIBERTAD", "LAMBAYEQUE", "PIURA") else "#7a6784"; c = mix(P["fondo"], c, al)
            z.r(X0, y+4, AN, 80, P["fondo"]); z.t(X0, y+38, nom(k), 41, mix(P["fondo"], P["tinta"], al), "d")
            b = BW*min(v, ACUM[k][45])/mx if w > 45 else an_
            z.r(X0, y+46, max(6, b), 36, c, 5)
            if w > 45 and an_-b > 1: z.hatch(X0+b, y+46, an_-b, 36, c, P["fondo"])
            z.t(X0+an_+12, y+79, f(ACUM[k][wi]), 44, mix(P["fondo"], P["tinta"], al))
        z.r(X0, 1196, 64, 36, P["acento"], 5); z.t(X0+80, 1230, "La Libertad, Lambayeque y Piura", 42, P["tinta"], "d")
        if w > 45: z.hatch(X0, 1246, 64, 40, mix(P["fondo"], P["acento"], 1), P["fondo"]); z.t(X0+80, 1281, "Semanas 46-48: incompletas", 42, P["tinta"])
        return z
    def gancho(t):
        z = Lz(CL); P = CL; marco(z, t, T, []); z.t(X0, 300, "DENGUE · PERÚ 2026", 52, P["acento"])
        ws_ = 1+int(47*sua(t/1.15)+1e-6); y = titulo(z, 440, ["¿Qué región", "pasó a tener", "más casos?"], 118)
        z.t(X0, 940, "Semana 1", 54, P["tenue"], "d"); z.t(X0, 1040, f(NAC[1]), 110, P["tinta"], "h")
        z.t(X1, 940, f"Semana {ws_}", 54, P["tenue"], "d", "rs"); z.t(X1, 1040, f(NAC[ws_]), 110, P["acento"], "h", "rs")
        z.t(X0, 1130, "casos confirmados y probables", 48, P["tinta"], "d"); z.t(X0, 1192, "acumulados en el país", 48, P["tinta"], "d")
        return z
    def fall(t):
        z = Lz(CL); P = CL; marco(z, t, T, ["Dengue en el Perú, 2026"]); k = en(t, tf-.2)
        z.t(X0, 440, f(N["total"]), 150, P["tinta"], "h"); z.t(X0, 506, "casos confirmados y probables", 50, P["tenue"], "d")
        z.r(X0, 600, AN, 4, P["borde"])
        z.t(X0, 800, str(N["fallecidos"]), 150, P["tinta"], "h"); z.t(X0+340, 800, "fallecidos", 54, P["tinta"], "d")
        z.t(X0, 866, "confirmados", 50, P["tenue"], "d")
        z.t(X0, 1056, str(N["en_investigacion"]), 150, P["tinta"], "h"); z.t(X0, 1122, "en investigación", 50, P["tenue"], "d")
        return z
    def incom(t):
        z = Lz(CL); P = CL; marco(z, t, T, ["Casos por semana", "en el país"]); y1 = 1130; h = 640; n0 = 20; xs = SEMN[n0-1:]; pw = AN/len(xs); mx = max(xs)
        for i, v in enumerate(xs):
            k = en(t, ti-.3+i*.012, .6); hh = h*v/mx*k; w = n0+i
            (z.hatch(X0+i*pw, y1-hh, pw-6, hh, P["acento"], P["fondo"]) if w >= 46 else z.r(X0+i*pw, y1-hh, pw-6, hh, "#7a6784", 4))
        z.r(X0, y1+4, AN, 4, P["borde"]); z.t(X0, y1+56, f"Semana {n0}", 42, P["tenue"], "d"); z.t(X1, y1+56, "46-48", 42, P["acento"], "b", "rs")
        k = en(t, ti+.2); c = mix(P["fondo"], P["acento"], k); z.t(X0, 450, "Semanas 46-48:", 58, c); z.t(X0, 516, "incompletas", 58, c)
        z.t(X0, 580, "Los casos llegan", 46, mix(P["fondo"], P["tinta"], k), "d"); z.t(X0, 634, "con retraso", 46, mix(P["fondo"], P["tinta"], k), "d")
        return z
    def fin(t): z = Lz(CL); marco(z, t, T, []); cierre(z, t, tc, ["Busca los", "datos de", "tu región"]); return z
    return CL, [(0, gancho), (2.3, carrera), (max(tv, tf-.35) , fall), (ti-.3, incom), (tc-.2, fin)]

def nivel(v):
    n = -1
    for i, l in enumerate(LIMT):
        if v >= l: n = i
    return max(0, n)
def arma2(ws, T):
    g = G[2]; q = lambda s: ini(ws, g, s); tm, ta, tn, tp, tpa, tca, tsj, tr, tc = q("Miremos"), q("Ancón"), q("mil cuarenta"), q("Puente"), q("Pachacámac"), q("Carabayllo."), q("Pero"), q("Una tasa"), q("Porque")
    tsn = q("San Juan"); PIE = 372; AL = 730 # ventana del mapa
    # cámara: (t, col centro, fila centro, columnas visibles)
    cam = [(0, 4.5, 5.5, 8), (ta-.5, 4.5, 5.5, 8), (ta+.1, 3.5, 2.5, 4), (tpa-.35, 3.5, 2.5, 4), (tpa+.25, 6.5, 8.5, 4), (tca-.35, 6.5, 8.5, 4), (tca+.25, 3.5, 2.5, 4), (tsn-.45, 3.5, 2.5, 4), (tsn+.15, 4.5, 4.5, 4), (999, 4.5, 4.5, 4)]
    def camara(t):
        for a, b in zip(cam, cam[1:]):
            if a[0] <= t <= b[0]: k = sua((t-a[0])/max(.01, b[0]-a[0])); return [x+(y-x)*k for x, y in zip(a[1:], b[1:])]
    pasos = [(ta, "ANCON", "t", "1.ª tasa más alta"), (tp, "PUENTE PIEDRA", "t", "2.ª tasa más alta"), (tpa, "PACHACAMAC", "t", "3.ª tasa más alta"), (tca, "CARABAYLLO", "t", "4.ª tasa más alta"), (tsn, "SAN JUAN DE LURIGANCHO", "c", "Más casos en Lima")]
    ordn = {k: i for i, k in enumerate(sorted(LM, key=lambda k: (LM[k][0], LM[k][1])))}
    def mapa(t):
        z = Lz(CL); P = CL; cx, cy, nc = camara(t); cw = AN/nc; chh = cw*(.66+.16*(8-nc)/4)
        zz = Image.new("RGB", (AN*S, AL*S), P["fondo"]); d = Lz.__new__(Lz); d.P = P; d.im = zz; d.d = ImageDraw.Draw(zz)
        act = next((p for p in reversed(pasos) if t >= p[0]), None)
        for k, (r_, c_) in LM.items():
            x = AN/2+(c_-.5-cx)*cw; y = AL/2+(r_-.5-cy)*chh
            if x < -cw or x > AN or y < -chh or y > AL: continue
            v = LIMA[k]["t"]; a = en(t, .1+ordn[k]*.028, .35) if t < 3 else 1; n = nivel(v)
            if a <= 0: continue
            m = 4; w_, h_ = (cw-2*m)*(.7+.3*a), (chh-2*m)*(.7+.3*a); x_, y_ = x+(cw-w_)/2, y+(chh-h_)/2
            on = act and act[1] == k; ap = act and not on and nc < 6
            co = mix(P["fondo"], P["m"][n], a*(.55 if ap else 1)); tx = "#ffffff" if n >= 4 else P["tinta"]; tx = mix(P["fondo"], tx, a) if not (ap and n >= 4) else "#ffffff"
            if ap and n >= 4: co = mix(P["fondo"], P["m"][n], .8)
            d.r(x_, y_, w_, h_, co, 12, P["tinta"] if on else mix(P["fondo"], P["borde"], a), 7 if on else 2)
            zoom = nc < 5.2
            if zoom:
                nm = parte(corto(k), 40, cw-16, "d", True); yy = y+chh/2-(len(nm)*42+46)/2+36
                for l in nm: d.t(x+cw/2, yy, l, 40, tx, "d", "ms", True); yy += 42
                d.t(x+cw/2, yy+8, f(int(v+.5)), 48, tx, "h", "ms")
            else: d.t(x+cw/2, y+chh/2+15, f(int(v+.5)), 42, tx, "b", "ms", True)
        z.im.paste(zz, (X0*S, PIE*S))
        marco(z, t, T, ["Lima, distrito por distrito"], "Casos de 2026 por cada 100 mil hab.")
        if act:
            t0, k, var, et = act; a = en(t, t0-.05, .3); e = LIMA[k]; kk = sua((t-t0)/1.1); z.r(X0, 1116, AN, 172, P["panel"], 22, P["borde"])
            z.t(X0+26, 1166, et, 42, P["acento"]); nm_ = "S. J. de Lurigancho" if k == RKC[0] else corto(k)
            z.t(X0+26, 1222 , nm_, 50 if len(nm_) < 16 else 46, P["tinta"], "h"); z.t(X0+26, 1272, f"{f(e['c'])} casos" if var == "t" else f"{f(int(e['t']+.5))} por 100 mil", 42, P["tenue"], "d")
            val = int(e[var]*kk+.5); z.t(X1-26, 1232 , f(val), 96, P["acento"], "h", "rs"); z.t(X1-26, 1276, "por 100 mil" if var == "t" else "casos", 42, P["tenue"], "d", "rs")
        else:
            z.t(X0, 1152, "Tasa por 100 mil hab., 2026:", 42, P["tenue"], "d"); bw = AN/6
            for i in range(6): z.r(X0+i*bw, 1170, bw-4, 44, P["m"][i], 6, P["borde"]); z.t(X0+i*bw+2, 1258, f(LIMT[i]) if i else "0", 42, P["tinta"], "d")
        return z
    def lista(t):
        z = Lz(CL); P = CL; marco(z, t, T, ["Lima: las tasas más altas"], "Casos de 2026 por cada 100 mil hab."); mx = LIMA[RKT[0]]["t"]
        for i, k in enumerate(RKT[:6]):
            a = en(t, tr-.2+i*.1); y = 400+i*104; e = LIMA[k]; z.t(X0, y+40, f"{i+1}. {'San Juan de Miraflores' if corto(k) == 'SJM' else corto(k)}", 46, mix(P["fondo"], P["tinta"], a), "d"); wv = max(8, (AN-160)*e["t"]/mx*a)
            z.r(X0, y+52, wv, 34, P["acento"], 6); z.t(X0+wv+12, y+86, f(int(e["t"]*a+.5)), 46, P["tinta"])
        a = en(t, ini(ws, g, "limpia")-.2); z.r(X0, 1050, AN, 224, mix(P["fondo"], P["panel"], a), 22, mix(P["fondo"], P["acento"], a), 4)
        z.t(X0+30, 1120, "Cada semana", 50, mix(P["fondo"], P["acento"], a)); z.t(X0+30, 1184, "Limpia y tapa los", 52, mix(P["fondo"], P["tinta"], a)); z.t(X0+30, 1246, "recipientes de agua", 52, mix(P["fondo"], P["tinta"], a))
        return z
    def gancho(t):
        z = mapa(t); P = CL; z.r(0, 190, W, 178, P["fondo"]); z.t(X0, 258, "¿Cómo va el dengue", 80, P["tinta"], "h"); z.t(X0, 344, "en tu distrito?", 80, P["acento"], "h"); return z
    def fin(t): z = Lz(CL); marco(z, t, T, []); cierre(z, t, tc, ["Mira la tasa", "de tu distrito"]); return z
    return CL, [(0, gancho), (tm-.1, mapa), (tr-.2, lista), (tc-.2, fin)]
def arma3(ws, T):
    g = G[3]; q = lambda s: ini(ws, g, s); tcon = q("Con un"); ts = [q(s) for s in ("dolor de", "vómitos", "sangrado", "mucho can", "somnolencia", "respiración")]; tve, tno, tem, tor, tc = q("Ve aunque"), q("No te"), q("Emergencias"), q("Orientación"), q("Porque")
    n = math.ceil(PCT); P = OS
    def gancho(t):
        z = Lz(OS); marco(z, t, T, []); z.t(X0, 300, f"Casi {n} de cada 100", 82, P["acento"], "h"); z.t(X0, 378, "casos de dengue son", 62, P["tinta"]); z.t(X0, 448, "menores de 18 años", 62, P["tinta"])
        px = 84; x0 = X0+25
        for i in range(100):
            c, r_ = i % 10, i//10; a = en(t, .15+i*.012, .3) if i < n else 1
            co = mix("#46324f", P["acento"], a) if i < n else "#46324f"; cx, cy = x0+c*px+px/2, 500+r_*54+26; rr = 22*(.85+.15*(a if i < n else 1)) if i < n else 19
            z.d.ellipse([(cx-rr)*S, (cy-rr)*S, (cx+rr)*S, (cy+rr)*S], fill=rgb(co))
        z.t(X0, 1116, f(round(NI*sua((t-.6)/1.4))), 74, P["tinta"], "h"); z.t(X0+300, 1112, "niños (0 a 11 años)", 48, P["tenue"], "d")
        z.t(X0, 1200, f(round(AD*sua((t-.6)/1.4))), 74, P["tinta"], "h"); z.t(X0+300, 1196, "adolescentes (12 a 17)", 48, P["tenue"], "d"); z.t(X0, 1268, "Confirmados y probables, 2026", 42, P["tenue"], "d"); return z
    cor = ["Dolor de barriga intenso y continuo", "Vómitos que no paran", "Sangrado de nariz o encías, o sangre en vómito o heces", "Mucho cansancio, inquietud o irritabilidad", "Somnolencia", "Respiración rápida, mucha sed o piel pálida y fría"]
    def signos(t):
        z = Lz(OS); marco(z, t, T, ["Con UNO solo: de inmediato", "a emergencia"]); y = 376; act = max((i for i in range(6) if t >= ts[i]-.1), default=-1)
        for i, s in enumerate(cor):
            li = parte(s, 46, AN-120, "d"); h = 56*len(li)+34+(24 if len(li) == 1 else 0); a = max(.5*en(t, tcon+i*.12), en(t, ts[i]-.25, .35)); on = i == act and t < tve-.2
            bg = mix(P["fondo"], "#b3300f" if on else P["panel"], a); z.r(X0, y, AN, h, bg, 20)
            z.t(X0+38, y+h/2+18, str(i+1), 52, mix(P["fondo"], "#ffffff" if on else P["acento"], a), "h", "ms") if a > 0 else 0
            yy = y+h/2-(len(li)-1)*29+16
            for l in li: z.t(X0+84, yy, l, 46, mix(P["fondo"], "#ffffff" if on else P["tinta"], a), "d"); yy += 58
            y += h+12
        z.t(X0, 1286, FSIG, 40, P["tenue"], "d"); return z
    def accion(t):
        z = Lz(OS); marco(z, t, T, ["Qué hacer"]); a, b = en(t, tve-.2), en(t, tno-.2); c, d = en(t, tem-.2), en(t, tor-.2)
        y = titulo(z, 400, ["Ve aunque la fiebre", "ya haya bajado"], 70, mix(P["fondo"], P["tinta"], a)); titulo(z, 610, ["No te automediques"], 76, mix(P["fondo"], P["acento"], b))
        for (x, num, l1, l2, k) in ((X0, SAMU, "SAMU", "Emergencias", c), (X0+AN/2+10, L113, "Línea 113", "Orientación", d)):
            z.r(x, 760, AN/2-10, 420, mix(P["fondo"], P["panel"], k), 30); m = x+(AN/2-10)/2; z.t(m, 860, l1, 60, mix(P["fondo"], P["tinta"], k), "b", "ms"); z.t(m, 1030, num, 170, mix(P["fondo"], P["acento"], k), "h", "ms"); z.t(m, 1120, l2, 52, mix(P["fondo"], P["tenue"], k), "d", "ms")
        z.t(X0, 1276, FSIG, 40, P["tenue"], "d")
        return z
    def fin(t): z = Lz(OS); marco(z, t, T, []); cierre(z, t, tc, ["Guarda este", "video y", "compártelo"]); return z
    return OS, [(0, gancho), (tcon-.2, signos), (tve-.3, accion), (tc-.2, fin)]
ARMA = {1: arma1, 2: arma2, 3: arma3}

def prepara(k):
    ws = palabras(k); T = round((dur(CR/f"voz-{k}.mp3")+RET+COLA)*30)/30; P, esc = ARMA[k](ws, T); gr = subs(ws)
    def cuadro(t):
        i = max(j for j, e in enumerate(esc) if t >= e[0]); z = esc[i][1](t)
        if i and t-esc[i][0] < .4: z.im = mezcla(esc[i-1][1](t).im, z.im, sua((t-esc[i][0])/.4)); z.d = ImageDraw.Draw(z.im)
        subtit(z, t, gr); return z.im.reduce(S)
    return T, cuadro, esc
def render(k):
    revisar(); OUT.mkdir(parents=True, exist_ok=True); T, cuadro, esc = prepara(k); m = CR/f"voz-{k}.mp3"; out = OUT/f"{k}-{TIT[k]}.mp4"
    base = f"adelay={int(RET*1000)}:all=1,apad=whole_dur={T}"; tgt = "loudnorm=I=-14:TP=-1.5:LRA=11"
    r = subprocess.run([FF, "-hide_banner", "-i", m, "-af", f"{base},acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120,{tgt}:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex("{"):r.rindex("}")+1])
    af = f"{base},acompressor=threshold=-18dB:ratio=2.5:attack=8:release=120,{tgt}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=48000"
    p = subprocess.Popen([FF, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-", "-i", m, "-af", af, "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-ac", "2", "-t", f"{T:.4f}", "-movflags", "+faststart", "-metadata", "artist=Unimauro", out], stdin=subprocess.PIPE)
    for n in range(round(T*30)): p.stdin.write(cuadro(n/30).tobytes())
    p.stdin.close(); assert p.wait() == 0
    tp = {1: 1.9, 2: 2.6, 3: 2.8}[k]; T2, c2, e2 = T, cuadro, esc; im = e2[0][1](min(tp, e2[1][0]-.1)).im; d = Lz.__new__(Lz); d.P = OS if k == 3 else CL; d.im = im; d.d = ImageDraw.Draw(im)
    d.r(X0, 172, AN, 12, d.P["fondo"]); im.reduce(S).save(OUT/f"{k}-{TIT[k]}-portada.png"); print(out, T)
if __name__ == "__main__":
    c = sys.argv[1]
    if c == "revisar": revisar()
    elif c == "voz": voz(int(sys.argv[2]))
    elif c == "render": render(int(sys.argv[2]))
    elif c == "hoja":
        k = int(sys.argv[2]); T, cuadro, esc = prepara(k); ts = [float(x) for x in sys.argv[4:]] or [1, T*.25, T*.5, T*.75, T-.1]
        im = Image.new("RGB", (len(ts)*440, 776), "#888")
        for i, t in enumerate(ts): im.paste(cuadro(min(t, T-.05)).resize((432, 768), Image.LANCZOS), (i*440+4, 4))
        im.save(sys.argv[3]); print(T, [round(e[0], 2) for e in esc])
