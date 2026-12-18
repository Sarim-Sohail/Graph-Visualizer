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
          <div class="brand-icon" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <circle cx="5" cy="12" r="3"/>
              <circle cx="19" cy="6" r="3"/>
              <circle cx="19" cy="18" r="3"/>
              <line x1="7.8" y1="10.8" x2="16.2" y2="7.2"/>
              <line x1="7.8" y1="13.2" x2="16.2" y2="16.8"/>
              <line x1="19" y1="9" x2="19" y2="15"/>
            </svg>
          </div>
          <span>Graph Visualizer</span>
        </div>
        <div class="segmented" role="tablist" aria-label="View mode">
          <button id="mode-single" class="active" role="tab">Single</button>
          <button id="mode-race" role="tab">Race Mode</button>
        </div>
      </div>

      <div class="topbar-center">
        <select id="preset-select" class="control-select" title="Load preset graph">
          ${PRESETS.map((p) => `<option value="${p.id}">${p.label}</option>`).join('')}
        </select>
        <button id="btn-random" class="btn" title="Generate random Euclidean graph">Random</button>
        <button id="btn-directed" class="btn btn-toggle" title="Toggle directed vs undirected edges">Undirected</button>
      </div>

      <div class="topbar-right">
        <input id="file-input" type="file" accept=".txt,.json,.csv" hidden />
        <button id="btn-import" class="btn" title="Import NETSIM .txt, JSON, or edge list">Import</button>
        <button id="btn-export" class="btn" title="Export current graph as JSON">Export</button>
        <button id="btn-theme" class="btn theme-btn" title="Toggle light / dark theme" aria-label="Toggle theme"></button>
      </div>
    </header>

    <main class="workspace">
      <aside class="tool-rail" aria-label="Canvas tools">
        <button class="tool-btn active" data-tool="select" title="Select / Drag nodes / Click edge to edit weight (1)">
          <span class="tool-icon-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 3l14 9-6.5 1.5L9 20z"/>
            </svg>
          </span>
          <span class="tool-label">Select</span>
        </button>
        <button class="tool-btn" data-tool="add-node" title="Click canvas to add node (2)">
          <span class="tool-icon-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="8"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
            </svg>
          </span>
          <span class="tool-label">Node</span>
        </button>
        <button class="tool-btn" data-tool="add-edge" title="Drag between two nodes to add edge (3)">
          <span class="tool-icon-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="5" cy="19" r="3"/><circle cx="19" cy="5" r="3"/><line x1="7.2" y1="16.8" x2="16.8" y2="7.2"/>
            </svg>
          </span>
          <span class="tool-label">Edge</span>
        </button>
        <button class="tool-btn" data-tool="set-source" title="Click node to set Source S (4)">
          <span class="tool-icon-pill">
            <span style="font-family:var(--font-mono);font-weight:700;font-size:13px;">S</span>
          </span>
          <span class="tool-label">Source</span>
        </button>
        <button class="tool-btn" data-tool="set-target" title="Click node to set Target T (5)">
          <span class="tool-icon-pill">
            <span style="font-family:var(--font-mono);font-weight:700;font-size:13px;">T</span>
          </span>
          <span class="tool-label">Target</span>
        </button>
        <button class="tool-btn" data-tool="erase" title="Click node or edge to delete (6) or right-click">
          <span class="tool-icon-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>
            </svg>
          </span>
          <span class="tool-label">Erase</span>
        </button>
        <div class="tool-sep"></div>
        <button id="btn-fit" class="tool-btn" title="Fit graph to view (F)">
          <span class="tool-icon-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>
            </svg>
          </span>
          <span class="tool-label">Fit</span>
        </button>
        <button id="btn-clear" class="tool-btn" title="Clear canvas">
          <span class="tool-icon-pill">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </span>
          <span class="tool-label">Clear</span>
        </button>
      </aside>

      <section id="stage" class="stage">
        <div id="pane-left" class="canvas-pane">
          <canvas id="canvas-left"></canvas>
          <div class="pane-overlay-top" id="overlay-left"></div>
          <div class="race-stat-strip" id="race-strip-left" style="display:none"></div>
        </div>
        <div id="pane-right" class="canvas-pane" style="display:none">
          <canvas id="canvas-right"></canvas>
          <div class="pane-overlay-top" id="overlay-right"></div>
          <div class="race-stat-strip" id="race-strip-right" style="display:none"></div>
        </div>
        <div class="drop-hint">Drop NETSIM .txt, JSON, or edge-list file to load</div>
      </section>

      <aside id="inspector" class="inspector"></aside>
    </main>

    <footer class="playback">
      <div class="playback-controls">
        <button id="btn-start" class="icon-btn" title="Reset to step 0 (Home)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>
        </button>
        <button id="btn-prev" class="icon-btn" title="Previous step (Left Arrow)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M15.4 7.4L14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>
        </button>
        <button id="btn-play" class="icon-btn primary" title="Play / Pause (Space)">
          <svg id="play-icon" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
        </button>
        <button id="btn-next" class="icon-btn" title="Next step (Right Arrow)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M10 6L8.6 7.4 13.2 12l-4.6 4.6L10 18l6-6z"/></svg>
        </button>
        <button id="btn-end" class="icon-btn" title="Jump to final step (End)">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
        </button>
      </div>

      <div class="scrubber-wrap">
        <input id="scrubber" type="range" min="0" max="1" value="0" aria-label="Algorithm timeline" />
        <span id="step-counter" class="step-counter">Step 0 / 0</span>
      </div>

      <div class="speed-wrap">
        <label for="speed-select">Speed</label>
        <select id="speed-select" class="control-select" style="height:28px;padding-right:18px;">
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
        <button type="button" id="weight-cancel" class="btn">Cancel</button>
        <button type="submit" class="btn btn-filled">Save weight</button>
      </div>
    </form>
  </div>
`;

const stageEl = document.getElementById('stage')!;
const paneLeft = document.getElementById('pane-left')!;
const paneRight = document.getElementById('pane-right')!;
const canvasLeft = document.getElementById('canvas-left') as HTMLCanvasElement;
const canvasRight = document.getElementById('canvas-right') as HTMLCanvasElement;
const overlayLeft = document.getElementById('overlay-left')!;
const overlayRight = document.getElementById('overlay-right')!;
const raceStripLeft = document.getElementById('race-strip-left')!;
const raceStripRight = document.getElementById('race-strip-right')!;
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
  toastTimer = window.setTimeout(() => toastEl.classList.remove('visible'), 2400);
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
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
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

function updateOverlays(): void {
  if (state.mode === 'single') {
    overlayLeft.innerHTML = `
      <div class="hud-pill">
        <span class="legend-item"><span class="dot" style="background:var(--md-primary)"></span>Source / Active</span>
        <span class="legend-item"><span class="dot" style="background:var(--md-purple)"></span>Target</span>
        <span class="legend-item"><span class="dot" style="background:var(--md-warning)"></span>Frontier</span>
        <span class="legend-item"><span class="dot" style="background:var(--md-success)"></span>Path / MST</span>
        <span class="legend-item"><span class="dot" style="background:var(--md-error)"></span>Rejected</span>
      </div>
      <div class="hud-pill" style="font-family:var(--font-mono)">
        ${state.graph.nodes.length} nodes &middot; ${state.graph.edges.length} edges
      </div>
    `;
    overlayRight.innerHTML = '';
    raceStripLeft.style.display = 'none';
    raceStripRight.style.display = 'none';
  } else {
    const lStep = stepAt(state.leftResult, state.stepIndex);
    const rStep = stepAt(state.rightResult, state.stepIndex);
    const lDone = state.stepIndex >= state.leftResult.steps.length - 1;
    const rDone = state.stepIndex >= state.rightResult.steps.length - 1;

    overlayLeft.innerHTML = `
      <div class="race-pane-header">
        <span class="race-badge">LEFT</span>
        <select id="race-left-select" class="control-select" style="height:26px;">
          ${algoOptionsHtml(state.raceLeftAlgo)}
        </select>
      </div>
      <div class="hud-pill" style="font-family:var(--font-mono)">
        ${lDone ? 'Finished' : `Step ${Math.min(state.stepIndex + 1, state.leftResult.steps.length)}/${state.leftResult.steps.length}`}
      </div>
    `;

    overlayRight.innerHTML = `
      <div class="race-pane-header">
        <span class="race-badge right">RIGHT</span>
        <select id="race-right-select" class="control-select" style="height:26px;">
          ${algoOptionsHtml(state.raceRightAlgo)}
        </select>
      </div>
      <div class="hud-pill" style="font-family:var(--font-mono)">
        ${rDone ? 'Finished' : `Step ${Math.min(state.stepIndex + 1, state.rightResult.steps.length)}/${state.rightResult.steps.length}`}
      </div>
    `;

    raceStripLeft.style.display = 'flex';
    raceStripRight.style.display = 'flex';
    raceStripLeft.innerHTML = `
      <span>Visited: <strong>${lStep?.metrics.visitedCount ?? 0}</strong></span>
      <span>Relax/Add: <strong>${lStep?.metrics.relaxations ?? 0}</strong></span>
      <span>Cost: <strong>${lStep?.metrics.totalCost ?? '-'}</strong></span>
    `;
    raceStripRight.innerHTML = `
      <span>Visited: <strong>${rStep?.metrics.visitedCount ?? 0}</strong></span>
      <span>Relax/Add: <strong>${rStep?.metrics.relaxations ?? 0}</strong></span>
      <span>Cost: <strong>${rStep?.metrics.totalCost ?? '-'}</strong></span>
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
        ? 'Avg Clustering'
        : meta.category === 'mst'
          ? 'MST Weight'
          : state.algoId === 'bfs' || state.algoId === 'dfs'
            ? 'Path Hops'
            : 'Path Cost';
    const relaxLabel =
      meta.category === 'mst'
        ? 'Tree Edges'
        : state.algoId === 'clustering'
          ? 'Triangles'
          : 'Relaxations';

    let detailPanelHtml = '';
    if (step?.matrix && step.matrix.nodeIds.length <= 14) {
      const ids = step.matrix.nodeIds;
      detailPanelHtml = `
        <div class="panel-section">
          <div class="section-label"><span>All-Pairs Distance Matrix</span></div>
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
      detailPanelHtml = `
        <div class="panel-section">
          <div class="section-label"><span>Local Clustering C(v)</span></div>
          <table class="data-table">
            <thead><tr><th>Node</th><th class="num">C(v)</th></tr></thead>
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
      detailPanelHtml = `
        <div class="panel-section">
          <div class="section-label"><span>${state.algoId === 'dfs' ? 'Visit Order' : 'Best Known Distances'}</span></div>
          <table class="data-table">
            <thead><tr><th>Node</th><th class="num">${state.algoId === 'dfs' ? 'Order' : 'Dist'}</th></tr></thead>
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
      <div class="panel-section">
        <div class="section-label">
          <span>Algorithm</span>
          <span class="complexity-tag">${meta.complexity}</span>
        </div>
        <select id="algo-select" class="control-select" style="width:100%;height:34px;">
          ${algoOptionsHtml(state.algoId)}
        </select>
        <p class="algo-desc">${meta.summary}</p>
      </div>

      <div class="panel-section">
        <div class="section-label">
          <span>Step Trace</span>
          <span style="font-family:var(--font-mono)">${state.stepIndex + 1} / ${Math.max(1, state.singleResult.steps.length)}</span>
        </div>
        <div class="step-card ${step?.negativeCycleDetected ? 'danger' : ''}">
          <div class="step-card-title">${step?.title ?? 'Ready'}</div>
          <div class="step-card-detail">${step?.detail ?? 'Press Play or scrub the timeline to trace execution.'}</div>
        </div>
      </div>

      <div class="panel-section">
        <div class="section-label"><span>Live Metrics</span></div>
        <div class="metrics-grid">
          <div class="metric-box">
            <span class="metric-label">Visited</span>
            <span class="metric-value primary">${step?.metrics.visitedCount ?? 0}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">${relaxLabel}</span>
            <span class="metric-value">${step?.metrics.relaxations ?? 0}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">Comparisons</span>
            <span class="metric-value">${step?.metrics.comparisons ?? 0}</span>
          </div>
          <div class="metric-box">
            <span class="metric-label">${totalLabel}</span>
            <span class="metric-value success">${step?.metrics.totalCost ?? '-'}</span>
          </div>
        </div>
      </div>

      ${
        step?.structureItems && step.structureItems.length > 0
          ? `<div class="panel-section">
              <div class="section-label"><span>${step.structureLabel ?? 'State'}</span></div>
              <div class="chip-list">
                ${step.structureItems.map((item) => `<span class="chip">${item}</span>`).join('')}
              </div>
            </div>`
          : ''
      }

      ${detailPanelHtml}

      <div class="kbd-hint">
        <code>Space</code> Play/Pause &middot; <code>&larr;</code><code>&rarr;</code> Step &middot; <code>Right-click</code> Delete &middot; Click any edge in Select mode to edit weight.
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

    const lVisited = lStep?.metrics.visitedCount ?? 0;
    const rVisited = rStep?.metrics.visitedCount ?? 0;
    const lStepsTotal = state.leftResult.steps.length;
    const rStepsTotal = state.rightResult.steps.length;

    let verdict = 'Scrub or press Play to compare both algorithms on the exact same graph.';
    if (lFinal && rFinal) {
      const lv = lFinal.metrics.visitedCount;
      const rv = rFinal.metrics.visitedCount;
      if (lv > 0 && rv > 0 && lv !== rv) {
        const fewerName = rv < lv ? rMeta.shortName : lMeta.shortName;
        const moreName = rv < lv ? lMeta.shortName : rMeta.shortName;
        const pct = Math.round((Math.abs(lv - rv) / Math.max(lv, rv)) * 100);
        verdict = `${fewerName} visits ${pct}% fewer nodes than ${moreName} (${Math.min(lv, rv)} vs ${Math.max(lv, rv)}) on this graph.`;
      } else if (lStepsTotal !== rStepsTotal) {
        const faster = rStepsTotal < lStepsTotal ? rMeta.shortName : lMeta.shortName;
        verdict = `${faster} finishes in fewer trace steps (${Math.min(lStepsTotal, rStepsTotal)} vs ${Math.max(lStepsTotal, rStepsTotal)}) with the same final cost.`;
      } else {
        verdict = `Both algorithms match on cost (${lFinal.metrics.totalCost ?? '-'}) and visited count (${lv}).`;
      }
    }

    inspectorEl.innerHTML = `
      <div class="panel-section">
        <div class="section-label"><span>Head-to-Head Comparison</span></div>
        <div class="race-verdict">${verdict}</div>
      </div>

      <div class="panel-section">
        <table class="data-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th class="num">${lMeta.shortName}</th>
              <th class="num">${rMeta.shortName}</th>
            </tr>
          </thead>
          <tbody>
            <tr class="win-row">
              <td>Total Steps</td>
              <td class="num ${lStepsTotal < rStepsTotal ? 'win' : ''}">${lStepsTotal}</td>
              <td class="num ${rStepsTotal < lStepsTotal ? 'win' : ''}">${rStepsTotal}</td>
            </tr>
            <tr class="win-row">
              <td>Nodes Visited</td>
              <td class="num ${lVisited < rVisited ? 'win' : ''}">${lVisited}</td>
              <td class="num ${rVisited < lVisited ? 'win' : ''}">${rVisited}</td>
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
              <td class="num">${lFinal?.metrics.totalCost ?? '-'}</td>
              <td class="num">${rFinal?.metrics.totalCost ?? '-'}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="panel-section">
        <div class="section-label"><span>Left: ${lMeta.name}</span><span class="complexity-tag">${lMeta.complexity}</span></div>
        <div class="step-card">
          <div class="step-card-title">${lStep?.title ?? 'Ready'}</div>
          <div class="step-card-detail">${lStep?.detail ?? ''}</div>
        </div>
      </div>

      <div class="panel-section">
        <div class="section-label"><span>Right: ${rMeta.name}</span><span class="complexity-tag">${rMeta.complexity}</span></div>
        <div class="step-card">
          <div class="step-card-title">${rStep?.title ?? 'Ready'}</div>
          <div class="step-card-detail">${rStep?.detail ?? ''}</div>
        </div>
      </div>

      <div class="kbd-hint">
        Edits on either canvas immediately re-run both algorithms on the same topology.
      </div>
    `;
  }
}

function updatePlaybackBar(): void {
  const maxIdx = maxStepIndex();
  scrubberEl.max = String(maxIdx);
  scrubberEl.value = String(state.stepIndex);
  stepCounterEl.textContent = `Step ${state.stepIndex + 1} / ${maxIdx + 1}`;
  playIcon.innerHTML = state.playing
    ? '<path d="M6 5h4v14H6zm8 0h4v14h-4z"/>'
    : '<path d="M8 5v14l11-7z"/>';
}

function updateUI(): void {
  directedBtn.textContent = state.graph.directed ? 'Directed' : 'Undirected';
  directedBtn.classList.toggle('on', state.graph.directed);

  stageEl.classList.toggle('race', state.mode === 'race');
  paneRight.style.display = state.mode === 'race' ? 'block' : 'none';
  document.getElementById('mode-single')!.classList.toggle('active', state.mode === 'single');
  document.getElementById('mode-race')!.classList.toggle('active', state.mode === 'race');

  updateOverlays();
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
    showToast(`Updated edge weight to ${val}`);
  }
});

document.getElementById('weight-cancel')!.addEventListener('click', closeWeightModal);
weightModal.addEventListener('click', (e) => {
  if (e.target === weightModal) closeWeightModal();
});

async function loadPreset(presetId: string, opts?: { jumpToEnd?: boolean; keepAlgo?: boolean }): Promise<void> {
  const preset = PRESETS.find((p) => p.id === presetId);
  if (!preset) return;
  state.presetId = presetId;
  presetSelect.value = presetId;
  setPlaying(false);

  if (preset.samplePath) {
    try {
      const resp = await fetch(preset.samplePath);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const text = await resp.text();
      const parsed = parseGraphText(text);
      state.graph = parsed.graph;
      showToast(`Loaded legacy NETSIM sample (${parsed.graph.nodes.length} nodes, ${parsed.graph.edges.length} edges)`);
    } catch (err) {
      showToast(`Failed to load sample: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }
  } else if (preset.build) {
    state.graph = preset.build();
  }

  if (!opts?.keepAlgo && preset.recommendedAlgo) {
    state.algoId = preset.recommendedAlgo as AlgoId;
  }

  state.stepIndex = 0;
  recompute(Boolean(opts?.jumpToEnd));
  requestAnimationFrame(() => fitCamera());
}

// Attach interactive pointer controllers to both canvases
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

// Mode switcher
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

presetSelect.addEventListener('change', () => {
  void loadPreset(presetSelect.value);
});

document.getElementById('btn-random')!.addEventListener('click', () => {
  setPlaying(false);
  state.graph = generateRandomGraph(18, state.graph.directed);
  state.stepIndex = 0;
  recompute(false);
  requestAnimationFrame(() => fitCamera());
  showToast(`Generated ${state.graph.nodes.length}-node random graph`);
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
  showToast(nextDirected ? 'Switched to directed edges' : 'Switched to undirected edges');
});

// File import / drag-and-drop / export
function handleImportedText(text: string, filename: string): void {
  try {
    const parsed = parseGraphText(text);
    setPlaying(false);
    state.graph = parsed.graph;
    state.stepIndex = 0;
    recompute(false);
    requestAnimationFrame(() => fitCamera());
    showToast(
      `Imported ${filename} (${parsed.format.toUpperCase()}: ${parsed.graph.nodes.length} nodes, ${parsed.graph.edges.length} edges)`,
    );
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
  showToast('Exported graph JSON');
});

// Tool buttons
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
  showToast('Canvas cleared (switched to Add Node tool)');
});

// Playback buttons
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

// Keyboard shortcuts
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

// Support optional URL query params for reproducible demos / deep links
async function bootstrapFromQuery(): Promise<void> {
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
    await loadPreset(presetParam, { jumpToEnd, keepAlgo: Boolean(algoParam) });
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

void bootstrapFromQuery();
