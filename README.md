# Calculadora de Materiales RF - Leaky Feeder

Versión web estática de una calculadora preliminar de materiales para redes leaky feeder.

## Archivos

- `index.html`: estructura de la página.
- `styles.css`: diseño visual y adaptación a celulares.
- `script.js`: cálculos, validaciones, lista de materiales y descarga CSV.
- `.nojekyll`: indica a GitHub Pages que publique los archivos directamente.

## Cómo probarla localmente

No requiere Python ni instalación de librerías.

Puede abrir `index.html` directamente en un navegador. Para una prueba más fiel, también puede usar la extensión **Live Server** de VS Code.

## Cómo publicarla con GitHub Pages

1. Cree un repositorio público en GitHub.
2. Suba `index.html`, `styles.css`, `script.js`, `.nojekyll` y este `README.md`.
3. Abra `Settings`.
4. Entre a `Pages`.
5. En **Build and deployment**, seleccione:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/ (root)`
6. Presione `Save`.
7. Espere a que GitHub muestre la dirección publicada.

La dirección normalmente tendrá este formato:

```text
https://USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/
```

## Importante

Esta herramienta produce una estimación preliminar. El diseño final debe validarse con planos, ruta real de cable, pérdidas RF, distribución DC, documentación del fabricante y mediciones de campo.
