export const ESTADOS = {
  PENDIENTE: 0,
  REABIERTA: 1,
  POR_SUBIR: 2,
  ENVIADA: 3,
  APROBADA: 4
};

export const ORDEN_TILES = [
  ESTADOS.APROBADA,
  ESTADOS.ENVIADA,
  ESTADOS.POR_SUBIR,
  ESTADOS.REABIERTA,
  ESTADOS.PENDIENTE
];

export const ORDEN_FALTA = [
  ESTADOS.POR_SUBIR,
  ESTADOS.REABIERTA,
  ESTADOS.ENVIADA,
  ESTADOS.PENDIENTE
];

export const ORDEN_URGENCIA = [
  ESTADOS.REABIERTA,
  ESTADOS.POR_SUBIR,
  ESTADOS.PENDIENTE,
  ESTADOS.ENVIADA
];

export const ETIQUETA = [
  'Pendiente',
  'Reabierta',
  'Hecha sin subir',
  'Enviada, sin nota',
  'Aprobada'
];

export const PLURAL = [
  'Pendientes',
  'Reabiertas',
  'Por subir',
  'Esperando nota',
  'Aprobadas'
];

export const COLORES_ESTADO = [
  '#7d7d7d',
  '#e86258',
  '#e8a530',
  '#3584e4',
  '#5cb85c'
];

export const PALETA_MATERIAS = [
  '#2f7de1',
  '#39a900',
  '#8b5cf6',
  '#e06c3a',
  '#14b8a6',
  '#d9467a',
  '#eab308',
  '#5a7ce8',
  '#45a86b',
  '#c85848'
];

export function uid(prefix = 'id') {
  return prefix + '-' + Math.random().toString(36).slice(2, 8);
}

export function todayIso() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function dmy(iso) {
  if (!iso || typeof iso !== 'string') return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (m) return `${m[3]}/${m[2]}/${m[1]}`;
  return iso;
}

export function isOverdue(ev) {
  return Boolean(ev && ev.vence && ev.vence < todayIso() && ev.estado < ESTADOS.POR_SUBIR);
}

export function plural(n, uno, varios) {
  return `${n} ${n === 1 ? uno : varios}`;
}

export function countByStatus(evs, estado) {
  return evs.filter(e => e.estado === estado).length;
}

export function getUrgentStatus(evs) {
  for (const est of ORDEN_URGENCIA) {
    if (evs.some(e => e.estado === est)) return est;
  }
  return null;
}

export function getSubjectTasks(data, materiaId, guiaId = null) {
  return data.evidencias.filter(
    e => e.materiaId === materiaId && (!guiaId || e.guiaId === guiaId)
  );
}

export function getSortedGuides(data) {
  return [...data.guias].sort((a, b) => (a.orden ?? 50) - (b.orden ?? 50));
}

export function getGuidesForSubject(data, materiaId) {
  const present = new Set(getSubjectTasks(data, materiaId).map(e => e.guiaId));
  return getSortedGuides(data).filter(g => present.has(g.id));
}

export function getSubjectsForGuide(data, guiaId) {
  return data.materias.filter(m => getSubjectTasks(data, m.id, guiaId).length > 0);
}

export function nextTasks(data, limit = 7) {
  const ev = data.evidencias;
  const subir = ev.filter(e => e.estado === ESTADOS.POR_SUBIR);
  const rehacer = ev.filter(e => e.estado === ESTADOS.REABIERTA);
  const pendientes = ev
    .filter(e => e.estado === ESTADOS.PENDIENTE)
    .sort((a, b) => (a.vence || '9999-12-31').localeCompare(b.vence || '9999-12-31'));
  return [...subir, ...rehacer, ...pendientes].slice(0, limit);
}

export function nextActionLabel(ev) {
  if (ev.estado === ESTADOS.POR_SUBIR) return 'Subir a la plataforma';
  if (ev.estado === ESTADOS.REABIERTA) return 'Rehacer';
  return isOverdue(ev) ? 'Hacer (vencida)' : 'Hacer';
}

export function createEmptyData() {
  return {
    version: 1,
    titulo: 'Mi Plataforma Estudiantil',
    subtitulo: 'Organiza tus materias, modulos y entregas',
    plataformaUrl: '',
    plataformaNombre: 'Campus Virtual',
    carpetaRaiz: '',
    colorAcento: '#39a900',
    actualizado: todayIso(),
    guias: [],
    materias: [],
    evidencias: []
  };
}

function parseEstado(rawEstado) {
  if (typeof rawEstado === 'number' && rawEstado >= 0 && rawEstado <= 4) {
    return Math.floor(rawEstado);
  }
  const s = String(rawEstado ?? '').trim().toLowerCase();
  if (!s) return ESTADOS.PENDIENTE;
  if (s === '4' || s.startsWith('aprobad')) return ESTADOS.APROBADA;
  if (s === '3' || s.startsWith('enviad') || s.includes('esperando')) return ESTADOS.ENVIADA;
  if (s === '2' || s.includes('subir') || s.includes('hecha')) return ESTADOS.POR_SUBIR;
  if (s === '1' || s.startsWith('reabiert') || s.includes('rehacer')) return ESTADOS.REABIERTA;
  return ESTADOS.PENDIENTE;
}

function cleanDate(val) {
  if (!val) return '';
  const s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmY = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(s);
  if (dmY) {
    return `${dmY[3]}-${dmY[2].padStart(2, '0')}-${dmY[1].padStart(2, '0')}`;
  }
  return '';
}

export function normalizeData(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { error: 'El JSON debe ser un objeto con "guias", "materias" y "evidencias".' };
  }

  const warnings = [];
  const data = {
    version: 1,
    titulo: String(raw.titulo || 'Mi Plataforma Estudiantil').trim(),
    subtitulo: String(raw.subtitulo || '').trim(),
    plataformaUrl: String(raw.plataformaUrl || '').trim(),
    plataformaNombre: String(raw.plataformaNombre || 'Campus Virtual').trim(),
    carpetaRaiz: String(raw.carpetaRaiz || '').trim(),
    colorAcento: /^#[0-9a-fA-F]{6}$/.test(String(raw.colorAcento || '').trim())
      ? String(raw.colorAcento).trim()
      : '#39a900',
    actualizado: cleanDate(raw.actualizado) || todayIso(),
    guias: [],
    materias: [],
    evidencias: []
  };

  function normalizeResources(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .filter(r => r && typeof r === 'object')
      .map((r, rIdx) => {
        const tipoRaw = String(r.tipo || 'material').trim().toLowerCase();
        const tipo = ['guia', 'material', 'carpeta'].includes(tipoRaw) ? tipoRaw : 'material';
        return {
          id: String(r.id || `rec-${rIdx + 1}`).trim(),
          titulo: String(r.titulo || r.nombre || `Recurso ${rIdx + 1}`).trim(),
          tipo,
          ruta: String(r.ruta || '').trim(),
          url: String(r.url || '').trim()
        };
      })
      .filter(r => r.titulo && (r.ruta || r.url));
  }

  const guideMap = new Map();
  if (Array.isArray(raw.guias)) {
    raw.guias.forEach((g, idx) => {
      if (!g || typeof g !== 'object') return;
      const id = String(g.id || `MOD${idx + 1}`).trim();
      if (guideMap.has(id)) return;
      const item = {
        id,
        nombre: String(g.nombre || id).trim(),
        orden: typeof g.orden === 'number' ? g.orden : idx,
        cierre: cleanDate(g.cierre),
        carpeta: String(g.carpeta || '').trim(),
        recursos: normalizeResources(g.recursos)
      };
      guideMap.set(id, item);
      data.guias.push(item);
    });
  }

  const subjectMap = new Map();
  if (Array.isArray(raw.materias)) {
    raw.materias.forEach((m, idx) => {
      if (!m || typeof m !== 'object') return;
      const id = String(m.id || `mat-${idx + 1}`).trim();
      if (subjectMap.has(id)) return;
      const color = /^#[0-9a-fA-F]{6}$/.test(String(m.color || '').trim())
        ? String(m.color).trim()
        : PALETA_MATERIAS[idx % PALETA_MATERIAS.length];
      const item = {
        id,
        nombre: String(m.nombre || `Materia ${idx + 1}`).trim(),
        codigo: String(m.codigo || '').trim(),
        color,
        icono: String(m.icono || 'book').trim(),
        imagen: String(m.imagen || '').trim()
      };
      subjectMap.set(id, item);
      data.materias.push(item);
    });
  }

  if (Array.isArray(raw.evidencias)) {
    raw.evidencias.forEach((ev, idx) => {
      if (!ev || typeof ev !== 'object') return;
      let materiaId = String(ev.materiaId || ev.materia || '').trim();
      if (!materiaId) {
        materiaId = data.materias[0] ? data.materias[0].id : 'mat-general';
      }
      if (!subjectMap.has(materiaId)) {
        const autoSubject = {
          id: materiaId,
          nombre: String(ev.materiaNombre || materiaId).trim(),
          codigo: '',
          color: PALETA_MATERIAS[data.materias.length % PALETA_MATERIAS.length],
          icono: 'book',
          imagen: ''
        };
        subjectMap.set(materiaId, autoSubject);
        data.materias.push(autoSubject);
        warnings.push(`Se creo la materia faltante "${autoSubject.nombre}".`);
      }

      let guiaId = String(ev.guiaId || ev.guia || 'MOD1').trim();
      if (!guideMap.has(guiaId)) {
        const autoGuide = {
          id: guiaId,
          nombre: String(ev.guiaNombre || guiaId).trim(),
          orden: data.guias.length,
          cierre: '',
          carpeta: '',
          recursos: []
        };
        guideMap.set(guiaId, autoGuide);
        data.guias.push(autoGuide);
        warnings.push(`Se creo el modulo faltante "${autoGuide.nombre}".`);
      }

      data.evidencias.push({
        id: String(ev.id || `ev-${idx + 1}`).trim(),
        materiaId,
        guiaId,
        actividad: String(ev.actividad || '').trim(),
        codigo: String(ev.codigo || '').trim(),
        nombre: String(ev.nombre || `Tarea ${idx + 1}`).trim(),
        estado: parseEstado(ev.estado),
        nota: String(ev.nota || '').trim(),
        instructor: String(ev.instructor || '').trim(),
        vence: cleanDate(ev.vence),
        fechaEnvio: cleanDate(ev.fechaEnvio),
        fechaLocal: cleanDate(ev.fechaLocal),
        comentario: String(ev.comentario || '').trim(),
        notaLocal: String(ev.notaLocal || '').trim(),
        carpeta: String(ev.carpeta || '').trim(),
        url: String(ev.url || '').trim()
      });
    });
  }

  return {
    data,
    warnings,
    stats: {
      materias: data.materias.length,
      guias: data.guias.length,
      evidencias: data.evidencias.length
    }
  };
}
