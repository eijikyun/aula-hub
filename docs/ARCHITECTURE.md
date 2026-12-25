# Arquitectura de AulaHub

## Qué hace

AulaHub es un tablero de estudio: muestra materias, módulos y tareas en tarjetas editables. Se usa como **página web** o como **programa de Windows** (`.exe`, hecho con Electron).

La app no lee el campus virtual por sí sola: genera un texto (prompt) que la persona le da a un agente de IA. El agente entra al campus y devuelve los datos en formato JSON.

No tiene servidor propio ni base de datos. Los datos se guardan en el equipo.

## Diagrama

```mermaid
flowchart LR
    U["Persona"]
    A["Agente de IA (externo)"]
    C["Campus virtual (externo)"]
    D[("datos.json en el equipo")]

    subgraph APP["AulaHub"]
        UI["Interfaz: src/main.js y src/ui"]
        P["Generador de prompt: src/utils/prompt.js"]
        N["Revisión del JSON: src/data/schema.js"]
        L[("localStorage")]
        PR["Puente: electron/preload.cjs"]
        M["Proceso de escritorio: electron/main.cjs"]
    end

    U -->|usa| UI
    UI --> P
    P -->|la persona copia el prompt| A
    A -->|consulta| C
    A -->|"escribe el archivo (.exe)"| D
    A -->|"entrega el JSON (web)"| U
    UI --> N
    UI <--> L
    UI <-->|solo en .exe| PR
    PR <--> M
    M <-->|lee, guarda y vigila| D
    UI -->|abre enlaces en el navegador| C
```

## Carpetas y archivos importantes

| Ruta | Para qué sirve |
|---|---|
| `src/` | Código de la interfaz (JavaScript sin framework). `src/main.js` une todo: estado, guardado, botones y atajos. |
| `src/ui/` | Partes de la pantalla: barra lateral (`sidebar.js`), tarjetas (`board.js`), resumen (`summary.js`), ventanas de edición e importar/exportar (`modals.js`) y asistente inicial (`onboarding.js`). |
| `src/data/` | Formato y limpieza de los datos (`schema.js`) y datos de ejemplo (`demo.js`). |
| `src/utils/` | Prompt para el agente (`prompt.js`), cabeceras de las tarjetas (`banner.js`) e iconos (`icons.js`). |
| `electron/` | Versión de escritorio: ventana, lectura y escritura de `datos.json` (`main.cjs`) y puente seguro con la interfaz (`preload.cjs`). |
| `public/` | Iconos que usa la web. |
| `build/` | Iconos del instalador. |
| `scripts/` | `afterPack.cjs` pone icono y nombre al `.exe`; `generar-icono.ps1` crea los iconos. |
| `.github/workflows/` | Publicación automática de la web y del instalador. |
| `assets/` | Imágenes del `README.md`. |

`dist/`, `release/` y `node_modules/` se generan solos y no se suben al repositorio.

## Recorrido de los datos (función principal)

1. En **Asistente IA** la persona escribe la dirección de su campus y elige opciones.
2. `src/utils/prompt.js` arma el prompt con el formato JSON esperado. En el `.exe` incluye la ruta de `datos.json`.
3. La persona copia el prompt en su agente de IA y el agente recoge la información del campus.
4. Los datos vuelven de una de dos formas:
   - **`.exe`:** el agente escribe `%APPDATA%\aulahub\datos.json`. `electron/main.cjs` detecta el cambio y lo envía a la interfaz.
   - **Web o carga manual:** la persona pega el JSON o sube el archivo.
5. `normalizeData` (`src/data/schema.js`) revisa los datos, completa lo que falta y crea las materias o módulos que no estén declarados.
6. La pantalla se vuelve a dibujar con las tarjetas.
7. Cuando se edita algo o se importa a mano, se guarda en `localStorage` y, en el `.exe`, también en `datos.json`.

Al abrir, la app busca los datos en este orden: `datos.json` (solo `.exe`), `localStorage` y, si no hay nada, los datos de ejemplo.

## Servicios externos

- **Agente de IA** (el que elija la persona): está fuera de la app; no hay ninguna API de IA dentro del código.
- **Campus virtual**: la app solo abre su dirección en el navegador.
- **GitHub**: guarda el código, ejecuta las publicaciones y aloja la web (GitHub Pages) y las descargas (Releases).

No se encontraron llamadas de red (`fetch`) en `src/`.

## Ejecutar, probar y publicar

Requisito según el `README.md`: Node.js 20 o superior.

| Acción | Comando |
|---|---|
| Instalar dependencias | `npm install` |
| Web en modo desarrollo | `npm run dev` |
| Compilar la web (`dist/`) | `npm run build` |
| Ver la web compilada | `npm run preview` |
| Abrir la app de escritorio | `npm run build` y luego `npm run electron:dev` |
| Crear el instalador (`release/`) | `npm run build:exe` |

**Pruebas:** no hay pruebas automáticas ni un comando `test`. Solo se puede probar a mano.

**Publicación:**

- **Web:** cada subida a la rama `main` ejecuta `.github/workflows/pages.yml`, que compila y publica en GitHub Pages.
- **Instalador:** al subir una etiqueta `v*`, `.github/workflows/release.yml` crea el `.exe` y `SHA256SUMS.txt` y los publica en Releases. Si se lanza a mano sobre una rama, solo deja los archivos como resultado temporal (14 días).

## Sin confirmar

Este documento se escribió leyendo los archivos. No se ejecutó ni compiló la app, y no se comprobó en internet que la web o las descargas estén publicadas.
