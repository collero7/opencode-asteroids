# AGENTS.md

- Juego estático en HTML5 Canvas sin dependencias: no hay `package.json`, bundler, compilación, linter, pruebas ni CI. La comprobación se hace manualmente en el navegador: abre `index.html` directamente o ejecuta `npx serve .` y visita `http://localhost:3000`.
- `index.html` carga `game.js` como `<script>` clásico (no como módulo): todo el estado son variables globales de nivel superior en `game.js`, sin `import`/`export`. El tamaño del canvas `800x600` está duplicado en los atributos de `index.html` y en las constantes `W`/`H` de `game.js`; mantén ambos sincronizados si lo cambias.
- `RADII`, `SPEEDS` y `POINTS` están indexados desde 1 según `size` del asteroide (1 = pequeño/100 pts, 3 = grande/20 pts; el índice 0 es un marcador de posición). `Asteroid.split()` reduce `size` en 1 y devuelve dos hijos; en `size` 1 devuelve `[]`.
- La entrada usa `KeyboardEvent.code` (`ArrowLeft`, `ArrowRight`, `ArrowUp`, `Space`), no `key`. Las acciones de pulsación única pasan por `pressed()`, que consume `justPressed` al leerlo: llámalo una sola vez por fotograma desde `update()` (disparar en `'playing'`, reiniciar en `'gameover'`).
- `README.md` documenta los potenciadores y el asteroide «estrella fugaz» (`ShootingStar`, subclase de `Asteroid` con velocidad alta y `ttl`); considera `game.js` como la fuente de verdad del comportamiento.
- Los asteroides también pueden morir por expiración de `ttl` (estrella fugaz), así que `asteroids` se filtra tras `update(dt)` además de tras las colisiones de balas; sin ese filtro `nextLevel()` nunca se dispararía.
