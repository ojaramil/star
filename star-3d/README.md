# STAR 3D y 2D

Práctica de las situaciones de STAR en dos versiones con el mismo contenido y avance. En 3D, un archipiélago con ocho islas (una por dominio), un farol por módulo y un faro central; en 2D, imágenes fijas y texto. Se elige en `../app-star.html`, que también lleva al clásico (`../clasico.html`), y se cambia con el botón 3D/2D. Se abre `index.html` en el navegador; no necesita servidor ni conexión.

## Archivos

- `datos.js`: dominios, módulos y situaciones. **Lo genera `importar.js`; no editar a mano.**
- `importar.js`: lee `clasico.html` y `STAR-*.html`, cambia anglicismos y regionalismos y revisa que no falte nada. `node importar.js --cambios` muestra los textos adaptados.
- `app.js`: rondas, respuestas y avance. `mundo.js`: escena 3D. `estilo.css`: aspecto.
- `three.min.js`: Three.js r160 (MIT). Solo se descarga al elegir 3D.
- `islas/`: imágenes de la versión 2D, capturadas del 3D. Rehacerlas si cambian los decorados de `mundo.js`.

Para corregir una situación: editarla en `STAR-*.html` y ejecutar `node importar.js`. Las dos respuestas deben medir parecido: si la buena es siempre la más larga, se acierta sin pensar.

## Cómo funciona

- Cada ronda tiene 10 situaciones, primero las no resueltas. Las falladas vuelven al final de la ronda.
- El avance se guarda en el navegador (`star-3d`), por posición en la lista: no reordenar las situaciones. Es independiente del progreso y del STARID de los módulos clásicos.
- Modo tranquilo: sin viajes de cámara ni movimiento. Se activa solo si el sistema pide reducir el movimiento. No hay sonido.
- Si el dispositivo no puede mostrar 3D, pasa solo a la 2D.
- Abierta en star.aspergerparaasperger.org/star-3d/, sin aparecer en buscadores: etiqueta y cabecera `noindex`, y `robots.txt` deja que Google y Bing la lean para que vean el aviso.

## Pendiente

- Solo 100 situaciones (Análisis de Situaciones Sociales) explican por qué una opción ayuda más.
- Revisión profesional de las respuestas reescritas el 2026-12-26.
- Sin versión en inglés.
