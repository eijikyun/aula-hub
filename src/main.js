import './style.css';
import { DEMO_DATA } from './data/demo.js';
import {
  ESTADOS,
  createEmptyData,
  normalizeData,
  todayIso
} from './data/schema.js';
import { uiIconSvg } from './utils/icons.js';
import { esc, renderSidebar } from './ui/sidebar.js';
import { renderSummary } from './ui/summary.js';
import { renderBoard } from './ui/board.js';
import {
  closeModal,
  isModalClosable,
  openCourseModal,
  openGuideModal,
  openJsonModal,
  openSubjectModal,
  openTaskModal
} from './ui/modals.js';
import { openOnboardingTour } from './ui/onboarding.js';

const STORAGE_DATA_KEY = 'aulahub_datos_v1';
const STORAGE_SIDEBAR_KEY = 'aulahub_sidebar_collapsed';
const STORAGE_TOUR_KEY = 'aulahub_tour_done';

const state = {
  data: structuredClone(DEMO_DATA),
  currentSubjectId: null,
  currentFilter: null,
  sidebarCollapsed: localStorage.getItem(STORAGE_SIDEBAR_KEY) === '1',
  collapsedSections: new Map(),
  expandedTasks: new Set(),
  highlightedTaskId: null,
  desktopInfo: null
};

let toastTimer = null;

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
}

function downloadJson(dataObj, filename = 'datos.json') {
  const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function saveState() {
  state.data.actualizado = todayIso();
  try {
    localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(state.data));
  } catch {
    // Ignore storage quota errors
  }
  if (window.aulaDesktop && window.aulaDesktop.isDesktop) {
    try {
      await window.aulaDesktop.saveData(state.data);
    } catch {
      // Desktop save error already surfaced if needed
    }
  }
}

async function loadInitialData() {
  if (window.aulaDesktop && window.aulaDesktop.isDesktop) {
    try {
      state.desktopInfo = await window.aulaDesktop.getInfo();
      const diskData = await window.aulaDesktop.loadData();
      if (diskData) {
        const res = normalizeData(diskData);
        if (!res.error) {
          state.data = res.data;
          return;
        }
      }
    } catch {
      // Fall back to localStorage / demo
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_DATA_KEY);
    if (raw) {
      const res = normalizeData(JSON.parse(raw));
      if (!res.error) {
        state.data = res.data;
        return;
      }
    }
  } catch {
    // Fall back to demo
  }

  state.data = structuredClone(DEMO_DATA);
}

function openExternalUrl(url) {
  if (!/^https?:\/\//i.test(String(url || ''))) {
    showToast('La URL debe empezar por http:// o https://');
    return;
  }
  if (window.aulaDesktop && window.aulaDesktop.isDesktop) {
    window.aulaDesktop.openExternal(url);
  } else {
    window.open(url, '_blank', 'noopener');
  }
}

function openPlatformDirect() {
  const url = (state.data.plataformaUrl || '').trim();
  if (!url || !/^https?:\/\//i.test(url)) {
    openTour(false);
    return;
  }
  openExternalUrl(url);
}

function openTour(isFirstRun = false) {
  openOnboardingTour(state, {
    onToast: showToast,
    onMarkTourDone: () => localStorage.setItem(STORAGE_TOUR_KEY, '1'),
    onSavePlatformMeta: meta => {
      if (meta.plataformaUrl) state.data.plataformaUrl = meta.plataformaUrl;
      if (meta.plataformaNombre) state.data.plataformaNombre = meta.plataformaNombre;
      if (meta.titulo) state.data.titulo = meta.titulo;
      if (meta.carpetaRaiz) state.data.carpetaRaiz = meta.carpetaRaiz;
      saveState();
      render();
    },
    onDownloadTemplate: () => {
      const tpl = createEmptyData();
      tpl.plataformaUrl = state.data.plataformaUrl || 'https://tu-plataforma.edu';
      tpl.plataformaNombre = state.data.plataformaNombre || 'Campus Virtual';
      tpl.guias = [{ id: 'MOD1', nombre: 'Modulo 1 · Nombre del modulo', orden: 0, cierre: todayIso() }];
      tpl.materias = [{ id: 'mat-1', nombre: 'Nombre de la materia', codigo: 'COD-101', color: '#2f7de1', icono: 'code', imagen: '' }];
      tpl.evidencias = [{
        id: 'ev-1',
        materiaId: 'mat-1',
        guiaId: 'MOD1',
        actividad: 'Actividad 1',
        codigo: 'MOD1-AA1-EV01',
        nombre: 'Nombre de la tarea',
        estado: ESTADOS.PENDIENTE,
        nota: '',
        instructor: '',
        vence: todayIso(),
        fechaEnvio: '',
        fechaLocal: '',
        comentario: '',
        notaLocal: '',
        url: ''
      }];
      downloadJson(tpl, 'plantilla-aulahub.json');
      showToast('Plantilla JSON descargada.');
    },
    onApplyData: newData => {
      state.data = newData;
      state.currentSubjectId = null;
      state.currentFilter = null;
      state.highlightedTaskId = null;
      saveState();
      render();
    }
  }, { isFirstRun });
}

const handlers = {
  onToggleSidebar: () => {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    localStorage.setItem(STORAGE_SIDEBAR_KEY, state.sidebarCollapsed ? '1' : '0');
    render();
  },
  onGoHome: () => {
    state.currentSubjectId = null;
    state.currentFilter = null;
    state.highlightedTaskId = null;
    render();
  },
  onOpenSubject: (materiaId, guiaId = '') => {
    state.currentSubjectId = materiaId;
    state.currentFilter = null;
    state.highlightedTaskId = null;
    if (guiaId) {
      state.data.guias.forEach(g => {
        state.collapsedSections.set(`mat|${materiaId}|${g.id}`, g.id !== guiaId);
      });
    }
    render();
    const sc = document.getElementById('board-scroll');
    if (sc) sc.scrollTop = 0;
  },
  onToggleFilter: st => {
    state.currentFilter = state.currentFilter === st ? null : st;
    state.currentSubjectId = null;
    state.highlightedTaskId = null;
    render();
  },
  onJumpToTask: taskId => {
    const ev = state.data.evidencias.find(e => e.id === taskId);
    if (!ev) return;
    state.currentSubjectId = ev.materiaId;
    state.currentFilter = null;
    state.highlightedTaskId = ev.id;
    state.collapsedSections.set(`mat|${ev.materiaId}|${ev.guiaId}`, false);
    state.expandedTasks.add(ev.id);
    render();
    requestAnimationFrame(() => {
      const el = document.querySelector(`[data-task-id="${CSS.escape(ev.id)}"]`);
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  },
  onToggleSection: key => {
    const el = document.querySelector(`[data-toggle-section="${CSS.escape(key)}"]`);
    const currentlyOpen = el ? el.classList.contains('open') : true;
    state.collapsedSections.set(key, currentlyOpen);
    render();
  },
  onToggleTask: taskId => {
    if (state.expandedTasks.has(taskId)) state.expandedTasks.delete(taskId);
    else state.expandedTasks.add(taskId);
    render();
  },
  onQuickStatus: (taskId, nextEstado) => {
    const ev = state.data.evidencias.find(e => e.id === taskId);
    if (!ev) return;
    ev.estado = nextEstado;
    if (nextEstado === ESTADOS.POR_SUBIR) ev.fechaLocal = todayIso();
    if (nextEstado === ESTADOS.ENVIADA && !ev.fechaEnvio) ev.fechaEnvio = todayIso();
    if (nextEstado === ESTADOS.APROBADA && !ev.nota) ev.nota = 'A';
    saveState();
    render();
    showToast('Estado de la tarjeta actualizado.');
  },
  onDeleteTask: taskId => {
    const ev = state.data.evidencias.find(e => e.id === taskId);
    if (!ev) return;
    if (!confirm(`¿Eliminar la tarea "${ev.nombre}"?`)) return;
    state.data.evidencias = state.data.evidencias.filter(e => e.id !== taskId);
    saveState();
    render();
    showToast('Tarea eliminada.');
  },
  onEditCourse: () => {
    openCourseModal(state.data, updates => {
      Object.assign(state.data, updates);
      saveState();
      render();
      showToast('Encabezado actualizado.');
    });
  },
  onEditSubject: subjectId => {
    openSubjectModal(
      state.data,
      subjectId,
      mat => {
        const idx = state.data.materias.findIndex(m => m.id === mat.id);
        if (idx >= 0) state.data.materias[idx] = mat;
        else state.data.materias.push(mat);
        saveState();
        render();
        showToast(idx >= 0 ? 'Materia actualizada.' : 'Materia creada.');
      },
      delId => {
        state.data.materias = state.data.materias.filter(m => m.id !== delId);
        state.data.evidencias = state.data.evidencias.filter(e => e.materiaId !== delId);
        if (state.currentSubjectId === delId) state.currentSubjectId = null;
        saveState();
        render();
        showToast('Materia eliminada.');
      }
    );
  },
  onEditGuide: guideId => {
    openGuideModal(
      state.data,
      guideId,
      guide => {
        const idx = state.data.guias.findIndex(g => g.id === guide.id);
        if (idx >= 0) state.data.guias[idx] = guide;
        else state.data.guias.push(guide);
        saveState();
        render();
        showToast(idx >= 0 ? 'Modulo actualizado.' : 'Modulo creado.');
      },
      delId => {
        state.data.guias = state.data.guias.filter(g => g.id !== delId);
        state.data.evidencias = state.data.evidencias.filter(e => e.guiaId !== delId);
        saveState();
        render();
        showToast('Modulo eliminado.');
      }
    );
  },
  onEditTask: (taskId, defaults = {}) => {
    openTaskModal(
      state.data,
      taskId,
      defaults,
      (task, extra) => {
        if (extra && extra.newGuide) state.data.guias.push(extra.newGuide);
        if (extra && extra.newSubject) state.data.materias.push(extra.newSubject);
        const idx = state.data.evidencias.findIndex(e => e.id === task.id);
        if (idx >= 0) state.data.evidencias[idx] = task;
        else state.data.evidencias.push(task);
        saveState();
        render();
        showToast(idx >= 0 ? 'Tarjeta actualizada.' : 'Tarea creada.');
      },
      delId => {
        state.data.evidencias = state.data.evidencias.filter(e => e.id !== delId);
        saveState();
        render();
        showToast('Tarea eliminada.');
      }
    );
  },
  onOpenTour: () => openTour(false),
  onOpenUrl: openExternalUrl,
  onOpenResource: async item => {
    if (item && item.ruta) {
      if (window.aulaDesktop && window.aulaDesktop.openPath) {
        const res = await window.aulaDesktop.openPath(item.ruta);
        if (res && !res.ok) showToast(res.error || 'No se pudo abrir la ruta local.');
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(item.ruta).then(() => showToast(`Ruta copiada: ${item.ruta}`));
      } else {
        showToast(`Ruta local: ${item.ruta}`);
      }
      return;
    }
    if (item && item.url) {
      openExternalUrl(item.url);
    }
  },
  onLoadDemo: () => {
    state.data = structuredClone(DEMO_DATA);
    state.currentSubjectId = null;
    state.currentFilter = null;
    saveState();
    render();
    showToast('Datos de ejemplo restaurados.');
  }
};

function renderTopbar() {
  const topbar = document.getElementById('topbar');
  const titleText = state.data.titulo || 'AulaHub';
  const platTag = state.data.plataformaNombre ? `<span class="topbar-tag">${esc(state.data.plataformaNombre)}</span>` : '';

  const hasRootFolder = Boolean(state.data.carpetaRaiz && window.aulaDesktop && window.aulaDesktop.openPath);

  topbar.innerHTML = `
    <div class="topbar-left">
      <img class="app-badge-img" src="./app-icon.png" alt="AulaHub">
      <span class="topbar-title">${esc(titleText)}</span>
      ${platTag}
    </div>
    <div class="topbar-actions">
      <button class="tb-btn primary" id="tb-tour" title="Abrir recorrido para conectar plataforma con agente IA">
        ${uiIconSvg('sparkles')}
        <span>Asistente IA</span>
      </button>
      <button class="tb-btn" id="tb-platform" title="Abrir mi plataforma estudiantil">
        ${uiIconSvg('external')}
        <span>Mi plataforma</span>
      </button>
      ${hasRootFolder ? `<button class="tb-btn icon-only" id="tb-root-folder" title="Abrir carpeta del programa (${esc(state.data.carpetaRaiz)})">${uiIconSvg('folder')}</button>` : ''}
      <button class="tb-btn icon-only" id="tb-json" title="Importar o exportar JSON">
        ${uiIconSvg('upload')}
      </button>
      <button class="tb-btn icon-only" id="tb-refresh" title="Recargar datos (F5)">
        ${uiIconSvg('refresh')}
      </button>
    </div>
  `;

  topbar.querySelector('#tb-tour').onclick = () => openTour(false);
  topbar.querySelector('#tb-platform').onclick = openPlatformDirect;
  const rootFolderBtn = topbar.querySelector('#tb-root-folder');
  if (rootFolderBtn) {
    rootFolderBtn.onclick = () => handlers.onOpenResource({ ruta: state.data.carpetaRaiz });
  }
  topbar.querySelector('#tb-json').onclick = () => {
    openJsonModal(
      state.data,
      newData => {
        state.data = newData;
        state.currentSubjectId = null;
        state.currentFilter = null;
        saveState();
        render();
        showToast('Tablero actualizado.');
      },
      () => handlers.onLoadDemo(),
      () => downloadJson(state.data, 'datos.json')
    );
  };
  topbar.querySelector('#tb-refresh').onclick = async () => {
    await loadInitialData();
    render();
    showToast('Datos recargados.');
  };
}

function render() {
  renderTopbar();
  renderSidebar(document.getElementById('sidebar'), state, handlers);
  renderBoard(document.getElementById('board-scroll'), state, handlers);
  renderSummary(document.getElementById('summary-col'), state, handlers);
}

function mountShell() {
  document.getElementById('app').innerHTML = `
    <div class="shell">
      <header class="topbar" id="topbar"></header>
      <div class="workspace">
        <aside class="sidebar" id="sidebar"></aside>
        <main class="board-scroll" id="board-scroll"></main>
        <aside class="summary-col" id="summary-col"></aside>
      </div>
    </div>
    <div id="modal-root"></div>
    <div id="toast" class="toast hidden"></div>
  `;
}

document.addEventListener('keydown', e => {
  if (e.key === 'F5') {
    e.preventDefault();
    loadInitialData().then(() => {
      render();
      showToast('Datos recargados.');
    });
    return;
  }
  if (e.key === 'b' && e.ctrlKey) {
    e.preventDefault();
    handlers.onToggleSidebar();
    return;
  }
  if (e.key === 'Escape') {
    const modalRoot = document.getElementById('modal-root');
    if (modalRoot && modalRoot.innerHTML.trim()) {
      if (isModalClosable()) closeModal();
      return;
    }
    if (state.currentSubjectId || state.currentFilter !== null) {
      handlers.onGoHome();
    }
  }
});

async function bootstrap() {
  mountShell();
  await loadInitialData();
  render();

  if (window.aulaDesktop && window.aulaDesktop.isDesktop) {
    window.aulaDesktop.onDataChanged(raw => {
      const res = normalizeData(raw);
      if (!res.error) {
        state.data = res.data;
        render();
        showToast('Tablero actualizado desde datos.json');
      }
    });
  }

  if (!localStorage.getItem(STORAGE_TOUR_KEY)) {
    openTour(true);
  }
}

bootstrap();
