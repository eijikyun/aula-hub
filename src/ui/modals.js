import {
  ESTADOS,
  ETIQUETA,
  PALETA_MATERIAS,
  createEmptyData,
  getSortedGuides,
  normalizeData,
  todayIso,
  uid
} from '../data/schema.js';
import { subjectIconKeys, subjectIconLabel, subjectIconSvg, uiIconSvg } from '../utils/icons.js';
import { esc } from './sidebar.js';

let currentModalClosable = true;

export function isModalClosable() {
  return currentModalClosable;
}

export function showModal({ title, bodyHtml, footHtml, wide = false, closable = true, closeOnBackdrop = true, onMount }) {
  closeModal();
  currentModalClosable = closable;
  const root = document.getElementById('modal-root');
  root.innerHTML = `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal-panel${wide ? ' wide' : ''}" role="dialog" aria-modal="true">
        <div class="modal-head">
          <h2>${esc(title)}</h2>
          ${closable ? `<button class="mini-btn" id="modal-close-x" title="Cerrar (Esc)">${uiIconSvg('close')}</button>` : ''}
        </div>
        ${bodyHtml}
        ${footHtml || ''}
      </div>
    </div>
  `;

  const backdrop = document.getElementById('modal-backdrop');
  let pointerStartedOnBackdrop = false;
  backdrop.addEventListener('mousedown', e => {
    pointerStartedOnBackdrop = e.target === backdrop;
  });
  backdrop.addEventListener('click', e => {
    if (closable && closeOnBackdrop && pointerStartedOnBackdrop && e.target === backdrop) {
      closeModal();
    }
    pointerStartedOnBackdrop = false;
  });

  const closeX = document.getElementById('modal-close-x');
  if (closeX) {
    closeX.addEventListener('click', closeModal);
  }

  if (onMount) onMount(root.querySelector('.modal-panel'));
}

export function closeModal() {
  currentModalClosable = true;
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
}

export function openCourseModal(data, onSave) {
  let color = data.colorAcento || '#39a900';

  showModal({
    title: 'Editar tarjeta del curso',
    bodyHtml: `
      <form id="course-form">
        <div class="modal-body">
          <div class="field">
            <label>Titulo del tablero</label>
            <input class="input" name="titulo" value="${esc(data.titulo)}" required placeholder="Ej. Ingenieria de Software">
          </div>
          <div class="field">
            <label>Subtitulo o programa</label>
            <input class="input" name="subtitulo" value="${esc(data.subtitulo)}" placeholder="Ej. Semestre 4 · Campus Virtual">
          </div>
          <div class="field-row">
            <div class="field">
              <label>Nombre de la plataforma</label>
              <input class="input" name="plataformaNombre" value="${esc(data.plataformaNombre || '')}" placeholder="Moodle / Canvas / Zajuna">
            </div>
            <div class="field">
              <label>URL de tu plataforma</label>
              <input class="input" name="plataformaUrl" value="${esc(data.plataformaUrl || '')}" placeholder="https://campus.tuinstitucion.edu">
            </div>
          </div>
          <div class="field">
            <label>Carpeta raiz de recursos locales (opcional)</label>
            <input class="input" name="carpetaRaiz" value="${esc(data.carpetaRaiz || '')}" placeholder="Ej. C:\\Users\\TuUsuario\\Documents\\MiPrograma">
          </div>
          <div class="field">
            <label>Color del encabezado</label>
            <div class="swatches" id="course-swatches">
              ${PALETA_MATERIAS.map(c => `<button type="button" class="swatch${c.toLowerCase() === color.toLowerCase() ? ' selected' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}
              <input type="color" id="course-color-input" value="${esc(color)}" style="width:32px;height:28px;border:0;background:none;cursor:pointer;">
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <div class="modal-foot-right">
            <button type="button" class="btn" id="cancel-course">Cancelar</button>
            <button type="submit" class="btn green">Guardar cambios</button>
          </div>
        </div>
      </form>
    `,
    onMount: panel => {
      const form = panel.querySelector('#course-form');
      const picker = panel.querySelector('#course-color-input');
      panel.querySelector('#cancel-course').onclick = closeModal;

      panel.querySelectorAll('.swatch').forEach(btn => {
        btn.onclick = () => {
          color = btn.dataset.color;
          picker.value = color;
          panel.querySelectorAll('.swatch').forEach(b => b.classList.toggle('selected', b === btn));
        };
      });

      picker.oninput = () => {
        color = picker.value;
        panel.querySelectorAll('.swatch').forEach(b => b.classList.remove('selected'));
      };

      form.onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(form);
        onSave({
          titulo: String(fd.get('titulo') || '').trim() || 'Mi Plataforma Estudiantil',
          subtitulo: String(fd.get('subtitulo') || '').trim(),
          plataformaNombre: String(fd.get('plataformaNombre') || '').trim(),
          plataformaUrl: String(fd.get('plataformaUrl') || '').trim(),
          carpetaRaiz: String(fd.get('carpetaRaiz') || '').trim(),
          colorAcento: color
        });
        closeModal();
      };
    }
  });
}

export function openSubjectModal(data, subjectId, onSave, onDelete) {
  const existing = subjectId ? data.materias.find(m => m.id === subjectId) : null;
  let color = existing ? existing.color : PALETA_MATERIAS[data.materias.length % PALETA_MATERIAS.length];
  let icono = existing ? existing.icono : 'code';

  showModal({
    title: existing ? 'Editar materia' : 'Nueva materia',
    bodyHtml: `
      <form id="subject-form">
        <div class="modal-body">
          <div class="field-row">
            <div class="field">
              <label>Nombre de la materia</label>
              <input class="input" name="nombre" value="${esc(existing ? existing.nombre : '')}" required placeholder="Ej. Desarrollo Web">
            </div>
            <div class="field">
              <label>Codigo o etiqueta</label>
              <input class="input" name="codigo" value="${esc(existing ? existing.codigo : '')}" placeholder="Ej. ISW-401">
            </div>
          </div>
          <div class="field">
            <label>Color de la tarjeta</label>
            <div class="swatches">
              ${PALETA_MATERIAS.map(c => `<button type="button" class="swatch${c.toLowerCase() === color.toLowerCase() ? ' selected' : ''}" data-color="${c}" style="background:${c}"></button>`).join('')}
              <input type="color" id="sub-color-input" value="${esc(color)}" style="width:32px;height:28px;border:0;background:none;cursor:pointer;">
            </div>
          </div>
          <div class="field">
            <label>Icono de la materia</label>
            <div class="icon-grid">
              ${subjectIconKeys().map(k => `<button type="button" class="icon-pick${k === icono ? ' selected' : ''}" data-icon="${k}" title="${esc(subjectIconLabel(k))}">${subjectIconSvg(k)}</button>`).join('')}
            </div>
          </div>
          <div class="field">
            <label>Imagen de portada opcional (URL https://)</label>
            <input class="input" name="imagen" value="${esc(existing ? existing.imagen : '')}" placeholder="Dejalo vacio para usar el patron de circulos">
          </div>
        </div>
        <div class="modal-foot">
          ${existing ? '<button type="button" class="btn danger" id="del-subject">Eliminar materia</button>' : ''}
          <div class="modal-foot-right">
            <button type="button" class="btn" id="cancel-subject">Cancelar</button>
            <button type="submit" class="btn green">${existing ? 'Guardar cambios' : 'Crear materia'}</button>
          </div>
        </div>
      </form>
    `,
    onMount: panel => {
      const form = panel.querySelector('#subject-form');
      const picker = panel.querySelector('#sub-color-input');
      panel.querySelector('#cancel-subject').onclick = closeModal;

      panel.querySelectorAll('.swatch').forEach(btn => {
        btn.onclick = () => {
          color = btn.dataset.color;
          picker.value = color;
          panel.querySelectorAll('.swatch').forEach(b => b.classList.toggle('selected', b === btn));
        };
      });

      picker.oninput = () => {
        color = picker.value;
        panel.querySelectorAll('.swatch').forEach(b => b.classList.remove('selected'));
      };

      panel.querySelectorAll('.icon-pick').forEach(btn => {
        btn.onclick = () => {
          icono = btn.dataset.icon;
          panel.querySelectorAll('.icon-pick').forEach(b => b.classList.toggle('selected', b === btn));
        };
      });

      const delBtn = panel.querySelector('#del-subject');
      if (delBtn && existing) {
        delBtn.onclick = () => {
          if (confirm(`¿Eliminar "${existing.nombre}" y sus tareas asociadas?`)) {
            onDelete(existing.id);
            closeModal();
          }
        };
      }

      form.onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(form);
        onSave({
          id: existing ? existing.id : uid('mat'),
          nombre: String(fd.get('nombre') || '').trim(),
          codigo: String(fd.get('codigo') || '').trim(),
          color,
          icono,
          imagen: String(fd.get('imagen') || '').trim()
        });
        closeModal();
      };
    }
  });
}

export function openGuideModal(data, guideId, onSave, onDelete) {
  const existing = guideId ? data.guias.find(g => g.id === guideId) : null;
  const recursos = existing && Array.isArray(existing.recursos)
    ? existing.recursos.map(r => ({ ...r }))
    : [];

  showModal({
    title: existing ? 'Editar modulo o guia' : 'Nuevo modulo o guia',
    wide: true,
    bodyHtml: `
      <form id="guide-form">
        <div class="modal-body">
          <div class="field-row">
            <div class="field">
              <label>Codigo corto</label>
              <input class="input" name="id" value="${esc(existing ? existing.id : `MOD${data.guias.length + 1}`)}" ${existing ? 'readonly' : 'required'} placeholder="Ej. MOD1">
            </div>
            <div class="field">
              <label>Orden</label>
              <input class="input" type="number" name="orden" value="${existing ? existing.orden : data.guias.length}">
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>Nombre visible</label>
              <input class="input" name="nombre" value="${esc(existing ? existing.nombre : '')}" required placeholder="Ej. Modulo 1 · Fundamentos">
            </div>
            <div class="field">
              <label>Fecha de cierre general (opcional)</label>
              <input class="input" type="date" name="cierre" value="${esc(existing ? existing.cierre : '')}">
            </div>
          </div>
          <div class="field">
            <label>Carpeta local del modulo (opcional)</label>
            <input class="input" name="carpeta" value="${esc(existing ? (existing.carpeta || '') : '')}" placeholder="Ej. C:\\Users\\TuUsuario\\Documents\\Programa\\MOD1">
          </div>
          <div class="field">
            <label>Guias y material de estudio enlazados (solo para consulta)</label>
            <div class="res-editor-list" id="guide-res-list"></div>
            <div class="res-add-grid">
              <input class="input" id="new-res-titulo" placeholder="Titulo (ej. Guia de aprendizaje 1)">
              <select class="select" id="new-res-tipo">
                <option value="guia">Guia</option>
                <option value="material">Material</option>
                <option value="carpeta">Carpeta</option>
              </select>
              <input class="input" id="new-res-ruta" placeholder="Ruta local o URL https://">
              <button type="button" class="btn sm" id="btn-add-res">${uiIconSvg('plus')} Agregar</button>
            </div>
          </div>
        </div>
        <div class="modal-foot">
          ${existing ? '<button type="button" class="btn danger" id="del-guide">Eliminar modulo</button>' : ''}
          <div class="modal-foot-right">
            <button type="button" class="btn" id="cancel-guide">Cancelar</button>
            <button type="submit" class="btn green">${existing ? 'Guardar cambios' : 'Crear modulo'}</button>
          </div>
        </div>
      </form>
    `,
    onMount: panel => {
      const form = panel.querySelector('#guide-form');
      const listEl = panel.querySelector('#guide-res-list');
      panel.querySelector('#cancel-guide').onclick = closeModal;

      function paintResources() {
        if (!recursos.length) {
          listEl.innerHTML = '<span style="font-size:12px;color:var(--text-sec);">Sin guias ni material enlazado en este modulo.</span>';
          return;
        }
        listEl.innerHTML = recursos.map((r, idx) => `
          <div class="res-editor-item">
            <span class="res-tag">${esc(r.tipo || 'material')}</span>
            <div class="res-editor-meta">
              <b>${esc(r.titulo)}</b>
              <span>${esc(r.ruta || r.url || '')}</span>
            </div>
            <button type="button" class="mini-btn danger" data-del-res="${idx}" title="Quitar recurso">${uiIconSvg('close')}</button>
          </div>
        `).join('');
        listEl.querySelectorAll('[data-del-res]').forEach(btn => {
          btn.onclick = () => {
            recursos.splice(Number(btn.dataset.delRes), 1);
            paintResources();
          };
        });
      }

      paintResources();

      panel.querySelector('#btn-add-res').onclick = () => {
        const titEl = panel.querySelector('#new-res-titulo');
        const tipEl = panel.querySelector('#new-res-tipo');
        const rutEl = panel.querySelector('#new-res-ruta');
        const titulo = titEl.value.trim();
        const target = rutEl.value.trim();
        if (!titulo || !target) return;
        const isUrl = /^https?:\/\//i.test(target);
        recursos.push({
          id: uid('rec'),
          titulo,
          tipo: tipEl.value,
          ruta: isUrl ? '' : target,
          url: isUrl ? target : ''
        });
        titEl.value = '';
        rutEl.value = '';
        paintResources();
      };

      const delBtn = panel.querySelector('#del-guide');
      if (delBtn && existing) {
        delBtn.onclick = () => {
          if (confirm(`¿Eliminar "${existing.nombre}" y todas sus tareas?`)) {
            onDelete(existing.id);
            closeModal();
          }
        };
      }

      form.onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(form);
        onSave({
          id: existing ? existing.id : (String(fd.get('id') || '').trim() || uid('MOD')),
          nombre: String(fd.get('nombre') || '').trim(),
          orden: Number(fd.get('orden') || 0),
          cierre: String(fd.get('cierre') || '').trim(),
          carpeta: String(fd.get('carpeta') || '').trim(),
          recursos
        });
        closeModal();
      };
    }
  });
}

export function openTaskModal(data, taskId, defaults, onSave, onDelete) {
  const existing = taskId ? data.evidencias.find(e => e.id === taskId) : null;
  const guides = getSortedGuides(data);
  const defMat = (existing && existing.materiaId) || (defaults && defaults.materiaId) || (data.materias[0] && data.materias[0].id) || '';
  const defGuide = (existing && existing.guiaId) || (defaults && defaults.guiaId) || (guides[0] && guides[0].id) || 'MOD1';
  const defStatus = existing ? existing.estado : ESTADOS.PENDIENTE;

  showModal({
    title: existing ? 'Editar tarjeta de tarea' : 'Nueva tarea o evidencia',
    wide: true,
    bodyHtml: `
      <form id="task-form">
        <div class="modal-body">
          <div class="field">
            <label>Nombre de la tarea o evidencia</label>
            <input class="input" name="nombre" value="${esc(existing ? existing.nombre : '')}" required placeholder="Ej. Taller de arquitectura por capas">
          </div>

          <div class="field-row">
            <div class="field">
              <label>Materia</label>
              <select class="select" name="materiaId">
                ${data.materias.map(m => `<option value="${esc(m.id)}"${m.id === defMat ? ' selected' : ''}>${esc(m.nombre)}</option>`).join('')}
                ${!data.materias.length ? '<option value="__nueva__">+ Crear materia "General"</option>' : ''}
              </select>
            </div>
            <div class="field">
              <label>Modulo o guia</label>
              <select class="select" name="guiaId">
                ${guides.map(g => `<option value="${esc(g.id)}"${g.id === defGuide ? ' selected' : ''}>${esc(g.nombre)}</option>`).join('')}
                <option value="__nuevo__">+ Crear nuevo modulo...</option>
              </select>
            </div>
          </div>

          <div class="field-row hidden" id="inline-guide-row">
            <div class="field">
              <label>Nombre del nuevo modulo</label>
              <input class="input" name="nuevoModuloNombre" placeholder="Ej. Modulo 1 · Introduccion">
            </div>
            <div class="field">
              <label>Codigo corto</label>
              <input class="input" name="nuevoModuloId" placeholder="MOD1">
            </div>
          </div>

          <div class="field-row">
            <div class="field">
              <label>Estado</label>
              <select class="select" name="estado">
                ${[0, 1, 2, 3, 4].map(st => `<option value="${st}"${st === defStatus ? ' selected' : ''}>${esc(ETIQUETA[st])}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label>Calificacion</label>
              <input class="input" name="nota" value="${esc(existing ? existing.nota : '')}" placeholder="A, D, 4.8, 95/100...">
            </div>
          </div>

          <div class="field-row">
            <div class="field">
              <label>Codigo de tarea (opcional)</label>
              <input class="input" name="codigo" value="${esc(existing ? existing.codigo : '')}" placeholder="MOD1-AA1-EV01">
            </div>
            <div class="field">
              <label>Actividad / Subgrupo (opcional)</label>
              <input class="input" name="actividad" value="${esc(existing ? existing.actividad : '')}" placeholder="Actividad 1 · Diseno">
            </div>
          </div>

          <div class="field-row">
            <div class="field">
              <label>Fecha limite / cierre</label>
              <input class="input" type="date" name="vence" value="${esc(existing ? existing.vence : '')}">
            </div>
            <div class="field">
              <label>Fecha de envio</label>
              <input class="input" type="date" name="fechaEnvio" value="${esc(existing ? existing.fechaEnvio : '')}">
            </div>
          </div>

          <div class="field-row">
            <div class="field">
              <label>Docente / Instructor</label>
              <input class="input" name="instructor" value="${esc(existing ? existing.instructor : '')}" placeholder="Nombre del docente">
            </div>
            <div class="field">
              <label>Enlace directo en la plataforma</label>
              <input class="input" name="url" value="${esc(existing ? existing.url : '')}" placeholder="https://...">
            </div>
          </div>

          <div class="field">
            <label>Mi nota personal (se resalta en amarillo)</label>
            <input class="input" name="notaLocal" value="${esc(existing ? existing.notaLocal : '')}" placeholder="Recordatorio rapido para esta tarjeta">
          </div>

          <div class="field">
            <label>Retroalimentacion del docente</label>
            <textarea class="textarea" name="comentario" placeholder="Comentarios de revision o entrega">${esc(existing ? existing.comentario : '')}</textarea>
          </div>
        </div>
        <div class="modal-foot">
          ${existing ? '<button type="button" class="btn danger" id="del-task">Eliminar tarea</button>' : ''}
          <div class="modal-foot-right">
            <button type="button" class="btn" id="cancel-task">Cancelar</button>
            <button type="submit" class="btn green">${existing ? 'Guardar cambios' : 'Crear tarea'}</button>
          </div>
        </div>
      </form>
    `,
    onMount: panel => {
      const form = panel.querySelector('#task-form');
      const guideSelect = form.querySelector('[name="guiaId"]');
      const inlineGuideRow = panel.querySelector('#inline-guide-row');

      const syncInlineGuide = () => {
        inlineGuideRow.classList.toggle('hidden', guideSelect.value !== '__nuevo__');
      };
      guideSelect.onchange = syncInlineGuide;
      syncInlineGuide();

      panel.querySelector('#cancel-task').onclick = closeModal;

      const delBtn = panel.querySelector('#del-task');
      if (delBtn && existing) {
        delBtn.onclick = () => {
          if (confirm(`¿Eliminar la tarea "${existing.nombre}"?`)) {
            onDelete(existing.id);
            closeModal();
          }
        };
      }

      form.onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(form);
        const estado = Number(fd.get('estado'));
        let guiaId = String(fd.get('guiaId') || '');
        let newGuide = null;
        if (guiaId === '__nuevo__') {
          const gName = String(fd.get('nuevoModuloNombre') || '').trim() || `Modulo ${data.guias.length + 1}`;
          guiaId = String(fd.get('nuevoModuloId') || '').trim() || `MOD${data.guias.length + 1}`;
          newGuide = { id: guiaId, nombre: gName, orden: data.guias.length, cierre: '' };
        }

        let materiaId = String(fd.get('materiaId') || '');
        let newSubject = null;
        if (materiaId === '__nueva__' || !materiaId) {
          materiaId = uid('mat');
          newSubject = {
            id: materiaId,
            nombre: 'Materia general',
            codigo: '',
            color: PALETA_MATERIAS[0],
            icono: 'book',
            imagen: ''
          };
        }

        const task = {
          id: existing ? existing.id : uid('ev'),
          materiaId,
          guiaId,
          actividad: String(fd.get('actividad') || '').trim(),
          codigo: String(fd.get('codigo') || '').trim(),
          nombre: String(fd.get('nombre') || '').trim(),
          estado,
          nota: String(fd.get('nota') || '').trim(),
          instructor: String(fd.get('instructor') || '').trim(),
          vence: String(fd.get('vence') || '').trim(),
          fechaEnvio: String(fd.get('fechaEnvio') || '').trim(),
          fechaLocal: estado === ESTADOS.POR_SUBIR ? ((existing && existing.fechaLocal) || todayIso()) : '',
          comentario: String(fd.get('comentario') || '').trim(),
          notaLocal: String(fd.get('notaLocal') || '').trim(),
          url: String(fd.get('url') || '').trim()
        };

        onSave(task, { newGuide, newSubject });
        closeModal();
      };
    }
  });
}

export function openJsonModal(data, onApplyData, onLoadDemo, onDownloadJson) {
  const serialized = JSON.stringify(data, null, 2);

  showModal({
    title: 'Importar o exportar datos (JSON)',
    wide: true,
    bodyHtml: `
      <div class="modal-body">
        <p style="font-size:13px;color:var(--text-sec);">
          Pega aqui el JSON que genero tu agente IA, carga un archivo .json desde tu equipo o descarga una copia de respaldo.
        </p>
        <div class="field">
          <label>Contenido JSON del tablero</label>
          <textarea class="textarea mono" id="json-editor">${esc(serialized)}</textarea>
        </div>
        <div id="json-feedback"></div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <label class="btn sm" style="cursor:pointer;">
            ${uiIconSvg('upload')} Cargar archivo .json
            <input type="file" id="json-file-input" accept=".json,application/json" style="display:none;">
          </label>
          <button type="button" class="btn sm" id="btn-download-json">${uiIconSvg('download')} Descargar datos.json</button>
          <button type="button" class="btn sm" id="btn-load-demo">Restaurar ejemplo</button>
          <button type="button" class="btn sm danger" id="btn-clear-board">Dejar tablero vacio</button>
        </div>
      </div>
      <div class="modal-foot">
        <div class="modal-foot-right">
          <button type="button" class="btn" id="cancel-json">Cerrar</button>
          <button type="button" class="btn green" id="apply-json">Aplicar JSON al tablero</button>
        </div>
      </div>
    `,
    onMount: panel => {
      const editor = panel.querySelector('#json-editor');
      const feedback = panel.querySelector('#json-feedback');
      panel.querySelector('#cancel-json').onclick = closeModal;

      panel.querySelector('#btn-download-json').onclick = () => onDownloadJson();

      panel.querySelector('#btn-load-demo').onclick = () => {
        onLoadDemo();
        closeModal();
      };

      panel.querySelector('#btn-clear-board').onclick = () => {
        if (confirm('¿Vaciar materias, modulos y tareas actuales?')) {
          onApplyData(createEmptyData());
          closeModal();
        }
      };

      panel.querySelector('#json-file-input').onchange = e => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          editor.value = String(reader.result || '');
          feedback.innerHTML = `<div class="info-box">Archivo "${esc(file.name)}" cargado. Pulsa "Aplicar JSON al tablero".</div>`;
        };
        reader.readAsText(file);
      };

      panel.querySelector('#apply-json').onclick = () => {
        let parsed;
        try {
          parsed = JSON.parse(editor.value);
        } catch (err) {
          feedback.innerHTML = `<div class="warn-box">El texto no es un JSON valido: ${esc(err.message)}</div>`;
          return;
        }
        const res = normalizeData(parsed);
        if (res.error) {
          feedback.innerHTML = `<div class="warn-box">${esc(res.error)}</div>`;
          return;
        }
        onApplyData(res.data);
        closeModal();
      };
    }
  });
}
