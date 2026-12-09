import {
  ESTADOS,
  countByStatus,
  getSubjectTasks,
  getUrgentStatus
} from '../data/schema.js';
import { subjectIconSvg, uiIconSvg } from '../utils/icons.js';

export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export function renderSidebar(container, state, handlers) {
  const { data, currentSubjectId, currentFilter, sidebarCollapsed } = state;
  const isHome = !currentSubjectId && currentFilter === null;

  const subjectsHtml = data.materias.map(mat => {
    const evs = getSubjectTasks(data, mat.id);
    const ap = countByStatus(evs, ESTADOS.APROBADA);
    const urg = getUrgentStatus(evs);
    const urgClass = urg !== null ? `e${urg}` : 'e4';
    const active = currentSubjectId === mat.id ? ' active' : '';
    const dot = urg !== null ? `<span class="side-dot ${urgClass}"></span>` : '';
    const tip = `${mat.nombre} · ${ap}/${evs.length} aprobadas`;

    return `
      <button class="side-row${active}" data-action="select-subject" data-id="${esc(mat.id)}" title="${esc(tip)}">
        <span class="side-icon-box" style="background:${esc(mat.color)}">
          ${subjectIconSvg(mat.icono)}
          ${dot}
        </span>
        <span class="side-label">${esc(mat.nombre)}</span>
        <span class="side-count ${urgClass}">${ap}/${evs.length}</span>
      </button>
    `;
  }).join('');

  container.className = 'sidebar' + (sidebarCollapsed ? ' collapsed' : '');
  container.innerHTML = `
    <button class="side-row muted" data-action="toggle-sidebar" title="${sidebarCollapsed ? 'Expandir menu (Ctrl+B)' : 'Contraer menu (Ctrl+B)'}">
      <span class="side-icon-plain">${uiIconSvg(sidebarCollapsed ? 'menu' : 'collapse')}</span>
      <span class="side-label">Contraer menu</span>
    </button>

    <button class="side-row${isHome ? ' active' : ''}" data-action="go-home" title="Resumen">
      <span class="side-icon-plain">${uiIconSvg('home')}</span>
      <span class="side-label">Resumen</span>
    </button>

    <div class="side-divider">
      <span class="side-header-text">Materias</span>
      <span class="side-line"></span>
    </div>

    ${subjectsHtml}

    <div class="side-footer">
      <button class="side-row muted" data-action="new-subject" title="Nueva materia">
        <span class="side-icon-plain">${uiIconSvg('plus')}</span>
        <span class="side-label">Nueva materia</span>
      </button>
    </div>
  `;

  container.onclick = e => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'toggle-sidebar') handlers.onToggleSidebar();
    else if (action === 'go-home') handlers.onGoHome();
    else if (action === 'select-subject') handlers.onOpenSubject(btn.dataset.id);
    else if (action === 'new-subject') handlers.onEditSubject(null);
  };
}
