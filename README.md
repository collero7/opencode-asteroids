# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Al destruir asteroides pueden aparecer power-ups. De vez en cuando aparece además una estrella fugaz: un asteroide amarillo muy rápido que desaparece por sí solo al cabo de unos segundos.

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

| Tecla       | Acción                                |
| ----------- | ------------------------------------- |
| `←` `→`     | Rotar nave                            |
| `↑`         | Propulsar                             |
| `Espacio`   | Disparar / reiniciar tras `GAME OVER` |
| `1`–`4`     | Elegir skin de la nave                |
| `S`         | Cambiar a la siguiente skin           |

## Skins

Puedes cambiar la apariencia de la nave en cualquier momento con las teclas `1`–`4`, con `S` para rotar entre skins, o haciendo clic en los botones con vista previa situados bajo el canvas. Hay cuatro skins: **Clásica**, **Interceptor**, **Fénix** y **Espectro**; cada una define su silueta, colores y llama del propulsor, sin alterar la física, las colisiones ni la puntuación. Durante el power-up de velocidad el contorno sigue poniéndose cian para mantener el aviso visual.

La skin elegida se guarda en `localStorage` (`asteroids_skin`) y se restaura al recargar la página; si el almacenamiento no está disponible, se usa la skin por defecto.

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
- Estrella fugaz: cada 8–15 segundos aparece un asteroide amarillo con estela que se mueve mucho más rápido que los normales y desaparece a los 5 segundos si no se destruye (parpadea antes de irse). Al dispararle suma 150 puntos y se parte en dos asteroides pequeños normales; al chocar con la nave es letal como cualquier otro asteroide.
