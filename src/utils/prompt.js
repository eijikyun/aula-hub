export function buildAgentPrompt({
  plataformaUrl = '',
  plataformaNombre = '',
  programa = '',
  dataPath = '',
  snapshot = null,
  includeSnapshot = false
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

  const deliveryInstruction = dataPath
    ? `Cuando termines, guarda el JSON resultante directamente en este archivo local de mi equipo (o entregamelo en un bloque JSON para importarlo en AulaHub):\n  ${dataPath}`
    : 'Cuando termines, entregame el JSON completo en un solo bloque de codigo para copiarlo y pegarlo en AulaHub (o descargarlo como datos.json).';

  let prompt = `Actua como mi asistente academico y organiza toda mi informacion de la plataforma estudiantil en el formato JSON exacto de AulaHub.

Contexto:
${urlLine}
${nameLine}
${progLine}

Instrucciones de acceso y privacidad:
1. Si necesitas que inicie sesion en la plataforma, abre la pagina y avisame para que yo ingrese mi usuario y contrasena directamente en la ventana del navegador.
2. Nunca pidas, guardes ni incluyas mi contrasena en archivos o respuestas.
3. Extrae unicamente la estructura academica: materias o cursos, modulos, guias o cortes, tareas o evidencias, estados, calificaciones, fechas de cierre, fechas de envio, nombres de docentes, retroalimentacion y enlaces directos a cada tarea.
4. No descargues ni incluyas material de estudio extenso, PDFs completos ni resúmenes largos; solo las tarjetas de seguimiento.

Reglas del esquema JSON:
- Devuelve un JSON valido UTF-8 con esta estructura exacta:
{
  "version": 1,
  "titulo": "Nombre del programa o carrera",
  "subtitulo": "Institucion · Semestre o cohorte · Plataforma",
  "plataformaUrl": "${plataformaUrl || 'https://tu-plataforma.edu'}",
  "plataformaNombre": "${plataformaNombre || 'Campus Virtual'}",
  "colorAcento": "#39a900",
  "actualizado": "YYYY-MM-DD",
  "guias": [
    {
      "id": "MOD1",
      "nombre": "Modulo 1 · Nombre del modulo o guia",
      "orden": 0,
      "cierre": "YYYY-MM-DD"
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
- Para "icono", usa una de estas claves: code, database, globe, book, calculator, palette, briefcase, terminal, flask, shield, cpu, graduation, chat, chart, wrench, layers.

${deliveryInstruction}`;

  if (includeSnapshot && snapshot && snapshot.text) {
    const linksText = Array.isArray(snapshot.links) && snapshot.links.length
      ? '\n\nEnlaces visibles detectados:\n' + snapshot.links.slice(0, 60).map(l => `- ${l.text}: ${l.href}`).join('\n')
      : '';

    prompt += `

---
Contenido capturado de mi sesion abierta en la plataforma:
Titulo: ${snapshot.title || ''}
URL: ${snapshot.url || ''}

Texto visible:
${snapshot.text}${linksText}`;
  }

  return prompt;
}
