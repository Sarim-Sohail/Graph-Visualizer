import './styles.css';
import { ALGO_BY_ID, ALGORITHMS, runAlgorithm } from './algorithms';
import { attachCanvasController, EditorTool } from './canvas/controller';
import { Camera, CanvasTheme, fitGraphToViewport, renderGraphCanvas } from './canvas/renderer';
import { parseGraphText, serializeGraphJson } from './graph/netsimParser';
import { buildCityGridPreset, generateRandomGraph, PRESETS } from './graph/presets';
import { AlgoId, AlgoResult, AlgoStep, Graph, GraphEdge, makeEdgeId } from './graph/types';

type ViewMode = 'single' | 'race';

interface AppState {
  mode: ViewMode;
  theme: CanvasTheme;
  presetId: string;
  graph: Graph;
  algoId: AlgoId;
  raceLeftAlgo: AlgoId;
  raceRightAlgo: AlgoId;
  tool: EditorTool;
  stepIndex: number;
  playing: boolean;
  speed: number;
  singleResult: AlgoResult;
  leftResult: AlgoResult;
  rightResult: AlgoResult;
  camera: Camera;
  hoveredNodeId: number | null;
  hoveredEdgeId: string | null;
  draftEdge: { fromId: number; toX: number; toY: number } | null;
  editingEdge: GraphEdge | null;
}

const initialGraph = buildCityGridPreset();
const savedTheme = ((): CanvasTheme => {
  try {
    return localStorage.getItem('gv-theme') === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
})();

const state: AppState = {
  mode: 'single',
  theme: savedTheme,
  presetId: 'city-grid',
  graph: initialGraph,
  algoId: 'astar',
  raceLeftAlgo: 'dijkstra',
  raceRightAlgo: 'astar',
  tool: 'select',
  stepIndex: 0,
  playing: false,
  speed: 2,
  singleResult: runAlgorithm('astar', initialGraph),
  leftResult: runAlgorithm('dijkstra', initialGraph),
  rightResult: runAlgorithm('astar', initialGraph),
  camera: { tx: 0, ty: 0, scale: 1 },
  hoveredNodeId: null,
  hoveredEdgeId: null,
  draftEdge: null,
  editingEdge: null,
};

const appRoot = document.getElementById('app')!;
appRoot.innerHTML = `
  <div class="shell">
    <header class="topbar">
      <div class="topbar-left">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true"></span>
          <span>Graph Visualizer</span>
        </div>
        <div class="mode-tabs" role="tablist" aria-label="View mode">
          <button id="mode-single" class="active" role="tab">Single</button>
          <button id="mode-race" role="tab">Race</button>
        </div>
      </div>

      <div class="topbar-center">
        <select id="preset-select" class="ghost-select" title="Load graph preset">
          ${PRESETS.map((p) => `<option value="${p.id}">${p.label}</option>`).join('')}
        </select>
        <span class="v-divider"></span>
        <button id="btn-random" class="ghost-btn" title="Generate random Euclidean graph">Random</button>
        <button id="btn-directed" class="ghost-btn" title="Toggle directed vs undirected edges">Undirected</button>
      </div>

      <div class="topbar-right">
        <input id="file-input" type="file" accept=".txt,.json,.csv" hidden />
        <button id="btn-import" class="ghost-btn" title="Import NETSIM .txt, JSON, or edge list">Import</button>
        <button id="btn-export" class="ghost-btn" title="Export graph as JSON">Export</button>
        <span class="v-divider"></span>
        <button id="btn-theme" class="ghost-btn icon-only" title="Toggle dark / light theme" aria-label="Toggle theme"></button>
      </div>
    </header>

    <main class="workspace">
      <aside class="tool-rail" aria-label="Canvas tools">
        <button class="tool-btn active" data-tool="select" title="Select / Drag / Click edge to edit weight (1)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M5 3l14 9-6.5 1.5L9 20z"/>
          </svg>
        </button>
        <button class="tool-btn" data-tool="add-node" title="Add node (2)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <circle cx="12" cy="12" r="8"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
        </button>
        <button class="tool-btn" data-tool="add-edge" title="Drag between nodes to connect (3)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <circle cx="5" cy="19" r="3"/><circle cx="19" cy="5" r="3"/><line x1="7.2" y1="16.8" x2="16.8" y2="7.2"/>
          </svg>
        </button>
        <button class="tool-btn" data-tool="set-source" title="Set source S (4)">
          <span style="font-family:var(--font-mono);font-weight:600;font-size:12px;">S</span>
        </button>
        <button class="tool-btn" data-tool="set-target" title="Set target T (5)">
          <span style="font-family:var(--font-mono);font-weight:600;font-size:12px;">T</span>
        </button>
        <button class="tool-btn" data-tool="erase" title="Erase node or edge (6) / Right-click">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>
          </svg>
        </button>
        <div class="tool-sep"></div>
        <button id="btn-fit" class="tool-btn" title="Fit to view (F)">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>
          </svg>
        </button>
        <button id="btn-clear" class="tool-btn" title="Clear graph">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </aside>

      <section id="stage" class="stage">
        <div id="pane-left" class="canvas-pane">
          <div class="pane-bar" id="bar-left"></div>
          <div class="canvas-wrap">
            <canvas id="canvas-left"></canvas>
            <div class="canvas-meta" id="meta-left"></div>
          </div>
        </div>
        <div id="pane-right" class="canvas-pane" style="display:none">
          <div class="pane-bar" id="bar-right"></div>
          <div class="canvas-wrap">
            <canvas id="canvas-right"></canvas>
          </div>
        </div>
        <div class="drop-hint">Drop NETSIM .txt, JSON, or edge-list file to load</div>
      </section>

      <aside id="inspector" class="inspector"></aside>
    </main>

    <footer class="playback">
      <div class="playback-controls">
        <button id="btn-start" class="icon-btn" title="Reset (Home)">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
        </button>
        <button id="btn-prev" class="icon-btn" title="Previous step (Left)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M15.4 7.4L14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>
        </button>
        <button id="btn-play" class="icon-btn primary" title="Play / Pause (Space)">
          <svg id="play-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        </button>
        <button id="btn-next" class="icon-btn" title="Next step (Right)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.6 7.4 13.2 12l-4.6 4.6L10 18l6-6z"/></svg>
        </button>
        <button id="btn-end" class="icon-btn" title="End (End)">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
        </button>
      </div>

      <div class="scrubber-wrap">
        <input id="scrubber" type="range" min="0" max="1" value="0" aria-label="Algorithm timeline" />
        <span id="step-counter" class="step-counter">1 / 1</span>
      </div>

      <div class="speed-wrap">
        <select id="speed-select" class="ghost-select" aria-label="Playback speed">
          <option value="0.5">0.5x</option>
          <option value="1">1x</option>
          <option value="2" selected>2x</option>
          <option value="4">4x</option>
          <option value="8">8x</option>
        </select>
      </div>
    </footer>
  </div>

  <div id="toast" class="toast"></div>

  <div id="weight-modal" class="modal-backdrop">
    <form id="weight-form" class="modal">
      <h3 id="weight-modal-title">Edit Edge Weight</h3>
      <p>Supports decimals and negative weights (use Bellman-Ford or Floyd-Warshall for negative edges).</p>
      <input id="weight-input" type="number" step="any" required />
      <div class="modal-actions">
        <button type="button" id="weight-cancel" class="ghost-btn">Cancel</button>
        <button type="submit" class="btn-primary">Save</button>
      </div>
    </form>
  </div>
`;

const stageEl = document.getElementById('stage')!;
const paneLeft = document.getElementById('pane-left')!;
const paneRight = document.getElementById('pane-right')!;
const canvasLeft = document.getElementById('canvas-left') as HTMLCanvasElement;
const canvasRight = document.getElementById('canvas-right') as HTMLCanvasElement;
const barLeft = document.getElementById('bar-left')!;
const barRight = document.getElementById('bar-right')!;
const metaLeft = document.getElementById('meta-left')!;
const inspectorEl = document.getElementById('inspector')!;
const scrubberEl = document.getElementById('scrubber') as HTMLInputElement;
const stepCounterEl = document.getElementById('step-counter')!;
const playBtn = document.getElementById('btn-play')!;
const playIcon = document.getElementById('play-icon')!;
const presetSelect = document.getElementById('preset-select') as HTMLSelectElement;
const directedBtn = document.getElementById('btn-directed')!;
const themeBtn = document.getElementById('btn-theme')!;
const speedSelect = document.getElementById('speed-select') as HTMLSelectElement;
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const toastEl = document.getElementById('toast')!;
const weightModal = document.getElementById('weight-modal')!;
const weightForm = document.getElementById('weight-form') as HTMLFormElement;
const weightInput = document.getElementById('weight-input') as HTMLInputElement;
const weightModalTitle = document.getElementById('weight-modal-title')!;

let toastTimer: number | null = null;
function showToast(msg: string): void {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('visible'), 2200);
}

function maxStepIndex(): number {
  if (state.mode === 'single') {
    return Math.max(0, state.singleResult.steps.length - 1);
  }
  return Math.max(
    0,
    Math.max(state.leftResult.steps.length, state.rightResult.steps.length) - 1,
  );
}

function stepAt(res: AlgoResult, idx: number): AlgoStep | null {
  if (res.steps.length === 0) return null;
  return res.steps[Math.min(idx, res.steps.length - 1)];
}

function recompute(jumpToEnd = false): void {
  state.singleResult = runAlgorithm(state.algoId, state.graph);
  state.leftResult = runAlgorithm(state.raceLeftAlgo, state.graph);
  state.rightResult = runAlgorithm(state.raceRightAlgo, state.graph);
  const maxIdx = maxStepIndex();
  state.stepIndex = jumpToEnd ? maxIdx : Math.min(state.stepIndex, maxIdx);
  if (jumpToEnd) setPlaying(false);
  updateUI();
}

function fitCamera(): void {
  const rect = canvasLeft.getBoundingClientRect();
  state.camera = fitGraphToViewport(state.graph, rect.width || 900, rect.height || 580, 56);
  redrawCanvases();
}

function applyTheme(theme: CanvasTheme): void {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem('gv-theme', theme);
  } catch {
    // ignore storage failures
  }
  themeBtn.innerHTML =
    theme === 'dark'
      ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
      : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  redrawCanvases();
}

function redrawCanvases(): void {
  if (state.mode === 'single') {
    renderGraphCanvas(canvasLeft, {
      graph: state.graph,
      step: stepAt(state.singleResult, state.stepIndex),
      algoId: state.algoId,
      camera: state.camera,
      theme: state.theme,
      hoveredNodeId: state.hoveredNodeId,
      hoveredEdgeId: state.hoveredEdgeId,
      draftEdge: state.draftEdge,
    });
  } else {
    renderGraphCanvas(canvasLeft, {
      graph: state.graph,
      step: stepAt(state.leftResult, state.stepIndex),
      algoId: state.raceLeftAlgo,
      camera: state.camera,
      theme: state.theme,
      hoveredNodeId: state.hoveredNodeId,
      hoveredEdgeId: state.hoveredEdgeId,
      draftEdge: state.draftEdge,
      compact: true,
    });
    renderGraphCanvas(canvasRight, {
      graph: state.graph,
      step: stepAt(state.rightResult, state.stepIndex),
      algoId: state.raceRightAlgo,
      camera: state.camera,
      theme: state.theme,
      hoveredNodeId: state.hoveredNodeId,
      hoveredEdgeId: state.hoveredEdgeId,
      draftEdge: state.draftEdge,
      compact: true,
    });
  }
}

function algoOptionsHtml(selected: AlgoId): string {
  const groups: { label: string; cat: string }[] = [
    { label: 'Shortest Path', cat: 'shortest-path' },
    { label: 'Traversal', cat: 'traversal' },
    { label: 'Minimum Spanning Tree', cat: 'mst' },
    { label: 'Network Analysis', cat: 'analysis' },
  ];
  return groups
    .map(
      (g) =>
        `<optgroup label="${g.label}">${ALGORITHMS.filter((a) => a.category === g.cat)
          .map(
            (a) =>
              `<option value="${a.id}" ${a.id === selected ? 'selected' : ''}>${a.name}</option>`,
          )
          .join('')}</optgroup>`,
    )
    .join('');
}

function updateCanvasChrome(): void {
  if (state.mode === 'single') {
    metaLeft.style.display = 'flex';
    metaLeft.innerHTML = `
      <div class="legend-row">
        <span class="legend-item"><span class="dot" style="background:var(--accent)"></span>Active</span>
        <span class="legend-item"><span class="dot" style="background:var(--blue)"></span>Visited</span>
        <span class="legend-item"><span class="dot" style="background:#e8b339"></span>Frontier</span>
        <span class="legend-item"><span class="dot" style="background:var(--ok)"></span>Path / MST</span>
        <span class="legend-item"><span class="dot" style="background:var(--danger)"></span>Rejected</span>
      </div>
      <span style="font-family:var(--font-mono)">${state.graph.nodes.length}V &middot; ${state.graph.edges.length}E</span>
    `;
  } else {
    metaLeft.style.display = 'none';
    const lStep = stepAt(state.leftResult, state.stepIndex);
    const rStep = stepAt(state.rightResult, state.stepIndex);
    const lCost = state.leftResult.negativeCycle && state.stepIndex >= state.leftResult.steps.length - 1
      ? 'Neg cycle'
      : (lStep?.metrics.totalCost ?? '-');
    const rCost = state.rightResult.negativeCycle && state.stepIndex >= state.rightResult.steps.length - 1
      ? 'Neg cycle'
      : (rStep?.metrics.totalCost ?? '-');

    barLeft.innerHTML = `
      <div class="pane-bar-left">
        <span class="pane-dot"></span>
        <select id="race-left-select" class="ghost-select" style="font-weight:600;">
          ${algoOptionsHtml(state.raceLeftAlgo)}
        </select>
      </div>
      <div class="pane-bar-stats">
        <span>Visited <strong>${lStep?.metrics.visitedCount ?? 0}</strong></span>
        <span>Cost <strong>${lCost}</strong></span>
        <span>${Math.min(state.stepIndex + 1, state.leftResult.steps.length)}/${state.leftResult.steps.length}</span>
      </div>
    `;

    barRight.innerHTML = `
      <div class="pane-bar-left">
        <span class="pane-dot right"></span>
        <select id="race-right-select" class="ghost-select" style="font-weight:600;">
          ${algoOptionsHtml(state.raceRightAlgo)}
        </select>
      </div>
      <div class="pane-bar-stats">
        <span>Visited <strong>${rStep?.metrics.visitedCount ?? 0}</strong></span>
        <span>Cost <strong>${rCost}</strong></span>
        <span>${Math.min(state.stepIndex + 1, state.rightResult.steps.length)}/${state.rightResult.steps.length}</span>
      </div>
    `;

    document.getElementById('race-left-select')?.addEventListener('change', (e) => {
      state.raceLeftAlgo = (e.target as HTMLSelectElement).value as AlgoId;
      state.stepIndex = 0;
      recompute(false);
    });
    document.getElementById('race-right-select')?.addEventListener('change', (e) => {
      state.raceRightAlgo = (e.target as HTMLSelectElement).value as AlgoId;
      state.stepIndex = 0;
      recompute(false);
    });
  }
}

function updateInspector(): void {
  const labels = new Map(state.graph.nodes.map((n) => [n.id, n.label]));

  if (state.mode === 'single') {
    const meta = ALGO_BY_ID[state.algoId];
    const step = stepAt(state.singleResult, state.stepIndex);
    const totalLabel =
      state.algoId === 'clustering'
        ? 'Avg C'
        : meta.category === 'mst'
          ? 'MST Weight'
          : state.algoId === 'bfs' || state.algoId === 'dfs'
            ? 'Hops'
            : 'Path Cost';
    const relaxLabel =
      meta.category === 'mst'
        ? 'Tree Edges'
        : state.algoId === 'clustering'
          ? 'Triangles'
          : 'Relaxations';

    let detailBlockHtml = '';
    if (step?.matrix && step.matrix.nodeIds.length <= 14) {
      const ids = step.matrix.nodeIds;
      detailBlockHtml = `
        <div class="insp-block">
          <div class="insp-heading"><span>Distance Matrix</span></div>
          <div class="matrix-wrap">
            <table class="matrix-table">
              <thead>
                <tr><th></th>${ids.map((id) => `<th>${labels.get(id)}</th>`).join('')}</tr>
              </thead>
              <tbody>
                ${ids
                  .map(
                    (rowId, r) =>
                      `<tr><th>${labels.get(rowId)}</th>${step.matrix!.values[r]
                        .map((val, c) => {
                          const isPivot =
                            step.matrix!.pivotK === rowId || step.matrix!.pivotK === ids[c];
                          const text = Number.isFinite(val)
                            ? Number.isInteger(val)
                              ? String(val)
                              : val.toFixed(1)
                            : '∞';
                          return `<td class="${isPivot ? 'pivot' : ''}">${text}</td>`;
                        })
                        .join('')}</tr>`,
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (step?.clustering && Object.keys(step.clustering).length > 0) {
      const entries = Object.entries(step.clustering)
        .map(([id, val]) => ({ id: Number(id), val }))
        .sort((a, b) => b.val - a.val);
      detailBlockHtml = `
        <div class="insp-block">
          <div class="insp-heading"><span>Local Clustering</span><span class="mono-tag">C(v)</span></div>
          <table class="clean-table">
            <tbody>
              ${entries
                .slice(0, 10)
                .map(
                  (e) =>
                    `<tr><td>Node ${labels.get(e.id) ?? e.id}</td><td class="num">${e.val.toFixed(3)}</td></tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (step?.distances && Object.keys(step.distances).length > 0) {
      const entries = Object.entries(step.distances)
        .map(([id, d]) => ({ id: Number(id), d }))
        .filter((e) => Number.isFinite(e.d))
        .sort((a, b) => a.d - b.d);
      detailBlockHtml = `
        <div class="insp-block">
          <div class="insp-heading"><span>${state.algoId === 'dfs' ? 'Visit Order' : 'Distances'}</span></div>
          <table class="clean-table">
            <tbody>
              ${entries
                .slice(0, 9)
                .map(
                  (e) =>
                    `<tr><td>Node ${labels.get(e.id) ?? e.id}</td><td class="num">${
                      Number.isInteger(e.d) ? e.d : e.d.toFixed(2)
                    }</td></tr>`,
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    inspectorEl.innerHTML = `
      <div class="insp-block">
        <div class="insp-heading">
          <span>Algorithm</span>
          <span class="mono-tag">${meta.complexity}</span>
        </div>
        <select id="algo-select" class="algo-picker">
          ${algoOptionsHtml(state.algoId)}
        </select>
        <p class="algo-desc">${meta.summary}</p>
      </div>

      <div class="insp-block">
        <div class="insp-heading">
          <span>Trace</span>
          <span class="mono-tag">${state.stepIndex + 1} / ${Math.max(1, state.singleResult.steps.length)}</span>
        </div>
        <div class="step-trace ${step?.negativeCycleDetected ? 'danger' : ''}">
          <div class="step-trace-title">${step?.title ?? 'Ready'}</div>
          <div class="step-trace-detail">${step?.detail ?? 'Press Space or scrub to step through.'}</div>
        </div>
      </div>

      <div class="insp-block">
        <div class="stat-strip">
          <div class="stat-item">
            <span class="stat-label">Visited</span>
            <span class="stat-num accent">${step?.metrics.visitedCount ?? 0}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">${totalLabel}</span>
            <span class="stat-num ok">${step?.metrics.totalCost ?? '-'}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">${relaxLabel}</span>
            <span class="stat-num">${step?.metrics.relaxations ?? 0}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">Comparisons</span>
            <span class="stat-num">${step?.metrics.comparisons ?? 0}</span>
          </div>
        </div>
      </div>

      ${
        step?.structureItems && step.structureItems.length > 0
          ? `<div class="insp-block">
              <div class="insp-heading"><span>${step.structureLabel ?? 'State'}</span></div>
              <div class="stream-list">
                ${step.structureItems
                  .map((item, i) => `<span class="${i === 0 ? 'head' : ''}">${item}</span>`)
                  .join(' &middot; ')}
              </div>
            </div>`
          : ''
      }

      ${detailBlockHtml}

      <div class="kbd-hint">
        <kbd>Space</kbd> Play &middot; <kbd>&larr;</kbd><kbd>&rarr;</kbd> Step &middot; <kbd>1-6</kbd> Tools &middot; Click edge to edit weight &middot; Right-click to delete
      </div>
    `;

    document.getElementById('algo-select')?.addEventListener('change', (e) => {
      state.algoId = (e.target as HTMLSelectElement).value as AlgoId;
      state.stepIndex = 0;
      recompute(false);
    });
  } else {
    const lMeta = ALGO_BY_ID[state.raceLeftAlgo];
    const rMeta = ALGO_BY_ID[state.raceRightAlgo];
    const lStep = stepAt(state.leftResult, state.stepIndex);
    const rStep = stepAt(state.rightResult, state.stepIndex);
    const lFinal = state.leftResult.steps[state.leftResult.steps.length - 1];
    const rFinal = state.rightResult.steps[state.rightResult.steps.length - 1];

    const hasNegWeights = state.graph.edges.some((e) => e.weight < 0);
    const lInvalid = hasNegWeights && !lMeta.supportsNegativeWeights;
    const rInvalid = hasNegWeights && !rMeta.supportsNegativeWeights;
    const anyNegCycle = state.leftResult.negativeCycle || state.rightResult.negativeCycle;

    const lStepsTotal = state.leftResult.steps.length;
    const rStepsTotal = state.rightResult.steps.length;
    const lv = lFinal?.metrics.visitedCount ?? 0;
    const rv = rFinal?.metrics.visitedCount ?? 0;

    let verdict = 'Scrub or press Space to compare both algorithms on the same graph.';
    let verdictWarn = false;

    if (anyNegCycle) {
      verdictWarn = true;
      const detector = state.leftResult.negativeCycle ? lMeta.shortName : rMeta.shortName;
      verdict = `${detector} detected a reachable negative cycle; shortest paths are undefined on this graph.`;
    } else if (lInvalid || rInvalid) {
      verdictWarn = true;
      const invalidName = lInvalid ? lMeta.shortName : rMeta.shortName;
      verdict = `Graph has negative weights; ${invalidName} does not guarantee optimal paths here.`;
    } else if (lFinal && rFinal && lv > 0 && rv > 0 && lv !== rv) {
      const fewerName = rv < lv ? rMeta.shortName : lMeta.shortName;
      const moreName = rv < lv ? lMeta.shortName : rMeta.shortName;
      const pct = Math.round((Math.abs(lv - rv) / Math.max(lv, rv)) * 100);
      verdict = `${fewerName} visits ${pct}% fewer nodes than ${moreName} (${Math.min(lv, rv)} vs ${Math.max(lv, rv)}) for the same optimal cost.`;
    } else if (lStepsTotal !== rStepsTotal) {
      const faster = rStepsTotal < lStepsTotal ? rMeta.shortName : lMeta.shortName;
      verdict = `${faster} completes in fewer trace steps (${Math.min(lStepsTotal, rStepsTotal)} vs ${Math.max(lStepsTotal, rStepsTotal)}).`;
    }

    const canHighlightWinner = !verdictWarn;

    inspectorEl.innerHTML = `
      <div class="insp-block">
        <div class="insp-heading"><span>Comparison</span></div>
        <div class="verdict-note ${verdictWarn ? 'warn' : ''}">${verdict}</div>
      </div>

      <div class="insp-block">
        <table class="clean-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th class="num">${lMeta.shortName}</th>
              <th class="num">${rMeta.shortName}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Steps</td>
              <td class="num ${canHighlightWinner && lStepsTotal < rStepsTotal ? 'win' : ''}">${lStepsTotal}</td>
              <td class="num ${canHighlightWinner && rStepsTotal < lStepsTotal ? 'win' : ''}">${rStepsTotal}</td>
            </tr>
            <tr>
              <td>Visited</td>
              <td class="num ${canHighlightWinner && lv < rv ? 'win' : ''}">${lStep?.metrics.visitedCount ?? 0}</td>
              <td class="num ${canHighlightWinner && rv < lv ? 'win' : ''}">${rStep?.metrics.visitedCount ?? 0}</td>
            </tr>
            <tr>
              <td>Relax / Edges</td>
              <td class="num">${lStep?.metrics.relaxations ?? 0}</td>
              <td class="num">${rStep?.metrics.relaxations ?? 0}</td>
            </tr>
            <tr>
              <td>Comparisons</td>
              <td class="num">${lStep?.metrics.comparisons ?? 0}</td>
              <td class="num">${rStep?.metrics.comparisons ?? 0}</td>
            </tr>
            <tr>
              <td>Final Cost</td>
              <td class="num ${state.leftResult.negativeCycle || lInvalid ? 'warn' : ''}">${state.leftResult.negativeCycle ? 'Cycle' : (lFinal?.metrics.totalCost ?? '-')}</td>
              <td class="num ${state.rightResult.negativeCycle || rInvalid ? 'warn' : ''}">${state.rightResult.negativeCycle ? 'Cycle' : (rFinal?.metrics.totalCost ?? '-')}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="insp-block">
        <div class="insp-heading"><span>${lMeta.name}</span><span class="mono-tag">${lMeta.complexity}</span></div>
        <div class="step-trace ${lStep?.negativeCycleDetected ? 'danger' : 'blue'}">
          <div class="step-trace-title">${lStep?.title ?? 'Ready'}</div>
          <div class="step-trace-detail">${lStep?.detail ?? ''}</div>
        </div>
      </div>

      <div class="insp-block">
        <div class="insp-heading"><span>${rMeta.name}</span><span class="mono-tag">${rMeta.complexity}</span></div>
        <div class="step-trace ${rStep?.negativeCycleDetected ? 'danger' : 'ok'}">
          <div class="step-trace-title">${rStep?.title ?? 'Ready'}</div>
          <div class="step-trace-detail">${rStep?.detail ?? ''}</div>
        </div>
      </div>

      <div class="kbd-hint">
        Editing either canvas updates both algorithms on the same graph.
      </div>
    `;
  }
}

function updatePlaybackBar(): void {
  const maxIdx = maxStepIndex();
  scrubberEl.max = String(maxIdx);
  scrubberEl.value = String(state.stepIndex);
  stepCounterEl.textContent = `${state.stepIndex + 1} / ${maxIdx + 1}`;
  playIcon.innerHTML = state.playing
    ? '<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>'
    : '<path d="M8 5v14l11-7z"/>';
}

function updateUI(): void {
  directedBtn.textContent = state.graph.directed ? 'Directed' : 'Undirected';
  directedBtn.classList.toggle('on', state.graph.directed);

  stageEl.classList.toggle('race', state.mode === 'race');
  paneRight.style.display = state.mode === 'race' ? 'flex' : 'none';
  document.getElementById('mode-single')!.classList.toggle('active', state.mode === 'single');
  document.getElementById('mode-race')!.classList.toggle('active', state.mode === 'race');

  updateCanvasChrome();
  updateInspector();
  updatePlaybackBar();
  redrawCanvases();
}

// Playback loop
let playTimer: number | null = null;
function setPlaying(next: boolean): void {
  state.playing = next;
  if (playTimer !== null) {
    window.clearInterval(playTimer);
    playTimer = null;
  }
  if (state.playing) {
    if (state.stepIndex >= maxStepIndex()) {
      state.stepIndex = 0;
    }
    const intervalMs = Math.max(45, Math.round(520 / state.speed));
    playTimer = window.setInterval(() => {
      if (state.stepIndex < maxStepIndex()) {
        state.stepIndex++;
        updateUI();
      } else {
        setPlaying(false);
      }
    }, intervalMs);
  }
  updatePlaybackBar();
}

function setTool(tool: EditorTool): void {
  state.tool = tool;
  document.querySelectorAll<HTMLButtonElement>('.tool-btn[data-tool]').forEach((btn) => {
    const t = btn.dataset.tool as EditorTool;
    btn.classList.remove('active', 'source-active', 'target-active', 'erase-active');
    if (t === tool) {
      if (t === 'set-source') btn.classList.add('source-active');
      else if (t === 'set-target') btn.classList.add('target-active');
      else if (t === 'erase') btn.classList.add('erase-active');
      else btn.classList.add('active');
    }
  });
}

function openWeightModal(edge: GraphEdge): void {
  state.editingEdge = edge;
  const labels = new Map(state.graph.nodes.map((n) => [n.id, n.label]));
  const arrow = state.graph.directed ? '->' : '-';
  weightModalTitle.textContent = `Edit Weight: ${labels.get(edge.from) ?? edge.from} ${arrow} ${labels.get(edge.to) ?? edge.to}`;
  weightInput.value = String(edge.weight);
  weightModal.classList.add('open');
  weightInput.focus();
  weightInput.select();
}

function closeWeightModal(): void {
  state.editingEdge = null;
  weightModal.classList.remove('open');
}

weightForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!state.editingEdge) return;
  const val = Number.parseFloat(weightInput.value);
  if (Number.isFinite(val)) {
    state.editingEdge.weight = val;
    closeWeightModal();
    recompute(false);
    showToast(`Weight set to ${val}`);
  }
});

document.getElementById('weight-cancel')!.addEventListener('click', closeWeightModal);
weightModal.addEventListener('click', (e) => {
  if (e.target === weightModal) closeWeightModal();
});

function loadPreset(presetId: string, opts?: { jumpToEnd?: boolean; keepAlgo?: boolean }): void {
  const preset = PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  state.presetId = presetId;
  presetSelect.value = presetId;
  setPlaying(false);

  state.graph = preset.build();

  if (!opts?.keepAlgo && preset.recommendedAlgo) {
    state.algoId = preset.recommendedAlgo as AlgoId;
  }

  state.stepIndex = 0;
  recompute(Boolean(opts?.jumpToEnd));
  requestAnimationFrame(() => fitCamera());
  if (presetId.startsWith('netsim-')) {
    showToast(`Loaded ${preset.label} (${state.graph.nodes.length}V, ${state.graph.edges.length}E)`);
  }
}

for (const c of [canvasLeft, canvasRight]) {
  attachCanvasController(c, {
    getGraph: () => state.graph,
    getTool: () => state.tool,
    getCamera: () => state.camera,
    setCamera: (cam) => {
      state.camera = cam;
    },
    onGraphMutated: (reason) => {
      setPlaying(false);
      recompute(false);
      showToast(reason);
    },
    onHoverChange: (nodeId, edgeId) => {
      if (state.hoveredNodeId !== nodeId || state.hoveredEdgeId !== edgeId) {
        state.hoveredNodeId = nodeId;
        state.hoveredEdgeId = edgeId;
        redrawCanvases();
      }
    },
    onDraftEdgeChange: (draft) => {
      state.draftEdge = draft;
    },
    onRequestEdgeWeightEdit: (edge) => openWeightModal(edge),
    onRedraw: () => redrawCanvases(),
  });
}

themeBtn.addEventListener('click', () => {
  applyTheme(state.theme === 'light' ? 'dark' : 'light');
});

document.getElementById('mode-single')!.addEventListener('click', () => {
  state.mode = 'single';
  state.stepIndex = Math.min(state.stepIndex, maxStepIndex());
  updateUI();
  requestAnimationFrame(() => fitCamera());
});

document.getElementById('mode-race')!.addEventListener('click', () => {
  state.mode = 'race';
  state.stepIndex = Math.min(state.stepIndex, maxStepIndex());
  updateUI();
  requestAnimationFrame(() => fitCamera());
});

presetSelect.addEventListener('change', () => loadPreset(presetSelect.value));

document.getElementById('btn-random')!.addEventListener('click', () => {
  setPlaying(false);
  state.graph = generateRandomGraph(18, state.graph.directed);
  state.stepIndex = 0;
  recompute(false);
  requestAnimationFrame(() => fitCamera());
  showToast(`Generated ${state.graph.nodes.length}-node graph`);
});

directedBtn.addEventListener('click', () => {
  setPlaying(false);
  const nextDirected = !state.graph.directed;
  const dedup = new Map<string, GraphEdge>();
  for (const e of state.graph.edges) {
    const id = makeEdgeId(e.from, e.to, nextDirected);
    if (!dedup.has(id)) {
      dedup.set(id, {
        id,
        from: nextDirected ? e.from : Math.min(e.from, e.to),
        to: nextDirected ? e.to : Math.max(e.from, e.to),
        weight: e.weight,
      });
    }
  }
  state.graph.directed = nextDirected;
  state.graph.edges = Array.from(dedup.values());
  recompute(false);
  showToast(nextDirected ? 'Directed edges' : 'Undirected edges');
});

function handleImportedText(text: string, filename: string): void {
  try {
    const parsed = parseGraphText(text);
    setPlaying(false);
    state.graph = parsed.graph;
    state.stepIndex = 0;
    recompute(false);
    requestAnimationFrame(() => fitCamera());
    showToast(`Imported ${filename} (${parsed.graph.nodes.length}V, ${parsed.graph.edges.length}E)`);
  } catch (err) {
    showToast(`Import error: ${err instanceof Error ? err.message : String(err)}`);
  }
}

document.getElementById('btn-import')!.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  const text = await file.text();
  handleImportedText(text, file.name);
  fileInput.value = '';
});

stageEl.addEventListener('dragover', (e) => {
  e.preventDefault();
  stageEl.classList.add('dragover');
});
stageEl.addEventListener('dragleave', () => stageEl.classList.remove('dragover'));
stageEl.addEventListener('drop', async (e) => {
  e.preventDefault();
  stageEl.classList.remove('dragover');
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  const text = await file.text();
  handleImportedText(text, file.name);
});

document.getElementById('btn-export')!.addEventListener('click', () => {
  const blob = new Blob([serializeGraphJson(state.graph)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `graph-${state.presetId}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Exported JSON');
});

document.querySelectorAll<HTMLButtonElement>('.tool-btn[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool as EditorTool));
});

document.getElementById('btn-fit')!.addEventListener('click', fitCamera);
document.getElementById('btn-clear')!.addEventListener('click', () => {
  setPlaying(false);
  state.graph = { nodes: [], edges: [], directed: state.graph.directed, sourceId: null, targetId: null };
  state.stepIndex = 0;
  recompute(false);
  setTool('add-node');
  showToast('Canvas cleared');
});

playBtn.addEventListener('click', () => setPlaying(!state.playing));
document.getElementById('btn-start')!.addEventListener('click', () => {
  setPlaying(false);
  state.stepIndex = 0;
  updateUI();
});
document.getElementById('btn-prev')!.addEventListener('click', () => {
  setPlaying(false);
  state.stepIndex = Math.max(0, state.stepIndex - 1);
  updateUI();
});
document.getElementById('btn-next')!.addEventListener('click', () => {
  setPlaying(false);
  state.stepIndex = Math.min(maxStepIndex(), state.stepIndex + 1);
  updateUI();
});
document.getElementById('btn-end')!.addEventListener('click', () => {
  setPlaying(false);
  state.stepIndex = maxStepIndex();
  updateUI();
});

scrubberEl.addEventListener('input', () => {
  setPlaying(false);
  state.stepIndex = Number.parseInt(scrubberEl.value, 10) || 0;
  updateUI();
});

speedSelect.addEventListener('change', () => {
  state.speed = Number.parseFloat(speedSelect.value) || 2;
  if (state.playing) setPlaying(true);
});

window.addEventListener('keydown', (e) => {
  if (weightModal.classList.contains('open')) {
    if (e.key === 'Escape') closeWeightModal();
    return;
  }
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

  if (e.code === 'Space') {
    e.preventDefault();
    setPlaying(!state.playing);
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    setPlaying(false);
    state.stepIndex = Math.min(maxStepIndex(), state.stepIndex + 1);
    updateUI();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    setPlaying(false);
    state.stepIndex = Math.max(0, state.stepIndex - 1);
    updateUI();
  } else if (e.key === 'Home') {
    setPlaying(false);
    state.stepIndex = 0;
    updateUI();
  } else if (e.key === 'End') {
    setPlaying(false);
    state.stepIndex = maxStepIndex();
    updateUI();
  } else if (e.key === 'f' || e.key === 'F') {
    fitCamera();
  } else if (e.key === '1') setTool('select');
  else if (e.key === '2') setTool('add-node');
  else if (e.key === '3') setTool('add-edge');
  else if (e.key === '4') setTool('set-source');
  else if (e.key === '5') setTool('set-target');
  else if (e.key === '6') setTool('erase');
});

const resizeObserver = new ResizeObserver(() => {
  redrawCanvases();
});
resizeObserver.observe(paneLeft);
resizeObserver.observe(paneRight);

function bootstrapFromQuery(): void {
  const params = new URLSearchParams(window.location.search);
  const themeParam = params.get('theme');
  if (themeParam === 'dark' || themeParam === 'light') {
    applyTheme(themeParam);
  } else {
    applyTheme(state.theme);
  }

  const modeParam = params.get('mode');
  if (modeParam === 'race' || modeParam === 'single') {
    state.mode = modeParam;
  }
  const leftParam = params.get('left') as AlgoId | null;
  if (leftParam && leftParam in ALGO_BY_ID) state.raceLeftAlgo = leftParam;

  const rightParam = params.get('right') as AlgoId | null;
  if (rightParam && rightParam in ALGO_BY_ID) state.raceRightAlgo = rightParam;

  const algoParam = params.get('algo') as AlgoId | null;
  if (algoParam && algoParam in ALGO_BY_ID) state.algoId = algoParam;

  const presetParam = params.get('preset');
  const stepParam = params.get('step');
  const jumpToEnd = stepParam === 'end';

  if (presetParam && PRESETS.some((p) => p.id === presetParam)) {
    loadPreset(presetParam, { jumpToEnd, keepAlgo: Boolean(algoParam) });
  } else {
    recompute(jumpToEnd);
    requestAnimationFrame(() => fitCamera());
  }

  if (stepParam && stepParam !== 'end') {
    const parsedStep = Number.parseInt(stepParam, 10);
    if (Number.isFinite(parsedStep)) {
      state.stepIndex = Math.max(0, Math.min(maxStepIndex(), parsedStep));
      updateUI();
    }
  }
}

bootstrapFromQuery();
