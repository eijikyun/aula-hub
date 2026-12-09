import { createEmptyData, normalizeData } from '../data/schema.js';
import { buildAgentPrompt } from '../utils/prompt.js';
import { statusCircleHtml, uiIconSvg } from '../utils/icons.js';
import { closeModal, showModal } from './modals.js';
import { esc } from './sidebar.js';

const PRESETS = [
  { nombre: 'Moodle / Zajuna', url: 'https://zajuna.sena.edu.co' },
  { nombre: 'Canvas LMS', url: 'https://canvas.instructure.com' },
  { nombre: 'Blackboard', url: 'https://blackboard.com' },
  { nombre: 'Q10 Academico', url: 'https://www.q10.com' },
  { nombre: 'Google Classroom', url: 'https://classroom.google.com' }
];

export function openOnboardingTour(context, callbacks, { isFirstRun = false } = {}) {
  let step = 1;
  let plataformaUrl = context.data.plataformaUrl || '';
  let plataformaNombre = context.data.plataformaNombre || 'Moodle / Campus Virtual';
  let programa = context.data.titulo || '';
  let snapshot = context.lastSnapshot || null;
  let includeSnapshot = Boolean(snapshot && snapshot.text);
  let pastedJson = '';

  const isDesktop = Boolean(window.aulaDesktop && window.aulaDesktop.isDesktop);
  const dataPath = context.desktopInfo && context.desktopInfo.dataPath ? context.desktopInfo.dataPath : '';

  function render() {
    const stepPills = [1, 2, 3, 4]
      .map(n => `<div class="tour-step-pill${n === step ? ' active' : n < step ? ' done' : ''}" data-goto-step="${n}" title="Paso ${n}"></div>`)
      .join('');

    let bodyHtml = '';
    let footHtml = '';

    if (step === 1) {
      bodyHtml = `
        <div class="tour-steps">${stepPills}</div>
        <div class="modal-body">
          <div class="tour-hero-quote">¿Tienes una plataforma estudiantil? Deja que tu agente saque todo lo importante.</div>
          <p class="tour-lead">
            En lugar de entrar pagina por pagina buscando fechas y notas, abres tu campus, inicias sesion con tu usuario y contrasena directamente alli, y tu agente IA acomoda tus materias, modulos y tareas en tarjetas editables como las tuyas.
          </p>

          <div class="tour-preview-box">
            <div style="background:var(--card);border:1px solid var(--card-border);border-radius:12px;padding:12px;border-top:5px solid #2f7de1;">
              <div style="font-size:13.5px;font-weight:600;color:#93beff;">Desarrollo Web Frontend</div>
              <div style="font-size:12px;color:var(--text-sec);margin:4px 0 10px;">4 evidencias · Modulo 2</div>
              <div class="pills-row">
                <span class="pill e2">1 por subir</span>
                <span class="pill e4">3 aprobadas</span>
              </div>
            </div>
            <div style="background:var(--card);border:1px solid var(--card-border);border-radius:12px;padding:12px;display:flex;align-items:center;gap:12px;">
              ${statusCircleHtml(2)}
              <div style="min-width:0;flex:1;">
                <div style="font-size:13px;font-weight:600;">Consumo de API REST</div>
                <div style="font-size:11.5px;color:var(--text-sec);">MOD2-AA2-EV01 · Vence 14/12</div>
                <div style="font-size:11.5px;color:var(--note);margin-top:2px;">Cada tarjeta es 100% editable</div>
              </div>
            </div>
          </div>

          <div class="info-box">
            Todo queda guardado localmente en tu equipo. Sin material de estudio pesado y sin almacenar contrasenas en ningun archivo.
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn" id="tour-skip">Saltar</button>
          <div class="modal-foot-right">
            <button type="button" class="btn green" id="tour-next">Empezar recorrido</button>
          </div>
        </div>
      `;
    } else if (step === 2) {
      const pState = context.platformState || { open: false, url: '', title: '' };
      bodyHtml = `
        <div class="tour-steps">${stepPills}</div>
        <div class="modal-body">
          <div>
            <h3 style="font-size:16px;margin-bottom:4px;">1. Abre tu plataforma e inicia sesion</h3>
            <p style="font-size:13px;color:var(--text-sec);">
              Escribe la direccion de tu campus o elige una de referencia. Tu usuario y contrasena se ingresan unicamente en tu plataforma oficial.
            </p>
          </div>

          <div class="chips-row">
            ${PRESETS.map(p => `<button type="button" class="chip" data-preset-url="${esc(p.url)}" data-preset-name="${esc(p.nombre)}">${esc(p.nombre)}</button>`).join('')}
          </div>

          <div class="field-row">
            <div class="field">
              <label>URL de tu plataforma</label>
              <input class="input" id="tour-url" value="${esc(plataformaUrl)}" placeholder="https://campus.tuinstitucion.edu">
            </div>
            <div class="field">
              <label>Nombre de la plataforma</label>
              <input class="input" id="tour-pname" value="${esc(plataformaNombre)}" placeholder="Moodle / Canvas / Zajuna">
            </div>
          </div>

          <div class="field">
            <label>Nombre de tu carrera o curso (opcional)</label>
            <input class="input" id="tour-prog" value="${esc(programa)}" placeholder="Ej. Analisis y Desarrollo de Software">
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <button type="button" class="btn green" id="tour-open-platform">
              ${uiIconSvg('external')} Abrir mi plataforma
            </button>
            ${isDesktop && pState.open ? `
              <button type="button" class="btn accent" id="tour-capture">
                ${uiIconSvg('sparkles')} Capturar vista actual para el agente
              </button>
              <button type="button" class="btn" id="tour-focus-platform">Traer ventana al frente</button>
            ` : ''}
          </div>

          ${isDesktop ? `
            <div class="platform-live-bar">
              <span>${pState.open ? `Ventana abierta en: ${esc(pState.title || pState.url)}` : 'Al pulsar "Abrir mi plataforma" se abrira una ventana segura dentro de AulaHub para que inicies sesion.'}</span>
              ${snapshot ? `<span style="color:#8be278;font-weight:600;">Vista capturada (${snapshot.links.length} enlaces)</span>` : ''}
            </div>
          ` : `
            <div class="info-box">
              En modo web, tu plataforma se abre en otra pestana del navegador. Cuando inicies sesion, pasa al siguiente paso para copiar el prompt de tu agente.
            </div>
          `}
        </div>
        <div class="modal-foot">
          <button type="button" class="btn" id="tour-prev">Atras</button>
          <div class="modal-foot-right">
            <button type="button" class="btn green" id="tour-next">Siguiente: Prompt para el agente</button>
          </div>
        </div>
      `;
    } else if (step === 3) {
      const promptText = buildAgentPrompt({
        plataformaUrl,
        plataformaNombre,
        programa,
        dataPath,
        snapshot,
        includeSnapshot
      });

      bodyHtml = `
        <div class="tour-steps">${stepPills}</div>
        <div class="modal-body">
          <div>
            <h3 style="font-size:16px;margin-bottom:4px;">2. Dale este prompt a tu agente IA</h3>
            <p style="font-size:13px;color:var(--text-sec);">
              Copialo y pegalo en Claude Code, Antigravity, Cursor, Codex, ChatGPT o Gemini. El agente organizara todas tus materias, modulos y tareas en tarjetas sin material de estudio extra.
            </p>
          </div>

          ${snapshot && snapshot.text ? `
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;cursor:pointer;">
              <input type="checkbox" id="tour-include-snap"${includeSnapshot ? ' checked' : ''}>
              Incluir en el prompt el contenido capturado de tu plataforma (${esc(snapshot.title || snapshot.url)})
            </label>
          ` : ''}

          ${dataPath ? `
            <div class="path-line">
              <span>Archivo local de AulaHub: ${esc(dataPath)}</span>
              <button type="button" class="btn sm" id="tour-copy-path">${uiIconSvg('copy')} Copiar ruta</button>
            </div>
          ` : ''}

          <div class="prompt-box" id="tour-prompt-box">${esc(promptText)}</div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn green" id="tour-copy-prompt">${uiIconSvg('copy')} Copiar prompt completo</button>
            <button type="button" class="btn" id="tour-download-template">${uiIconSvg('download')} Descargar plantilla JSON</button>
            ${isDesktop ? `<button type="button" class="btn" id="tour-open-folder">${uiIconSvg('folder')} Abrir carpeta de datos</button>` : ''}
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn" id="tour-prev">Atras</button>
          <div class="modal-foot-right">
            <button type="button" class="btn green" id="tour-next">Siguiente: Importar tarjetas</button>
          </div>
        </div>
      `;
    } else {
      let validationHtml = '';
      if (pastedJson.trim()) {
        try {
          const parsed = JSON.parse(pastedJson);
          const check = normalizeData(parsed);
          if (check.error) {
            validationHtml = `<div class="warn-box">${esc(check.error)}</div>`;
          } else {
            validationHtml = `<div class="info-box">Listo para importar: ${check.stats.materias} materias, ${check.stats.guias} modulos y ${check.stats.evidencias} tarjetas de tarea.</div>`;
          }
        } catch (err) {
          validationHtml = `<div class="warn-box">JSON incompleto o invalido: ${esc(err.message)}</div>`;
        }
      }

      bodyHtml = `
        <div class="tour-steps">${stepPills}</div>
        <div class="modal-body">
          <div>
            <h3 style="font-size:16px;margin-bottom:4px;">3. Carga el resultado en tu tablero</h3>
            <p style="font-size:13px;color:var(--text-sec);">
              ${isDesktop
                ? 'Si tu agente guardo los datos directamente en datos.json, el tablero se actualiza solo. Tambien puedes pegar aqui el JSON o cargar un archivo.'
                : 'Pega aqui el bloque JSON que te devolvio tu agente o selecciona el archivo .json descargado.'}
            </p>
          </div>

          <div class="field">
            <label>Pega el JSON generado por tu agente</label>
            <textarea class="textarea mono" id="tour-json-input" placeholder='{"version":1,"titulo":"...","guias":[...],"materias":[...],"evidencias":[...]}'>${esc(pastedJson)}</textarea>
          </div>

          <div id="tour-json-status">${validationHtml}</div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <label class="btn sm" style="cursor:pointer;">
              ${uiIconSvg('upload')} Cargar archivo .json
              <input type="file" id="tour-file-input" accept=".json,application/json" style="display:none;">
            </label>
            <button type="button" class="btn sm" id="tour-start-empty">Empezar con tablero en blanco</button>
          </div>
        </div>
        <div class="modal-foot">
          <button type="button" class="btn" id="tour-prev">Atras</button>
          <div class="modal-foot-right">
            <button type="button" class="btn" id="tour-finish-demo">Seguir con ejemplo</button>
            <button type="button" class="btn green" id="tour-apply-json">Aplicar tarjetas al tablero</button>
          </div>
        </div>
      `;
    }

    showModal({
      title: `Recorrido inicial · Paso ${step} de 4`,
      wide: true,
      closable: !isFirstRun,
      closeOnBackdrop: false,
      bodyHtml,
      footHtml,
      onMount: panel => {
        panel.querySelectorAll('[data-goto-step]').forEach(el => {
          el.onclick = () => {
            syncFields(panel);
            step = Number(el.dataset.gotoStep);
            render();
          };
        });

        const prevBtn = panel.querySelector('#tour-prev');
        if (prevBtn) {
          prevBtn.onclick = () => {
            syncFields(panel);
            step = Math.max(1, step - 1);
            render();
          };
        }

        const nextBtn = panel.querySelector('#tour-next');
        if (nextBtn) {
          nextBtn.onclick = () => {
            syncFields(panel);
            step = Math.min(4, step + 1);
            render();
          };
        }

        const skipBtn = panel.querySelector('#tour-skip');
        if (skipBtn) {
          skipBtn.onclick = () => {
            callbacks.onMarkTourDone();
            closeModal();
          };
        }

        panel.querySelectorAll('[data-preset-url]').forEach(btn => {
          btn.onclick = () => {
            plataformaUrl = btn.dataset.presetUrl;
            plataformaNombre = btn.dataset.presetName;
            render();
          };
        });

        const openPlatBtn = panel.querySelector('#tour-open-platform');
        if (openPlatBtn) {
          openPlatBtn.onclick = async () => {
            syncFields(panel);
            const target = (plataformaUrl || '').trim();
            if (!/^https?:\/\//i.test(target)) {
              callbacks.onToast('Escribe primero una URL valida que empiece por https://');
              return;
            }
            callbacks.onSavePlatformMeta({ plataformaUrl: target, plataformaNombre, titulo: programa });
            if (isDesktop) {
              const res = await window.aulaDesktop.openPlatform(target);
              if (res && !res.ok) callbacks.onToast(res.error || 'No se pudo abrir la URL');
              else render();
            } else {
              window.open(target, '_blank', 'noopener');
            }
          };
        }

        const focusBtn = panel.querySelector('#tour-focus-platform');
        if (focusBtn && isDesktop) {
          focusBtn.onclick = () => window.aulaDesktop.focusPlatform();
        }

        const captureBtn = panel.querySelector('#tour-capture');
        if (captureBtn && isDesktop) {
          captureBtn.onclick = async () => {
            const res = await window.aulaDesktop.capturePlatform();
            if (!res || !res.ok) {
              callbacks.onToast((res && res.error) || 'No pude capturar la pagina');
              return;
            }
            snapshot = res;
            includeSnapshot = true;
            callbacks.onSaveSnapshot(res);
            callbacks.onToast('Vista capturada para incluir en el prompt');
            render();
          };
        }

        const incSnap = panel.querySelector('#tour-include-snap');
        if (incSnap) {
          incSnap.onchange = () => {
            includeSnapshot = incSnap.checked;
            render();
          };
        }

        const copyPathBtn = panel.querySelector('#tour-copy-path');
        if (copyPathBtn) {
          copyPathBtn.onclick = () => copyText(dataPath, 'Ruta copiada al portapapeles', callbacks.onToast);
        }

        const copyPromptBtn = panel.querySelector('#tour-copy-prompt');
        if (copyPromptBtn) {
          copyPromptBtn.onclick = () => {
            const txt = panel.querySelector('#tour-prompt-box').textContent;
            copyText(txt, 'Prompt copiado. Pegalo en tu agente IA.', callbacks.onToast);
          };
        }

        const dlTplBtn = panel.querySelector('#tour-download-template');
        if (dlTplBtn) {
          dlTplBtn.onclick = () => callbacks.onDownloadTemplate();
        }

        const openFolderBtn = panel.querySelector('#tour-open-folder');
        if (openFolderBtn && isDesktop) {
          openFolderBtn.onclick = () => window.aulaDesktop.openDataFolder();
        }

        const jsonInput = panel.querySelector('#tour-json-input');
        if (jsonInput) {
          jsonInput.oninput = () => {
            pastedJson = jsonInput.value;
            const statusEl = panel.querySelector('#tour-json-status');
            if (!pastedJson.trim()) {
              statusEl.innerHTML = '';
              return;
            }
            try {
              const res = normalizeData(JSON.parse(pastedJson));
              statusEl.innerHTML = res.error
                ? `<div class="warn-box">${esc(res.error)}</div>`
                : `<div class="info-box">Listo para importar: ${res.stats.materias} materias, ${res.stats.guias} modulos y ${res.stats.evidencias} tarjetas de tarea.</div>`;
            } catch (err) {
              statusEl.innerHTML = `<div class="warn-box">JSON incompleto o invalido: ${esc(err.message)}</div>`;
            }
          };
        }

        const fileInput = panel.querySelector('#tour-file-input');
        if (fileInput) {
          fileInput.onchange = e => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              pastedJson = String(reader.result || '');
              render();
            };
            reader.readAsText(file);
          };
        }

        const startEmptyBtn = panel.querySelector('#tour-start-empty');
        if (startEmptyBtn) {
          startEmptyBtn.onclick = () => {
            const empty = createEmptyData();
            empty.plataformaUrl = plataformaUrl;
            empty.plataformaNombre = plataformaNombre;
            if (programa) empty.titulo = programa;
            callbacks.onApplyData(empty);
            callbacks.onMarkTourDone();
            closeModal();
          };
        }

        const finishDemoBtn = panel.querySelector('#tour-finish-demo');
        if (finishDemoBtn) {
          finishDemoBtn.onclick = () => {
            callbacks.onMarkTourDone();
            closeModal();
          };
        }

        const applyJsonBtn = panel.querySelector('#tour-apply-json');
        if (applyJsonBtn) {
          applyJsonBtn.onclick = () => {
            syncFields(panel);
            if (!pastedJson.trim()) {
              callbacks.onToast('Pega primero el JSON generado por tu agente.');
              return;
            }
            try {
              const res = normalizeData(JSON.parse(pastedJson));
              if (res.error) {
                callbacks.onToast(res.error);
                return;
              }
              if (plataformaUrl && !res.data.plataformaUrl) res.data.plataformaUrl = plataformaUrl;
              if (plataformaNombre && !res.data.plataformaNombre) res.data.plataformaNombre = plataformaNombre;
              callbacks.onApplyData(res.data);
              callbacks.onMarkTourDone();
              closeModal();
              callbacks.onToast(`Importadas ${res.stats.materias} materias y ${res.stats.evidencias} tarjetas.`);
            } catch (err) {
              callbacks.onToast('El texto no es un JSON valido.');
            }
          };
        }
      }
    });
  }

  function syncFields(panel) {
    const u = panel.querySelector('#tour-url');
    const n = panel.querySelector('#tour-pname');
    const p = panel.querySelector('#tour-prog');
    const j = panel.querySelector('#tour-json-input');
    if (u) plataformaUrl = u.value.trim();
    if (n) plataformaNombre = n.value.trim();
    if (p) programa = p.value.trim();
    if (j) pastedJson = j.value;
  }

  render();
}

function copyText(text, okMsg, toast) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => toast(okMsg))
      .catch(() => fallbackCopy(text, okMsg, toast));
  } else {
    fallbackCopy(text, okMsg, toast);
  }
}

function fallbackCopy(text, okMsg, toast) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    toast(okMsg);
  } catch {
    toast('Selecciona el texto manualmente y pulsa Ctrl+C.');
  }
  ta.remove();
}
