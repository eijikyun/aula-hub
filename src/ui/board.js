import {
  ESTADOS,
  ETIQUETA,
  ORDEN_FALTA,
  ORDEN_TILES,
  PLURAL,
  countByStatus,
  dmy,
  getGuidesForSubject,
  getSortedGuides,
  getSubjectTasks,
  getSubjectsForGuide,
  isOverdue,
  plural,
  todayIso
} from '../data/schema.js';
import { buildCirclePatternSvg, lightenHex } from '../utils/banner.js';
import { statusCircleHtml, subjectIconSvg, uiIconSvg } from '../utils/icons.js';
import { esc } from './sidebar.js';

function statusPillsHtml(evs) {
  const missing = ORDEN_FALTA.filter(st => countByStatus(evs, st) > 0);
  if (!missing.length && evs.length) {
    return '<span class="pill e4">Todo aprobado</span>';
  }
  if (!evs.length) {
    return '<span class="pill e0">Sin tareas aun</span>';
  }
  return missing
    .map(st => `<span class="pill e${st}">${countByStatus(evs, st)} ${esc(PLURAL[st].toLowerCase())}</span>`)
    .join('');
}

function guideSummaryParts(evs, guide) {
  const ap = countByStatus(evs, ESTADOS.APROBADA);
  const parts = [];
  for (const st of [ESTADOS.POR_SUBIR, ESTADOS.REABIERTA, ESTADOS.ENVIADA, ESTADOS.PENDIENTE]) {
    const c = countByStatus(evs, st);
    if (c > 0) parts.push(`${c} ${PLURAL[st].toLowerCase()}`);
  }
  parts.push(evs.length > 0 && ap === evs.length ? 'todo aprobado' : `${ap}/${evs.length} aprobadas`);
  const cierre = (guide && guide.cierre) || evs.map(e => e.vence).filter(Boolean).sort().pop() || '';
  if (cierre) {
    parts.push((cierre < todayIso() ? 'cerro el ' : 'cierra el ') + dmy(cierre));
  }
  return parts;
}

function renderSubjectCard(mat, evs, guideId) {
  const ap = countByStatus(evs, ESTADOS.APROBADA);
  const pct = evs.length ? Math.floor((ap * 100) / evs.length) : 0;
  const light = lightenHex(mat.color, 55);
  const banner = mat.imagen
    ? `<img src="${esc(mat.imagen)}" alt="" onerror="this.style.display='none'">`
    : buildCirclePatternSvg(mat.id, mat.color, mat.icono, 320, 80);

  return `
    <article class="subject-card" style="--m:${esc(mat.color)};--m-light:${light}" data-open-subject="${esc(mat.id)}" data-guide="${esc(guideId || '')}">
      <div class="subject-banner">
        ${banner}
        <button class="card-edit-float" data-edit-subject="${esc(mat.id)}" title="Editar materia">
          ${uiIconSvg('edit')}
        </button>
      </div>
      <div class="subject-body">
        <div class="subject-main">
          <div class="ring sm" style="--p:${pct};--ring-color:${lightenHex(mat.color, 35)};--ring-text:${lightenHex(mat.color, 45)}">${pct}%</div>
          <div class="subject-info">
            <div class="subject-title">${esc(mat.nombre)}</div>
            <div class="subject-sub">${esc(plural(evs.length, 'evidencia', 'evidencias'))}${mat.codigo ? ' · ' + esc(mat.codigo) : ''}</div>
          </div>
        </div>
        <div class="pills-row">${statusPillsHtml(evs)}</div>
      </div>
    </article>
  `;
}

function renderTaskCard(ev, state) {
  const { expandedTasks, highlightedTaskId } = state;
  const isOpen = expandedTasks.has(ev.id);
  const isHi = highlightedTaskId === ev.id;
  const st = ev.estado;

  let fechaRight = '';
  let overdue = false;
  if (st === ESTADOS.POR_SUBIR && ev.fechaLocal) {
    fechaRight = 'Hecha el ' + dmy(ev.fechaLocal);
  } else if (st < ESTADOS.ENVIADA && ev.vence) {
    overdue = isOverdue(ev);
    fechaRight = (overdue ? 'Vencio el ' : 'Vence el ') + dmy(ev.vence);
  } else if (ev.fechaEnvio) {
    fechaRight = 'Enviada el ' + dmy(ev.fechaEnvio);
  }

  const metaParts = [ev.codigo, ev.instructor].filter(Boolean);
  const thirdLine = ev.notaLocal
    ? `<div class="task-note-line">Nota: ${esc(ev.notaLocal)}</div>`
    : ev.comentario
      ? `<div class="task-feedback-line">Retroalimentacion: ${esc(ev.comentario)}</div>`
      : '';

  const gradeHtml = ev.nota
    ? `<div class="grade-box e${ev.nota.toUpperCase() === 'A' ? ESTADOS.APROBADA : ESTADOS.REABIERTA}">${esc(ev.nota)}</div>`
    : '';

  const detailsRows = [
    ['Estado', ETIQUETA[st]],
    ['Calificacion', ev.nota || 'Sin nota'],
    ['Docente', ev.instructor],
    ['Cierre', dmy(ev.vence)],
    ['Enviada', dmy(ev.fechaEnvio)],
    ['Marcada localmente', dmy(ev.fechaLocal)],
    ['Mi nota', ev.notaLocal],
    ['Retroalimentacion', ev.comentario]
  ]
    .filter(row => row[1])
    .map(row => `<div><dt>${esc(row[0])}</dt><dd>${esc(row[1])}</dd></div>`)
    .join('');

  const quickNextBtn = st < ESTADOS.POR_SUBIR
    ? `<button class="btn sm" data-quick-status="${esc(ev.id)}" data-next="${ESTADOS.POR_SUBIR}">Marcar hecha sin subir</button>`
    : st === ESTADOS.POR_SUBIR
      ? `<button class="btn sm" data-quick-status="${esc(ev.id)}" data-next="${ESTADOS.ENVIADA}">Marcar enviada</button>`
      : st === ESTADOS.ENVIADA
        ? `<button class="btn sm" data-quick-status="${esc(ev.id)}" data-next="${ESTADOS.APROBADA}">Marcar aprobada</button>`
        : '';

  const openUrlBtn = ev.url
    ? `<button class="btn sm" data-open-url="${esc(ev.url)}">${uiIconSvg('external')} Abrir en plataforma</button>`
    : '';

  return `
    <div class="task-card e${st}${isHi ? ' highlighted' : ''}" data-task-id="${esc(ev.id)}">
      <div class="task-summary" data-toggle-task="${esc(ev.id)}">
        ${statusCircleHtml(st)}
        <div class="task-main">
          <div class="task-name">${esc(ev.nombre)}</div>
          <div class="task-meta">${esc(metaParts.join(' · ') || 'Sin codigo')}</div>
          ${thirdLine}
        </div>
        <div class="task-right">
          <div class="task-status-col">
            <span class="pill e${st}">${esc(ETIQUETA[st])}</span>
            ${fechaRight ? `<span class="task-date${overdue ? ' overdue' : ''}">${esc(fechaRight)}</span>` : ''}
          </div>
          ${gradeHtml}
          <div class="row-tools">
            ${ev.url ? `<button class="mini-btn" data-open-url="${esc(ev.url)}" title="Abrir tarea en plataforma">${uiIconSvg('external')}</button>` : ''}
            <button class="mini-btn" data-edit-task="${esc(ev.id)}" title="Editar tarjeta">${uiIconSvg('edit')}</button>
            <button class="mini-btn danger" data-delete-task="${esc(ev.id)}" title="Eliminar tarea">${uiIconSvg('trash')}</button>
          </div>
        </div>
      </div>
      ${isOpen ? `
        <div class="task-details">
          <dl class="task-dl">${detailsRows}</dl>
          <div class="task-detail-actions">
            <button class="btn sm accent" data-edit-task="${esc(ev.id)}">${uiIconSvg('edit')} Editar tarjeta</button>
            ${quickNextBtn}
            ${openUrlBtn}
            <button class="btn sm danger" data-delete-task="${esc(ev.id)}">${uiIconSvg('trash')} Eliminar</button>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

const RESOURCE_TAG = {
  guia: 'Guia',
  material: 'Material',
  carpeta: 'Carpeta'
};

function renderGuideResourcesBar(guide) {
  const items = [];
  if (guide.carpeta) {
    items.push({ titulo: 'Carpeta del modulo', tipo: 'carpeta', ruta: guide.carpeta, url: '' });
  }
  if (Array.isArray(guide.recursos)) {
    items.push(...guide.recursos);
  }
  if (!items.length) return '';

  const pills = items.map(rec => {
    const label = RESOURCE_TAG[rec.tipo] || 'Material';
    const targetTitle = rec.ruta || rec.url || rec.titulo;
    return `
      <button type="button" class="res-pill" data-res-ruta="${esc(rec.ruta || '')}" data-res-url="${esc(rec.url || '')}" title="${esc(targetTitle)}">
        <span class="res-tag">${esc(label)}</span>
        <span class="res-name">${esc(rec.titulo)}</span>
      </button>
    `;
  }).join('');

  return `<div class="resources-row">${pills}</div>`;
}

function renderGuidesBlock(data, evs, state, options = {}) {
  const { collapsedSections } = state;
  const guides = getSortedGuides(data).filter(g => evs.some(e => e.guiaId === g.id));

  return guides.map(guide => {
    const list = evs.filter(e => e.guiaId === guide.id);
    const allInScope = options.materiaId
      ? getSubjectTasks(data, options.materiaId, guide.id)
      : list;
    const ap = countByStatus(allInScope, ESTADOS.APROBADA);
    const complete = allInScope.length > 0 && ap === allInScope.length;
    const key = `${options.prefix || 'mat'}|${options.materiaId || 'all'}|${guide.id}`;
    const isCollapsed = collapsedSections.has(key)
      ? collapsedSections.get(key)
      : (!options.isFilter && complete);

    const segs = ORDEN_TILES.map(st => `<i class="e${st}" style="flex:${countByStatus(allInScope, st)}"></i>`).join('');
    const info = [plural(allInScope.length, 'evidencia', 'evidencias'), ...guideSummaryParts(allInScope, guide)];

    let bodyHtml = '';
    if (!isCollapsed) {
      let lastAct = null;
      const resBar = !options.isFilter ? renderGuideResourcesBar(guide) : '';
      bodyHtml = `<div class="guide-card-body">${resBar}`;
      for (const ev of list) {
        if (ev.actividad && ev.actividad !== lastAct) {
          bodyHtml += `<div class="activity-label">${esc(ev.actividad)}</div>`;
          lastAct = ev.actividad;
        }
        bodyHtml += renderTaskCard(ev, state);
      }
      bodyHtml += '</div>';
    }

    return `
      <section class="guide-block">
        <div class="guide-card-head${isCollapsed ? '' : ' open'}" data-toggle-section="${esc(key)}">
          ${uiIconSvg('chevron', 'chevron-icon')}
          <div class="guide-card-title">
            <b>${esc(guide.nombre)}</b>
            <span>${esc(info.join(' · '))}</span>
          </div>
          <div class="guide-card-right">
            <span class="guide-card-count${complete ? ' done' : ''}">${ap}/${allInScope.length} aprobadas</span>
            <div class="mini-bar">${segs}</div>
            <div class="row-tools">
              <button class="mini-btn" data-add-task-guide="${esc(guide.id)}" data-add-task-mat="${esc(options.materiaId || '')}" title="Nueva tarea en este modulo">${uiIconSvg('plus')}</button>
              <button class="mini-btn" data-edit-guide="${esc(guide.id)}" title="Editar modulo">${uiIconSvg('edit')}</button>
            </div>
          </div>
        </div>
        ${bodyHtml}
      </section>
    `;
  }).join('');
}

function renderInlineSummary(data, currentFilter) {
  const total = data.evidencias.length;
  const ap = countByStatus(data.evidencias, ESTADOS.APROBADA);
  const pct = total ? Math.floor((ap * 100) / total) : 0;
  const segs = ORDEN_TILES.map(st => `<i class="e${st}" style="flex:${countByStatus(data.evidencias, st)}"></i>`).join('');

  return `
    <div class="inline-summary">
      <div class="inline-head">
        <div>
          <h1>${esc(data.titulo)}</h1>
          <p>${esc(data.subtitulo)}</p>
        </div>
        <button class="btn sm" data-action="edit-course">${uiIconSvg('edit')} Editar curso</button>
      </div>
      <div class="inline-bar-row">
        <b>${ap} de ${total} aprobadas (${pct}%)</b>
        <span style="color:var(--text-sec)">Faltan ${Math.max(0, total - ap)}</span>
      </div>
      <div class="inline-bar">${segs}</div>
    </div>
  `;
}

function renderTilesRow(data, selectedFilter) {
  return `
    <div class="tiles-grid">
      ${ORDEN_TILES.map(st => {
        const c = countByStatus(data.evidencias, st);
        const sel = selectedFilter === st ? ' selected' : '';
        return `
          <button class="tile-btn e${st}${sel}" data-filter="${st}">
            ${statusCircleHtml(st)}
            <div>
              <b>${c}</b>
              <span>${esc(PLURAL[st])}</span>
            </div>
          </button>
        `;
      }).join('')}
    </div>
  `;
}

export function renderBoard(container, state, handlers) {
  const { data, currentSubjectId, currentFilter, collapsedSections } = state;

  // Vista 1: Detalle de una materia
  if (currentSubjectId && currentFilter === null) {
    const mat = data.materias.find(m => m.id === currentSubjectId);
    if (!mat) {
      handlers.onGoHome();
      return;
    }
    const evs = getSubjectTasks(data, mat.id);
    const ap = countByStatus(evs, ESTADOS.APROBADA);
    const pct = evs.length ? Math.floor((ap * 100) / evs.length) : 0;
    const faltan = ORDEN_FALTA.filter(st => countByStatus(evs, st) > 0)
      .map(st => `${countByStatus(evs, st)} ${PLURAL[st].toLowerCase()}`)
      .join(' · ') || (evs.length ? 'Todo aprobado' : 'Sin tareas registradas');

    const bannerMedia = mat.imagen
      ? `<img class="hero-bg-img" src="${esc(mat.imagen)}" alt="">`
      : buildCirclePatternSvg(mat.id, mat.color, mat.icono, 900, 190);

    container.innerHTML = `
      <div class="board-inner">
        <button class="back-btn" data-action="go-home">${uiIconSvg('back')} Todas las materias</button>

        <div class="subject-hero">
          ${bannerMedia}
          <div class="subject-hero-veil"></div>
          <div class="subject-hero-inner">
            <div class="ring lg" style="--p:${pct};--ring-color:${lightenHex(mat.color, 40)}">${pct}%</div>
            <div class="subject-hero-info">
              <h1>${esc(mat.nombre)}</h1>
              <p>${mat.codigo ? esc(mat.codigo) + ' · ' : ''}${esc(plural(evs.length, 'evidencia', 'evidencias'))} · ${ap} aprobadas</p>
              <div class="small-meta">${esc(faltan)}</div>
            </div>
            <div class="subject-hero-actions">
              <button class="btn green" data-add-task-mat="${esc(mat.id)}">${uiIconSvg('plus')} Nueva tarea</button>
              <button class="btn" data-edit-subject="${esc(mat.id)}">${uiIconSvg('edit')} Editar materia</button>
            </div>
          </div>
        </div>

        ${evs.length ? renderGuidesBlock(data, evs, state, { materiaId: mat.id, prefix: 'mat' }) : `
          <div class="empty-card">
            <h2>Esta materia no tiene tareas aun</h2>
            <p>Agrega tu primera tarea o evidencia para empezar a llevar el control.</p>
            <div class="empty-actions">
              <button class="btn green" data-add-task-mat="${esc(mat.id)}">${uiIconSvg('plus')} Agregar tarea</button>
            </div>
          </div>
        `}
      </div>
    `;
    bindBoardEvents(container, handlers);
    return;
  }

  // Vista 2: Filtro por estado
  if (currentFilter !== null) {
    const totalMatch = countByStatus(data.evidencias, currentFilter);
    const sections = data.materias
      .map(mat => {
        const evs = getSubjectTasks(data, mat.id).filter(e => e.estado === currentFilter);
        if (!evs.length) return '';
        return `
          <div class="filter-subject-head" data-open-subject="${esc(mat.id)}">
            <span class="filter-subject-badge" style="background:${esc(mat.color)}">${subjectIconSvg(mat.icono)}</span>
            <b style="color:${lightenHex(mat.color, 50)}">${esc(mat.nombre)}</b>
          </div>
          ${renderGuidesBlock(data, evs, state, { materiaId: mat.id, prefix: 'filter', isFilter: true })}
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="board-inner">
        <button class="back-btn" data-action="go-home">${uiIconSvg('back')} Todas las materias</button>
        ${renderTilesRow(data, currentFilter)}
        <h2 style="font-size:18px;margin-bottom:8px;">${esc(PLURAL[currentFilter])} (${totalMatch})</h2>
        ${sections || '<p style="color:var(--text-sec);padding:16px 0;">No hay evidencias en este estado.</p>'}
      </div>
    `;
    bindBoardEvents(container, handlers);
    return;
  }

  // Vista 3: Inicio / Hub por modulos y tarjetas de materias
  const guides = getSortedGuides(data);
  const unassignedSubjects = data.materias.filter(m => getSubjectTasks(data, m.id).length === 0);

  let guidesHtml = guides.map(guide => {
    const evs = data.evidencias.filter(e => e.guiaId === guide.id);
    const mats = getSubjectsForGuide(data, guide.id);
    const ap = countByStatus(evs, ESTADOS.APROBADA);
    const complete = evs.length > 0 && ap === evs.length;
    const key = `inicio|${guide.id}`;
    const isCollapsed = collapsedSections.has(key) ? collapsedSections.get(key) : complete;
    const meta = guideSummaryParts(evs, guide).join(' · ');

    const cards = mats.map(m => renderSubjectCard(m, getSubjectTasks(data, m.id, guide.id), guide.id)).join('');
    const emptyGuideNote = !mats.length
      ? `<p style="color:var(--text-sec);padding:14px 4px;font-size:13px;">Modulo vacio. Usa el boton + para agregar la primera tarea.</p>`
      : '';

    return `
      <section class="guide-section">
        <div class="guide-sec-header${isCollapsed ? '' : ' open'}" data-toggle-section="${esc(key)}">
          ${uiIconSvg('chevron', 'chevron-icon')}
          <span class="guide-sec-title">${esc(guide.nombre)}</span>
          <span class="guide-sec-meta${complete ? ' done' : ''}">${esc(meta)}</span>
          <div class="row-tools">
            <button class="mini-btn" data-add-task-guide="${esc(guide.id)}" title="Agregar tarea a este modulo">${uiIconSvg('plus')}</button>
            <button class="mini-btn" data-edit-guide="${esc(guide.id)}" title="Editar modulo">${uiIconSvg('edit')}</button>
          </div>
        </div>
        ${isCollapsed ? '' : `${renderGuideResourcesBar(guide)}<div class="subjects-grid">${cards}${emptyGuideNote}</div>`}
      </section>
    `;
  }).join('');

  if (unassignedSubjects.length) {
    guidesHtml += `
      <section class="guide-section">
        <div class="guide-sec-header open" data-toggle-section="inicio|sin-tareas">
          ${uiIconSvg('chevron', 'chevron-icon')}
          <span class="guide-sec-title">Materias sin tareas asignadas</span>
          <span class="guide-sec-meta">${plural(unassignedSubjects.length, 'materia', 'materias')}</span>
        </div>
        <div class="subjects-grid">
          ${unassignedSubjects.map(m => renderSubjectCard(m, [], '')).join('')}
        </div>
      </section>
    `;
  }

  const isEmptyBoard = !data.materias.length && !data.evidencias.length && !data.guias.length;

  container.innerHTML = `
    <div class="board-inner">
      ${renderInlineSummary(data, null)}

      <div class="hub-toolbar">
        <div class="hub-toolbar-left">
          <button class="btn sm green" data-action="new-task">${uiIconSvg('plus')} Nueva tarea</button>
          <button class="btn sm" data-action="new-subject">${uiIconSvg('plus')} Nueva materia</button>
          <button class="btn sm" data-action="new-guide">${uiIconSvg('plus')} Nuevo modulo</button>
        </div>
        <button class="btn sm" data-action="open-tour">${uiIconSvg('sparkles')} Conectar plataforma con agente IA</button>
      </div>

      ${isEmptyBoard ? `
        <div class="empty-card">
          <h2>Tu tablero esta listo para organizarse</h2>
          <p>Abre el recorrido guiado para conectar tu plataforma estudiantil con tu agente IA, o agrega tus materias y modulos manualmente.</p>
          <div class="empty-actions">
            <button class="btn green" data-action="open-tour">${uiIconSvg('sparkles')} Iniciar recorrido</button>
            <button class="btn" data-action="new-subject">${uiIconSvg('plus')} Crear primera materia</button>
            <button class="btn" data-action="load-demo">Cargar ejemplo</button>
          </div>
        </div>
      ` : guidesHtml}
    </div>
  `;

  bindBoardEvents(container, handlers);
}

function bindBoardEvents(container, handlers) {
  container.onclick = e => {
    const editSubBtn = e.target.closest('[data-edit-subject]');
    if (editSubBtn) {
      e.stopPropagation();
      handlers.onEditSubject(editSubBtn.dataset.editSubject);
      return;
    }

    const editGuideBtn = e.target.closest('[data-edit-guide]');
    if (editGuideBtn) {
      e.stopPropagation();
      handlers.onEditGuide(editGuideBtn.dataset.editGuide);
      return;
    }

    const addTaskGuideBtn = e.target.closest('[data-add-task-guide]');
    if (addTaskGuideBtn) {
      e.stopPropagation();
      handlers.onEditTask(null, {
        guiaId: addTaskGuideBtn.dataset.addTaskGuide,
        materiaId: addTaskGuideBtn.dataset.addTaskMat || ''
      });
      return;
    }

    const addTaskMatBtn = e.target.closest('[data-add-task-mat]');
    if (addTaskMatBtn && !addTaskMatBtn.hasAttribute('data-add-task-guide')) {
      e.stopPropagation();
      handlers.onEditTask(null, { materiaId: addTaskMatBtn.dataset.addTaskMat });
      return;
    }

    const resBtn = e.target.closest('[data-res-ruta]');
    if (resBtn) {
      e.stopPropagation();
      handlers.onOpenResource({
        ruta: resBtn.dataset.resRuta || '',
        url: resBtn.dataset.resUrl || ''
      });
      return;
    }

    const openUrlBtn = e.target.closest('[data-open-url]');
    if (openUrlBtn) {
      e.stopPropagation();
      handlers.onOpenUrl(openUrlBtn.dataset.openUrl);
      return;
    }

    const editTaskBtn = e.target.closest('[data-edit-task]');
    if (editTaskBtn) {
      e.stopPropagation();
      handlers.onEditTask(editTaskBtn.dataset.editTask);
      return;
    }

    const delTaskBtn = e.target.closest('[data-delete-task]');
    if (delTaskBtn) {
      e.stopPropagation();
      handlers.onDeleteTask(delTaskBtn.dataset.deleteTask);
      return;
    }

    const quickBtn = e.target.closest('[data-quick-status]');
    if (quickBtn) {
      e.stopPropagation();
      handlers.onQuickStatus(quickBtn.dataset.quickStatus, Number(quickBtn.dataset.next));
      return;
    }

    const toggleTaskEl = e.target.closest('[data-toggle-task]');
    if (toggleTaskEl) {
      handlers.onToggleTask(toggleTaskEl.dataset.toggleTask);
      return;
    }

    const secHeader = e.target.closest('[data-toggle-section]');
    if (secHeader) {
      handlers.onToggleSection(secHeader.dataset.toggleSection);
      return;
    }

    const openSubCard = e.target.closest('[data-open-subject]');
    if (openSubCard) {
      handlers.onOpenSubject(openSubCard.dataset.openSubject, openSubCard.dataset.guide || '');
      return;
    }

    const filterBtn = e.target.closest('[data-filter]');
    if (filterBtn) {
      handlers.onToggleFilter(Number(filterBtn.dataset.filter));
      return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (actionBtn) {
      const act = actionBtn.dataset.action;
      if (act === 'go-home') handlers.onGoHome();
      else if (act === 'edit-course') handlers.onEditCourse();
      else if (act === 'new-task') handlers.onEditTask(null);
      else if (act === 'new-subject') handlers.onEditSubject(null);
      else if (act === 'new-guide') handlers.onEditGuide(null);
      else if (act === 'open-tour') handlers.onOpenTour();
      else if (act === 'load-demo') handlers.onLoadDemo();
    }
  };
}
