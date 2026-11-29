# Simulador R10

Herramienta de campo para la **Canon EOS R10** con el **RF-S 18-45mm f/4.5-6.3 IS STM** y el **RF 75-300mm f/4-5.6**. No es un curso: sirve para decidir abertura, velocidad, ISO y distancia de enfoque en el momento.

**En vivo:** https://marcoalfonsodiaz.github.io/simulador-r10/

En el iPhone: Safari → Compartir → Añadir a pantalla de inicio. Ábrelo desde el icono (no desde una pestaña). La primera visita tiene que ser con red; después funciona sin cobertura.

## Qué hace

- Preajustes de un toque: Retrato, Calle, Viaje/paisaje, Motor/acción (C1), Fotogrametría (C2), Noche/estrellas e Interior. Cada uno deja el objetivo, la focal, la exposición, la distancia, la luz y un par de avisos cortos.
- Vista previa propia (dibujo vectorial): el fondo se desenfoque según la profundidad de campo y la escena se aclara, se oscurece o se quema según el fotómetro.
- Números: límite cercano, límite lejano, PDC total, hiperfocal y focal equivalente (×1,6).
- **M**: tú pones abertura, velocidad e ISO (el ISO puede ir en Auto, con tope). **Av**: eliges la abertura y la app calcula velocidad e ISO Auto. **Tv** calcula la abertura. **P** y **A+** eligen la pareja abertura/velocidad (A+ prioriza congelar el gesto). **Fv** deja cada uno en Auto o fijo. **C1** y **C2** cargan sus ajustes guardados (C1: motor, AI Servo, ráfaga H+, C-RAW+L; C2: fotogrametría, WB fijo, One-Shot, JPG L).
- Fotómetro de −3 a +3. Aviso de trepidación por debajo de 1/(focal × 1,6); el 18-45 suma hasta 4 pasos de IS y el 75-300 no tiene. Aviso si un sujeto en movimiento va a salir borroso, y la regla de 500 en estrellas.
- Botón de hiperfocal y de infinito. El objetivo limita la focal, la abertura máxima según el zoom y la mínima (f/22 en el 18-45, f/32 en el 75-300).
- Recuerda el último ajuste en el teléfono.

La luz «Noche» está calibrada para cielo estrellado (el 18-45 a 15″, f/4.5 e ISO 3200 queda cerca de cero). Una calle con farolas pide mucha menos exposición.

## Desarrollo

```bash
npm install
npm test
npm run dev
```

La base es `/simulador-r10/`, la misma que usa GitHub Pages. El build (`npm run build`) genera `dist/` con el service worker.

El despliegue es el workflow `.github/workflows/pages.yml`: en cada push a `main` prueba, compila y publica con GitHub Actions. En el repositorio, Pages tiene que estar en **GitHub Actions** (Settings → Pages → Source).
