# AulaHub

Tablero estudiantil en tema oscuro inspirado en Moodle, disponible como aplicacion web y como instalador `.exe` para Windows.

Organiza tus materias, modulos y tareas en tarjetas limpias y editables, sin material de estudio pesado ni configuraciones complicadas. Incluye un recorrido inicial para que abras tu plataforma estudiantil con tu usuario y contrasena y dejes que tu agente de IA acomode toda la estructura automaticamente.

## Que incluye

- **Vista tipo Moodle en tema oscuro**: barra lateral colapsable de materias, modulos plegables con tarjetas de materias y anillo de progreso, columna de resumen con contadores por estado y lista de lo proximo por hacer.
- **Todas las tarjetas son editables**: edita el curso principal, materias (nombre, codigo, color, icono o portada), modulos y cada tarea individual (estado, calificacion, fechas, docente, nota personal, retroalimentacion y enlace directo).
- **Recorrido de introduccion para conectar tu plataforma**:
  1. Abre tu campus virtual (Moodle, Zajuna, Canvas, Blackboard, Q10, Classroom o cualquier URL) e inicia sesion directamente alli.
  2. Copia el prompt listo para tu agente IA (Claude Code, Antigravity, Cursor, Codex, ChatGPT o Gemini). En la version `.exe` tambien puedes capturar el texto visible de la pagina abierta.
  3. Pega el JSON generado o deja que tu agente local lo escriba directo en `datos.json` para que el tablero se actualice al instante.
- **Sin material de estudio**: enfocado unicamente en el seguimiento visual de materias, modulos, fechas y entregas.
- **Privacidad**: tu usuario y contrasena se introducen solo en tu plataforma oficial y nunca se guardan en AulaHub.

## Instalar en Windows (.exe)

1. Descarga `AulaHub-Setup-1.0.0.exe` desde la seccion [Releases](../../releases).
2. Ejecuta el instalador y sigue el asistente (crea acceso directo en el Escritorio y en el Menu Inicio).
3. En la aplicacion de escritorio, los datos se guardan en `%APPDATA%\aulahub\datos.json`. Si un agente local modifica ese archivo, AulaHub recarga las tarjetas automaticamente.

## Ejecutar en modo web o compilar desde el codigo fuente

Requisitos: Node.js 20 o superior.

```bash
npm install
```

### Servidor web de desarrollo

```bash
npm run dev
```

### Compilar version web estatica

```bash
npm run build
```

La salida lista para desplegar en GitHub Pages o Vercel queda en `dist/`.

### Abrir la app de escritorio en desarrollo

```bash
npm run build
npm run electron:dev
```

### Generar el instalador `.exe` para Windows

```bash
npm run build:exe
```

El instalador queda generado en `release/AulaHub-Setup-1.0.0.exe`.

## Estructura del archivo `datos.json`

```json
{
  "version": 1,
  "titulo": "Nombre del programa",
  "subtitulo": "Institucion · Semestre",
  "plataformaUrl": "https://tu-plataforma.edu",
  "plataformaNombre": "Moodle Campus",
  "colorAcento": "#39a900",
  "guias": [
    { "id": "MOD1", "nombre": "Modulo 1 · Fundamentos", "orden": 0, "cierre": "2026-12-18" }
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

## Firma de codigo y seguridad

- Free code signing provided by [SignPath.io](https://signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).
- Consulta la politica completa en [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md).
- Si descargaste una compilacion previa sin firmar y Windows muestra el aviso de SmartScreen, puedes abrir **Mas informacion** y pulsar **Ejecutar de todas formas**.
- Para publicar una nueva version firmada desde GitHub Actions una vez configurados los secretos de SignPath:

```bash
git tag v1.0.1
git push origin v1.0.1
```
