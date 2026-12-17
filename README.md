# Kitty Klawzz

Perfil gamer interactivo. La página es una noche: al bajar, el reloj va de las 10:00 PM a las 3:45 AM, la ciudad apaga sus luces y un gatito camina con el scroll.

## Ver en tu computadora

```
python3 -m http.server 8000
```

Después abrí http://localhost:8000. No hace falta instalar ni compilar nada.

## Publicar con GitHub Pages

1. En el repositorio, entrá a **Settings** y después a **Pages**.
2. En **Source** elegí **Deploy from a branch**.
3. Elegí la rama **main**, la carpeta **/ (root)** y guardá.

A los pocos minutos queda en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

## Qué cambiar y dónde

| Quiero cambiar | Archivo |
|---|---|
| Personajes, servidores, alianzas, nivel | `profile.js`, lista `CHARS` |
| Player stats | `profile.js`, lista `STATS` |
| Canciones o link de Spotify | `music.js`, `TRACKS` y `SPOTIFY` |
| Presentación, frases y flags | `index.html` |
| Colores y tamaños | `style.css` |

`living.js` mueve las fotos con relieve y `night.js` dibuja el cielo, la ciudad y el gato.

## Créditos

- Las tres canciones son originales, hechas para esta página.
- Los mapas de profundidad (`*-d.webp`) se calcularon con [MiDaS](https://github.com/isl-org/MiDaS).
- Tipografías: Chakra Petch y Michroma, de Google Fonts.
- Los nombres de los juegos pertenecen a sus dueños. Esta es una página personal, sin relación oficial con ellos.
