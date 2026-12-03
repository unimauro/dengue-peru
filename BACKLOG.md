# BACKLOG · dengue-peru
## Hecho (3-dic-2026)
- [x] ETL de la sala CDC, historia 2000-2025, mapa por distrito, cuadrícula de Lima, alertas, asistente, recomendaciones, audio, Yape, Atom
## Pendiente
- [ ] Activar la revisión periódica (etl/actualizar.sh) en Mac o VPS
- [ ] Token `dengue-peru` en ai.tunky.net para respuestas con LLM (hoy responde con datos locales)
- [ ] Curvas semanales por región de 2026 (la sala corta la sesión al minuto; se acumulan con bitacora.json)
- [ ] REUNIS: devuelve 403 a lectura automática; revisar a mano
- [ ] Alertas push/WhatsApp/correo (requieren servidor y consentimiento)
- [ ] Guion de audio por corte
## Decisiones
- Una sola carga de la sala por corrida; nada en GitHub Actions contra servidores del Estado
