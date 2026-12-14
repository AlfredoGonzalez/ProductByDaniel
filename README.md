# Product by Daniel — rediseño

Sitio estático (HTML + CSS + JS, sin dependencias; solo la tipografía Inter de Google Fonts). Solo en español.
Abre `index.html` o sirve la carpeta con cualquier servidor estático.

## Interacción
- La cara sube y baja con el scroll (claves de posición en `js/app.js`, función `medir`).
- Los ojos (dibujados aparte, sobre la foto) siguen el puntero o el dedo; sin guía, miran con calma alrededor. Parpadean.
- "Mi experiencia": cada fila se abre en dos mitades que se hacen a un lado al pasar la cara.
- Halo azul que sigue al puntero (en táctil aparece al tocar/arrastrar).
- Al llegar a "Cómo trabajo", la cara viaja arriba a la izquierda y queda como logo.
- `prefers-reduced-motion`: sin rebote, sin suavizado ni apariciones; la cara pasa a logo sin animar.

## Poner la foto real (PENDIENTE)
La cara actual (`assets/cara.png`) es **provisional**. Para cambiarla:
1. `python3 herramientas/recortar_cara.py foto.webp assets/cara.png` (quita el fondo y deja transparencia; requiere Pillow y numpy).
2. Ajusta los ojos en `css/estilos.css`, clase `.cara`: `--ojo-ancho`, `--ojo-y`, `--ojo-izq-x`, `--ojo-der-x` (porcentajes del recorte) y `--piel` (color del párpado al parpadear).
3. Si la foto no es 4:5, cambia `BASE_W/BASE_H` en `js/app.js` y el `width/height` de `.cara`.

## Pendientes de contenido (marcados en la página)
Fechas y logros por puesto · detalle semana a semana del chequeo y precios · lista final de habilidades · casos y testimonios.
