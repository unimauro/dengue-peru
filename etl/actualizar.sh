#!/bin/bash
# Revisa si el CDC publicó un corte nuevo; valida y publica. Si algo falla, sale con error y el sitio conserva los datos anteriores.
set -euo pipefail
trap 'echo "ERROR en la línea $LINENO (código $?)" >&2' ERR
reintenta() { local i; for i in 1 2 3 4; do "$@" && return 0; echo "falló: $* (intento $i); espero" >&2; sleep $((i*30)); done; return 1; }
cd "$(dirname "$0")/.."; P="$HOME/.venvs/dengue-peru/bin/python"
echo "$(date -u +%FT%TZ) inicio"
if [ -n "$(git status --porcelain --untracked-files=no)" ] && [ "${LIMPIAR:-}" != 1 ]; then echo "hay cambios sin guardar; LIMPIAR=1 solo en el clon -auto" >&2; exit 2; fi
git checkout -q -- site
git clean -fdq site/descargas
reintenta git pull -q --ff-only
reintenta git push -q                        # reintenta un commit que quedó sin subir
mkdir -p data/crudo
cp site/data/bitacora.json data/crudo/bitacora_previa.json
antes=$(shasum site/data/distritos.json site/data/bitacora.json)
"$P" -I etl/sala_shiny.py
"$P" etl/construir.py
"$P" -I etl/validar.py data/crudo/bitacora_previa.json
"$P" etl/feed.py
"$P" -I etl/exportar.py
if [ "$antes" = "$(shasum site/data/distritos.json site/data/bitacora.json)" ]; then git checkout -q -- site; echo "sin cambios"; exit 0; fi
node tests/adversarial.mjs >/dev/null
node tests/seguridad.mjs >/dev/null
git add site/descargas site/data site/alertas.xml site/img/og.png
git commit -qm "Corte $(date +%F)"
reintenta git push -q
# GitHub Pages a veces falla con «No artifacts named github-pages»: verificar y reintentar hasta 2 veces
git remote get-url origin | grep -q "github.com" || { echo "publicado"; exit 0; }
H=$(git rev-parse HEAD); sleep 25
for i in 1 2 3; do
  R=$(gh run list -c "$H" -L1 --json databaseId -q '.[0].databaseId'); [ -n "$R" ] || { sleep 20; continue; }
  if gh run watch "$R" --exit-status >/dev/null 2>&1; then echo "publicado y desplegado"; exit 0; fi
  [ $i -lt 3 ] && { echo "despliegue falló; reintento $i"; gh run rerun "$R"; sleep 15; }
done
echo "ERROR: commit subido pero el despliegue falló 3 veces" >&2; exit 3
