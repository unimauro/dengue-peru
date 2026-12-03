"""Descarga la sala diaria del CDC (lunes a viernes) → data/crudo/diaria.html. Una sola petición."""
import urllib.request
from pathlib import Path
C = Path(__file__).resolve().parent.parent/"data"/"crudo"; C.mkdir(parents=True, exist_ok=True)
q = urllib.request.Request("https://app7.dge.gob.pe/maps2/sala_diaria_dengue.html", headers={"User-Agent": "Mozilla/5.0"})
h = urllib.request.urlopen(q, timeout=240).read(40_000_001)
assert len(h) <= 40_000_000, "respuesta demasiado grande"
assert b"SALA SITUACIONAL DIARIA" in h and len(h) > 1_000_000
(C/"diaria.html").write_bytes(h); print("diaria", len(h))
