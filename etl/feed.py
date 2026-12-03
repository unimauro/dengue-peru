"""site/alertas.xml (Atom) desde la bitácora y los niveles; og.png con las cifras del corte."""
import json
from pathlib import Path
from xml.sax.saxutils import escape
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parent.parent/"site"; L = lambda n: json.load(open(R/"data"/f"{n}.json"))
N, D, B = L("nacional"), L("departamentos"), L("bitacora"); c = N["corte"]; U = "https://unimauro.github.io/dengue-peru/"
alto = ", ".join(x["d"].title() for x in sorted(D, key=lambda x: -x["tasa_se"]) if x["nivel"] == 4)
ent = ""
for i, b in reversed(list(enumerate(B))):
    dif = f" ({b['total']-B[i-1]['total']:+,} desde el corte anterior)" if i and B[i-1]["anio"] == b["anio"] else ""
    txt = f"{b['total']:,} casos{dif}, {b['fall']} fallecidos confirmados y {b['inv']} en investigación." + (f" Nivel muy alto (cálculo propio): {alto}." if b is B[-1] else "")
    ent += f"<entry><title>Dengue SE {b['se']}-{b['anio']}: {b['total']:,} casos</title><id>{U}#se{b['anio']}-{b['se']}</id><link href=\"{U}\"/><updated>{c['leido'][:16]}:00Z</updated><summary>{escape(txt)}</summary></entry>"
(R/"alertas.xml").write_text(f'<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Dengue en el Perú: cortes semanales</title><id>{U}</id><link href="{U}"/><updated>{c["leido"][:16]}:00Z</updated><author><name>Unimauro</name></author>{ent}</feed>')
F = lambda s: ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", s)
im = Image.new("RGB", (1200, 630), "#f3f0e6"); d = ImageDraw.Draw(im)
d.text((70, 60), "DENGUE EN EL PERÚ", font=F(38), fill="#b5300f")
d.text((70, 120), f"{N['total']:,}".replace(",", " "), font=F(190), fill="#33173f"); d.text((70, 335), f"casos en {c['anio']} · {N['fallecidos']} fallecidos confirmados", font=F(44), fill="#33173f")
d.rounded_rectangle((70, 440, 1130, 540), 20, fill="#33173f"); d.text((105, 465), "Busca tu distrito y mira qué hacer", font=F(42), fill="#f4d9a0")
d.text((70, 565), f"CDC-MINSA, semana {c['se']} · unimauro.github.io/dengue-peru", font=F(26), fill="#6a5873"); im.save(R/"img"/"og.png")
