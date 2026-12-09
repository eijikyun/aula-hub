import {
  ESTADOS,
  ORDEN_TILES,
  PLURAL,
  countByStatus,
  dmy,
  isOverdue,
  nextActionLabel,
  nextTasks
} from '../data/schema.js';
import { buildCirclePatternSvg } from '../utils/banner.js';
import { statusCircleHtml, uiIconSvg } from '../utils/icons.js';
import { esc } from './sidebar.js';

export function renderSummary(container, state, handlers) {
  const { data, currentFilter } = state;
  const total = data.evidencias.length;
  const ap = countByStatus(data.evidencias, ESTADOS.APROBADA);
  const pct = total ? Math.floor((ap * 100) / total) : 0;

  const segments = ORDEN_TILES.map(st => {
    const c = countByStatus(data.evidencias, st);
    return `<i class="e${st}" style="flex:${c}"></i>`;
  }).join('');

  const counters = ORDEN_TILES.map(st => {
    const c = countByStatus(data.evidencias, st);
    const active = currentFilter === st ? ' active' : '';
    return `
      <button class="summary-counter e${st}${active}" data-filter="${st}" title="Filtrar por ${esc(PLURAL[st].toLowerCase())}">
        ${statusCircleHtml(st, 'sm')}
        <span class="summary-counter-label">${esc(PLURAL[st])}</span>
        <span class="summary-counter-num${c === 0 ? ' zero' : ''}">${c}</span>
      </button>
    `;
  }).join('');

  const prox = nextTasks(data, 7);
  const proxHtml = prox.length
    ? `
      <div class="summary-box">
        <div class="summary-box-title">Lo proximo por hacer</div>
        ${prox.map(ev => {
          const fecha = ev.estado === ESTADOS.POR_SUBIR && ev.fechaLocal
            ? 'Hecha ' + dmy(ev.fechaLocal)
            : ev.vence
              ? (isOverdue(ev) ? 'Vencio ' : 'Vence ') + dmy(ev.vence)
              : '';
          const label = [ev.codigo || ev.guiaId, ev.nombre].filter(Boolean).join(' · ');
          return `
            <button class="prox-row e${ev.estado}" data-jump="${esc(ev.id)}" title="Ir a ${esc(ev.nombre)}">
              ${statusCircleHtml(ev.estado, 'xs')}
              <div class="prox-body">
                <div class="prox-head">
                  <b>${esc(nextActionLabel(ev))}</b>
                  <span class="${isOverdue(ev) ? 'overdue' : ''}">${esc(fecha)}</span>
                </div>
                <div class="prox-name">${esc(label)}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `
    : '';

  const subtitleLines = esc(data.subtitulo || 'Haz clic en el lapiz para editar este encabezado').replace(/\s*·\s*/g, '\n');

  container.innerHTML = `
    <div class="hero-card">
      ${buildCirclePatternSvg('hero-curso', data.colorAcento || '#39a900', '', 330, 214)}
      <div class="hero-overlay"></div>
      <button class="card-edit-float" data-action="edit-course" title="Editar encabezado del curso">
        ${uiIconSvg('edit')}
      </button>
      <div class="hero-content">
        <div class="hero-top">
          <div>
            <div class="hero-title">${esc(data.titulo)}</div>
            <div class="hero-sub">${subtitleLines}</div>
          </div>
        </div>
        <div class="hero-stats">
          <div class="ring md" style="--p:${pct};--ring-color:#78dc5a">${pct}%</div>
          <div class="hero-metrics">
            <b>${ap} de ${total} aprobadas</b>
            <span>Faltan ${Math.max(0, total - ap)}</span>
            <div class="hero-bar">${segments}</div>
          </div>
        </div>
      </div>
    </div>

    <div class="summary-box">
      <div class="summary-box-title">Estado de las evidencias</div>
      ${counters}
    </div>

    ${proxHtml}
  `;

  container.onclick = e => {
    const editBtn = e.target.closest('[data-action="edit-course"]');
    if (editBtn) {
      handlers.onEditCourse();
      return;
    }
    const filterBtn = e.target.closest('[data-filter]');
    if (filterBtn) {
      const st = Number(filterBtn.dataset.filter);
      handlers.onToggleFilter(st);
      return;
    }
    const jumpBtn = e.target.closest('[data-jump]');
    if (jumpBtn) {
      handlers.onJumpToTask(jumpBtn.dataset.jump);
    }
  };
}
