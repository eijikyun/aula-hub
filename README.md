<p align="center">
  <img src="assets/banner-readme.png" alt="AulaHub by Eijikyun" width="100%" />
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/Licencia-MIT-5cb85c?style=for-the-badge" alt="Licencia MIT" /></a>
  <a href="https://github.com/eijikyun/aula-hub/releases"><img src="https://img.shields.io/badge/Windows-.exe%20%2B%20Web-3584e4?style=for-the-badge" alt="Windows exe y Web" /></a>
  <a href="https://eijikyun.github.io/aula-hub/"><img src="https://img.shields.io/badge/Demo%20Web-GitHub%20Pages-39a900?style=for-the-badge" alt="Demo Web en GitHub Pages" /></a>
  <a href="https://github.com/eijikyun"><img src="https://img.shields.io/badge/by-Eijikyun-242424?style=for-the-badge&labelColor=1a1516" alt="by Eijikyun" /></a>
</p>

<p align="center">
  <strong>Tu plataforma estudiantil organizada en tarjetas limpias y editables, con recorrido para que tu agente IA extraiga lo importante.</strong><br />
  Funciona en navegador web y como aplicacion instalable <code>.exe</code> para Windows.
</p>

<p align="center">
  <a href="https://eijikyun.github.io/aula-hub/">Probar version web</a> ·
  <a href="#instalar-en-windows-exe">Instalar .exe</a> ·
  <a href="#como-funciona-en-3-pasos">Como funciona</a> ·
  <a href="#que-incluye">Que incluye</a> ·
  <a href="#ejecutar-en-modo-web-o-compilar">Ejecutar en web</a> ·
  <a href="#seguridad-y-verificacion">Seguridad y SHA-256</a>
</p>

---

**AulaHub** convierte la vista pesada de cualquier campus virtual (Moodle, Zajuna, Canvas, Blackboard, Q10 o Classroom) en un tablero oscuro tipo Moodle rapido, visual y personalizable. En vez de navegar menu por menu buscando fechas de cierre, notas o entregas pendientes, abres tu plataforma con tu usuario y contrasena directamente alli, le entregas el prompt incluido a tu agente de IA y ves todo ordenado por materias, modulos y tarjetas.

## Que incluye

- **Vista tipo Moodle en tema oscuro**: barra lateral colapsable de materias (`Ctrl+B`), modulos plegables con tarjetas de materias y anillo de progreso, columna de resumen por estados y lista de lo proximo por hacer.
- **Todas las tarjetas son 100% editables**: edita el encabezado del curso, crea o modifica materias (nombre, codigo, color, icono o imagen), ajusta modulos y edita cada tarjeta de tarea (estado, nota, fechas, docente, nota personal, retroalimentacion y enlace directo).
- **Recorrido de introduccion con agente IA**:
  1. Indica la URL de tu plataforma y elige tus opciones: navegador del agente, skills opcionales y descarga local de guias y material de estudio.
  2. Copia el prompt generado para tu agente IA (Antigravity, Claude Code, Cursor, Codex o Gemini).
  3. El agente abre tu plataforma en su navegador, te pide iniciar sesion ahi con tu usuario y contrasena y te pregunta si deseas guardar skills utiles (`aulahub-sync` y `contexto-academico`).
  4. Al terminar, actualiza `%APPDATA%\aulahub\datos.json` al instante (en `.exe`) o te entrega el JSON para pegarlo en AulaHub.
- **Guias y material opcionales por modulo**: si activas la casilla en el asistente (o los agregas al editar un modulo), AulaHub muestra accesos rapidos a la carpeta del modulo, sus guias y su material de estudio para abrirlos localmente cuando los necesites, sin cargar archivos pesados en el contexto del chat.
- **Privacidad total**: tu usuario y contrasena se ingresan solo en la ventana del navegador al momento de iniciar sesion y nunca se guardan en archivos ni en skills.

## Capturas de pantalla

<p align="center">
  <img src="assets/screenshot-hub.png" alt="Vista principal de AulaHub con modulos, tarjetas de materias y resumen" width="100%" />
</p>

<details>
<summary><strong>Ver mas capturas (vista de materia y asistente IA)</strong></summary>
<br />
<p align="center">
  <img src="assets/screenshot-materia.png" alt="Detalle de materia con recursos del modulo y tarjeta de tarea editable" width="100%" />
</p>
<p align="center">
  <img src="assets/screenshot-asistente.png" alt="Recorrido inicial del asistente IA con opciones configurables" width="100%" />
</p>
</details>

## Como funciona en 3 pasos

1. **Configura y copia el prompt**: pulsa **Asistente IA**, escribe la URL de tu campus y copia el prompt listo para tu agente.
2. **Inicia sesion con el agente**: el agente abre la plataforma en su navegador, te pide iniciar sesion alli para mantener la sesion activa y te pregunta si deseas crear skills para futuras conversaciones.
3. **Recibe y edita tus tarjetas**: AulaHub carga tus materias, modulos y tareas en vivo desde `datos.json` o mediante importacion JSON.

## Instalar en Windows (.exe)

1. Descarga `AulaHub-Setup-1.0.0.exe` y `SHA256SUMS.txt` desde la seccion [Releases](https://github.com/eijikyun/aula-hub/releases).
2. Ejecuta el instalador y sigue el asistente (crea acceso directo en el Escritorio y en el Menu Inicio).
3. En la aplicacion de escritorio, tus datos viven en `%APPDATA%\aulahub\datos.json`. Si un agente local modifica ese archivo, AulaHub actualiza el tablero en vivo.

Si prefieres probar la interfaz sin instalar nada en Windows, puedes abrir directamente la version web en [eijikyun.github.io/aula-hub](https://eijikyun.github.io/aula-hub/) (con importacion y exportacion de JSON en tu navegador).

## Ejecutar en modo web o compilar

Requisitos: Node.js 20 o superior.

```bash
npm install
```

- **Servidor web de desarrollo:** `npm run dev`
- **Compilar version web estatica (carpeta `dist/`):** `npm run build`
- **Abrir la app Electron en desarrollo:** `npm run build && npm run electron:dev`
- **Generar instalador `.exe` para Windows:** `npm run build:exe` (genera `release/AulaHub-Setup-1.0.0.exe`)

<details>
<summary><strong>Estructura del proyecto y formato de <code>datos.json</code></strong></summary>

### Archivos principales

- `src/main.js`, `src/style.css`: shell principal, atajos (`F5`, `Ctrl+B`, `Esc`) y persistencia dual (`localStorage` y archivo local en Electron).
- `src/ui/sidebar.js`, `src/ui/board.js`, `src/ui/summary.js`: barra de materias, rejilla de tarjetas por modulo y panel de resumen.
- `src/ui/modals.js`, `src/ui/onboarding.js`: edicion completa de tarjetas y recorrido de 4 pasos para conectar plataforma y agente IA.
- `src/data/schema.js`, `src/utils/prompt.js`, `src/utils/banner.js`: normalizacion del JSON, generador del prompt y cabeceras SVG.
- `electron/main.cjs`, `electron/preload.cjs`: ventana principal, observador en vivo de `datos.json` y ventana aislada para abrir la plataforma estudiantil.

### Esquema de `datos.json`

```json
{
  "version": 1,
  "titulo": "Nombre del programa",
  "subtitulo": "Institucion · Semestre",
  "plataformaUrl": "https://tu-plataforma.edu",
  "plataformaNombre": "Moodle Campus",
  "carpetaRaiz": "",
  "colorAcento": "#39a900",
  "guias": [
    {
      "id": "MOD1",
      "nombre": "Modulo 1 · Fundamentos",
      "orden": 0,
      "cierre": "2026-12-18",
      "carpeta": "",
      "recursos": []
    }
  ],
  "materias": [
    { "id": "mat-1", "nombre": "Desarrollo Web", "codigo": "COD-101", "color": "#2f7de1", "icono": "code", "imagen": "" }
  ],
  "evidencias": [
    {
      "id": "ev-1",
      "materiaId": "mat-1",
      "guiaId": "MOD1",
      "actividad": "Actividad 1",
      "codigo": "MOD1-AA1-EV01",
      "nombre": "Nombre de la tarea",
      "estado": 0,
      "nota": "",
      "instructor": "Nombre del docente",
      "vence": "2026-12-18",
      "fechaEnvio": "",
      "fechaLocal": "",
      "comentario": "",
      "notaLocal": "",
      "url": ""
    }
  ]
}
```

Estados de cada tarjeta (`estado`):
- `0`: Pendiente
- `1`: Reabierta
- `2`: Hecha sin subir
- `3`: Enviada, sin nota
- `4`: Aprobada

</details>

## Seguridad y verificacion

- **Aviso de Windows SmartScreen:** El instalador `.exe` todavia no cuenta con firma digital comercial (algo habitual en proyectos open source independientes recientes). Si Windows muestra *Windows protegio su PC*, abre **Mas informacion** y pulsa **Ejecutar de todas formas**.
- **Verificacion SHA-256:** Cada version en [Releases](https://github.com/eijikyun/aula-hub/releases) incluye `SHA256SUMS.txt` para confirmar que el `.exe` coincide con la compilacion oficial. En PowerShell puedes comprobarlo asi:

```powershell
Get-FileHash .\AulaHub-Setup-1.0.0.exe -Algorithm SHA256
```

- **Alternativas sin SmartScreen:** Puedes usar la [version web en GitHub Pages](https://eijikyun.github.io/aula-hub/) directamente en tu navegador o compilar el instalador desde el codigo fuente con `npm install && npm run build:exe`.
- **Privacidad local:** AulaHub no recopila telemetria ni guarda credenciales; el inicio de sesion ocurre directamente en el portal de tu institucion y los datos de tu tablero permanecen en tu equipo.

## Autor y licencia

Creado por **Eijikyun** ([github.com/eijikyun](https://github.com/eijikyun)). Distribuido bajo licencia **MIT** en [LICENSE](LICENSE).
