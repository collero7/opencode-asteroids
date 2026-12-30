# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Al destruir asteroides pueden aparecer power-ups (velocidad, escudo o triple disparo). De vez en cuando aparece además una estrella fugaz: un asteroide amarillo muy rápido que desaparece por sí solo al cabo de unos segundos.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar   |

## Puntuación

| Asteroide      | Puntos |
| -------------- | ------ |
| Grande         | 20     |
| Mediano        | 50     |
| Pequeño        | 100    |
| Estrella fugaz | 150 (50 base + 100 bonus, más los fragmentos) |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up «Velocidad»: al destruir un asteroide puede aparecer un cuadrado cian con un asterisco parpadeante; al recogerlo, el empuje y la velocidad de la nave se duplican durante 5 segundos (con cuenta regresiva y barra de progreso en el HUD). Se cancela al reaparecer o cambiar de nivel.
- Power-up «Escudo»: con la misma probabilidad aparece un cuadrado verde con un escudo; al recogerlo, un anillo protector envuelve la nave durante 5 segundos (con cuenta regresiva y barra en el HUD, compatible con los demás power-ups). Los asteroides y estrellas fugaces que choquen con el escudo se destruyen sin sumar puntos ni quitar vidas, con un destello del anillo. Se cancela al reaparecer o cambiar de nivel.
- Power-up «Triple shot»: con la misma probabilidad aparece un cuadrado rosa con una `T` parpadeante; al recogerlo, cada disparo lanza 3 balas en abanico (una al frente y dos desviadas ~10° a cada lado) durante 5 segundos, con cuenta regresiva y barra de progreso en el HUD. Puede combinarse con los demás power-ups y se cancela al reaparecer o cambiar de nivel.
- Estrella fugaz: cada 8–15 segundos aparece un asteroide amarillo con estela que se mueve mucho más rápido que los normales y desaparece a los 5 segundos si no se destruye (parpadea antes de irse). Al dispararle suma 150 puntos y se parte en dos asteroides pequeños normales; al chocar con la nave es letal como cualquier otro asteroide.
