# Mobile UX Lab — Android vs. iOS

Actividad práctica de HCI (Unidad 10). Es una aplicación web de reproducción musical: la tarea es la misma en las dos plataformas, pero la interfaz cambia entre **Material Design 3** (Android) y las **Human Interface Guidelines** (iOS).

> Idea clave: una misma aplicación puede ofrecer las mismas funcionalidades con distintos patrones de diseño, respetando las convenciones y expectativas de cada plataforma.

## Estructura

```
index.html     Estructura: panel de control, teléfono y panel de aprendizaje
styles.css     Maquetación del laboratorio y estructura común del teléfono
android.css    Tema Material Design 3 (roles de color derivados de --seed)
ios.css        Tema iOS (colores del sistema, Dynamic Island, notch, tab bar)
app.js         Reproductor, audio sintetizado, plataformas, condiciones y teclado
```

Todos los archivos están en la misma carpeta raíz. No hace falta instalar nada: es HTML5, CSS3 y JavaScript sin librerías.

## Qué incluye

- **Cambio de plataforma** (Android / iOS) sin que se corte la pista.
- **Condiciones de uso**: modo oscuro, texto ampliado (×1,3), guías de Safe Areas, movimiento reducido y notch clásico en iOS.
- **Reproductor completo**: reproducir/pausar, anterior/siguiente, barra de posición, volumen, repetir y biblioteca con 3 pistas.
- **Audio local original**: las pistas se sintetizan en el navegador con Web Audio (`OfflineAudioContext`) y se convierten a WAV. No hay archivos de audio externos ni derechos de terceros.
- **Comparativa en vivo** de tipografía, acción principal, navegación, esquinas y zonas seguras.
- **Accesibilidad**: controles con `aria-label`, interruptores `role="switch"`, anuncios `aria-live`, foco visible y atajos de teclado.

| Tecla | Acción |
|---|---|
| `Espacio` | Reproducir / pausar |
| `←` `→` | Retroceder / avanzar 5 s |
| `R` | Reiniciar pista |
| `A` / `I` | Cambiar a Android / iOS |

## Retos resueltos

**TODO 1. Colores de Material Design** (`android.css`)
Todos los roles de color (primary, primary-container, secondary-container, surface…) se calculan con `color-mix()` a partir de un único color semilla:

```css
[data-platform=android]{
  --seed:#6750a4;   /* cambia aquí el color de marca */
}
```

También se puede elegir el color desde el panel **Color · Material You**, con 6 colores predefinidos o uno personalizado. La elección se guarda en el navegador.

**TODO 2. Botón para reiniciar la pista** (`index.html` + `app.js`)
Se ha añadido el botón `#restartBtn` a la izquierda de los controles. Pone la pista a 0:00, la reproduce y lo anuncia a los lectores de pantalla. También funciona con la tecla `R`.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `MobileUXLab_HCI`).
2. Sube el contenido de esta carpeta (con `index.html` en la raíz):
   ```bash
   git init
   git add .
   git commit -m "Mobile UX Lab: Android vs iOS"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/MobileUXLab_HCI.git
   git push -u origin main
   ```
3. En el repositorio, ve a **Settings → Pages**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
4. En uno o dos minutos estará en `https://TU_USUARIO.github.io/MobileUXLab_HCI/`.

Para probarlo en local, abre `index.html` o arranca un servidor: `python3 -m http.server`.

---
Simulación web de patrones móviles. No es un emulador nativo.
