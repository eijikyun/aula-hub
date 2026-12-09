export function buildAgentPrompt({
  plataformaUrl = '',
  plataformaNombre = '',
  programa = '',
  dataPath = '',
  agentOpensBrowser = true,
  offerSkills = true,
  downloadResources = false,
  carpetaRecursos = ''
}) {
  const urlLine = plataformaUrl
    ? `- URL de mi plataforma estudiantil: ${plataformaUrl}`
    : '- URL de mi plataforma estudiantil: [pega aqui la URL de tu campus virtual o Moodle]';
  const nameLine = plataformaNombre
    ? `- Nombre de la plataforma: ${plataformaNombre}`
    : '- Nombre de la plataforma: Moodle / Campus Virtual';
  const progLine = programa
    ? `- Carrera, curso o programa: ${programa}`
    : '- Carrera, curso o programa: [detectalo de la plataforma]';

  const accessBlock = agentOpensBrowser
    ? `Flujo de acceso en tu navegador (importante):
1. Abre la URL de la plataforma usando tu propia herramienta de navegador (navegador integrado, Playwright o Chrome DevTools) para que la sesion autenticada quede abierta y accesible para ti sin expirar en otra ventana aislada.
2. Detente en la pantalla de inicio de sesion y pideme que ingrese mi usuario y contrasena directamente en esa ventana del navegador, esperando mi confirmacion antes de continuar.
3. Nunca me pidas pegar mi contrasena en el chat ni guardes credenciales en archivos o skills.
4. Una vez iniciada la sesion, recorre mis cursos, materias, modulos o guias, tareas o evidencias, estados, notas, fechas de cierre, fechas de envio, docentes, retroalimentacion y enlaces directos de cada tarea.`
    : `Instrucciones de acceso y privacidad:
1. Revisa la plataforma estudiantil usando la sesion indicada y sin pedirme ni guardar mi contrasena en archivos o respuestas.
2. Extrae unicamente la estructura academica: materias o cursos, modulos o guias, tareas o evidencias, estados, calificaciones, fechas de cierre, fechas de envio, nombres de docentes, retroalimentacion y enlaces directos a cada tarea.`;

  const targetRoot = carpetaRecursos || 'Documentos/<NombreDelPrograma>';
  const resourcesRule = downloadResources
    ? `5. Guias y material de estudio en carpetas locales (solo para consulta del usuario):
   - Crea una carpeta raiz del programa en "${targetRoot}" y organiza subcarpetas limpias por cada modulo o guia (por ejemplo "<CarpetaRaiz>/MOD1/Guias" y "<CarpetaRaiz>/MOD1/Material").
   - Descarga alli las guias oficiales y los materiales de aprendizaje de la plataforma separados por modulo.
   - Registra "carpetaRaiz" en la raiz del JSON y, dentro de cada objeto de "guias", agrega su "carpeta" y el arreglo "recursos" con cada archivo o carpeta descargada para que pueda abrirlos desde su seccion en AulaHub.
   - Importante: esos archivos descargados son exclusivamente para que yo pueda consultarlos desde AulaHub; NO cargues ni vuelques su contenido en el contexto de nuestras conversaciones salvo que yo te lo pida expresamente.`
    : '5. No descargues ni incluyas material de estudio extenso, PDFs completos ni resumenes largos; solo las tarjetas de seguimiento.';

  const skillsBlock = offerSkills
    ? `

Creacion opcional de skills para futuras conversaciones:
Antes de crear cualquier archivo de skill, preguntame explicitamente en esta conversacion si deseo crearlas o no, y crea solo las que apruebe.
Propuesta de skills utiles (en la ruta estandar de tu entorno, por ejemplo .claude/skills/, .agents/skills/ o .gemini/config/skills/):
1. "aulahub-sync": recuerda la URL de mi plataforma, la ruta de datos.json${dataPath ? ` (${dataPath})` : ''}, el esquema JSON de AulaHub y el paso a paso para volver a abrir el navegador y actualizar mis tarjetas cuando yo diga "actualiza mis tareas en AulaHub".
2. "contexto-academico": guarda un resumen limpio y sin contrasenas de mi carrera, materias activas, escala de notas y prioridades para que nuestras futuras conversaciones ya tengan contexto desde el primer mensaje.`
    : '';

  const deliveryInstruction = dataPath
    ? `Cuando termines de extraer la informacion:
- Escribe el JSON resultante directamente en este archivo local de mi equipo (AulaHub lo detecta y recarga solo al instante):
  ${dataPath}
- Muestra ademas un breve resumen de cuantas materias, modulos y tarjetas cargaste.`
    : 'Cuando termines, entregame el JSON completo en un solo bloque de codigo para pegarlo o importarlo en AulaHub, junto con un breve resumen de materias y tareas detectadas.';

  const rootFolderField = downloadResources
    ? `\n  "carpetaRaiz": "${carpetaRecursos || 'C:\\\\Users\\\\TuUsuario\\\\Documents\\\\MiPrograma'}",`
    : '';
  const guideResourcesFields = downloadResources
    ? `,
      "carpeta": "Ruta de la carpeta del modulo",
      "recursos": [
        {
          "id": "rec-1",
          "titulo": "Guia de aprendizaje 1 (PDF)",
          "tipo": "guia",
          "ruta": "Ruta local al archivo descargado",
          "url": ""
        },
        {
          "id": "rec-2",
          "titulo": "Material de estudio del modulo",
          "tipo": "material",
          "ruta": "Ruta local al recurso o carpeta",
          "url": ""
        }
      ]`
    : '';
  const guideTypesNote = downloadResources
    ? '\n- En "guias[].recursos", "tipo" debe ser "guia", "material" o "carpeta".'
    : '';

  return `Actua como mi asistente academico y organiza toda mi informacion de la plataforma estudiantil en el formato JSON exacto de AulaHub.

Contexto:
${urlLine}
${nameLine}
${progLine}

${accessBlock}
${resourcesRule}${skillsBlock}

Reglas del esquema JSON:
- Devuelve un JSON valido UTF-8 con esta estructura exacta:
{
  "version": 1,
  "titulo": "Nombre del programa o carrera",
  "subtitulo": "Institucion · Semestre o cohorte · Plataforma",
  "plataformaUrl": "${plataformaUrl || 'https://tu-plataforma.edu'}",
  "plataformaNombre": "${plataformaNombre || 'Campus Virtual'}",${rootFolderField}
  "colorAcento": "#39a900",
  "actualizado": "YYYY-MM-DD",
  "guias": [
    {
      "id": "MOD1",
      "nombre": "Modulo 1 · Nombre del modulo o guia",
      "orden": 0,
      "cierre": "YYYY-MM-DD"${guideResourcesFields}
    }
  ],
  "materias": [
    {
      "id": "mat-1",
      "nombre": "Nombre de la materia",
      "codigo": "COD-101",
      "color": "#2f7de1",
      "icono": "code",
      "imagen": ""
    }
  ],
  "evidencias": [
    {
      "id": "ev-1",
      "materiaId": "mat-1",
      "guiaId": "MOD1",
      "actividad": "Actividad 1 · Subtema",
      "codigo": "MOD1-AA1-EV01",
      "nombre": "Nombre claro de la tarea o evidencia",
      "estado": 0,
      "nota": "",
      "instructor": "Nombre del docente",
      "vence": "YYYY-MM-DD",
      "fechaEnvio": "",
      "fechaLocal": "",
      "comentario": "Retroalimentacion del docente si existe",
      "notaLocal": "",
      "url": "https://enlace-directo-a-la-tarea"
    }
  ]
}

Valores validos:
- "estado" debe ser un numero entero del 0 al 4:
  - 0 = Pendiente (no entregada y sin calificar)
  - 1 = Reabierta / No aprobada (requiere correccion o reenvio)
  - 2 = Hecha sin subir (lista en el equipo, falta subirla)
  - 3 = Enviada, sin nota (entregada, esperando calificacion)
  - 4 = Aprobada (calificada y aprobada)
- Todas las fechas en formato ISO "YYYY-MM-DD" o "" si no hay fecha.
- Asigna un color hexadecimal distinto a cada materia (ejemplos: "#2f7de1", "#39a900", "#8b5cf6", "#e06c3a", "#14b8a6", "#d9467a").
- Para "icono", usa una de estas claves: code, database, globe, book, calculator, palette, briefcase, terminal, flask, shield, cpu, graduation, chat, chart, wrench, layers.${guideTypesNote}

${deliveryInstruction}`;
}
