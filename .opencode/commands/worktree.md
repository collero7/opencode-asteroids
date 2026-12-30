---
description: Crea un worktree de Git en .worktrees con un nombre breve derivado del argumento
---

Usa todo el argumento `$ARGUMENTS` como contexto para sacar un nombre breve para el worktree: ponlo en minúsculas, sustituye los espacios y signos de puntuación por guiones y quita los guiones del principio y del final. Conserva las palabras relevantes y no añadas prefijos. Si el argumento está vacío, pide un nombre y no ejecutes nada.

Después, ejecuta únicamente este comando desde el directorio actual, sustituyendo el nombre derivado:

`git worktree add .worktrees/<derived-name>`

No cambies de directorio, no crees la carpeta contenedora por separado ni ejecutes ningún otro comando. Informa brevemente del resultado.
