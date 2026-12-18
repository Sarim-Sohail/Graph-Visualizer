import {
  AlgoResult,
  AlgoStep,
  Graph,
  GraphEdge,
  GraphNode,
  euclideanDistance,
} from '../graph/types';
import { MinHeap } from './heap';

interface AdjEdge {
  edgeId: string;
  to: number;
  weight: number;
}

function buildAdjacency(graph: Graph): Map<number, AdjEdge[]> {
  const adj = new Map<number, AdjEdge[]>();
  for (const n of graph.nodes) {
    adj.set(n.id, []);
  }
  for (const e of graph.edges) {
    adj.get(e.from)?.push({ edgeId: e.id, to: e.to, weight: e.weight });
    if (!graph.directed) {
      adj.get(e.to)?.push({ edgeId: e.id, to: e.from, weight: e.weight });
    }
  }
  // Sort deterministically by neighbor id
  for (const list of adj.values()) {
    list.sort((a, b) => a.to - b.to);
  }
  return adj;
}

function nodeLabelMap(graph: Graph): Map<number, string> {
  return new Map(graph.nodes.map((n) => [n.id, n.label]));
}

function resolveSource(graph: Graph): number | null {
  if (graph.sourceId !== null && graph.nodes.some((n) => n.id === graph.sourceId)) {
    return graph.sourceId;
  }
  return graph.nodes[0]?.id ?? null;
}

function resolveTarget(graph: Graph, source: number | null): number | null {
  if (
    graph.targetId !== null &&
    graph.targetId !== source &&
    graph.nodes.some((n) => n.id === graph.targetId)
  ) {
    return graph.targetId;
  }
  const fallback = graph.nodes.find((n) => n.id !== source);
  return fallback?.id ?? null;
}

function reconstructPath(
  source: number,
  target: number,
  parentNode: Map<number, number>,
  parentEdge: Map<number, string>,
): { pathNodes: number[]; pathEdges: string[] } {
  const pathNodes: number[] = [];
  const pathEdges: string[] = [];
  let cur: number | undefined = target;
  const guard = new Set<number>();

  while (cur !== undefined && !guard.has(cur)) {
    guard.add(cur);
    pathNodes.push(cur);
    if (cur === source) break;
    const edgeId = parentEdge.get(cur);
    if (edgeId) pathEdges.push(edgeId);
    cur = parentNode.get(cur);
  }

  if (pathNodes[pathNodes.length - 1] !== source) {
    return { pathNodes: [], pathEdges: [] };
  }
  pathNodes.reverse();
  pathEdges.reverse();
  return { pathNodes, pathEdges };
}

function distRecord(dist: Map<number, number>): Record<number, number> {
  const out: Record<number, number> = {};
  for (const [k, v] of dist.entries()) {
    out[k] = v;
  }
  return out;
}

function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, '');
}

function computeAdmissibleScale(graph: Graph): number {
  const byId = new Map<number, GraphNode>(graph.nodes.map((n) => [n.id, n]));
  let minRatio = Infinity;
  for (const e of graph.edges) {
    if (e.weight <= 0) return 0;
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) continue;
    const d = euclideanDistance(a, b);
    if (d > 1e-6) {
      minRatio = Math.min(minRatio, e.weight / d);
    }
  }
  return Number.isFinite(minRatio) ? minRatio : 0;
}

export function runDijkstra(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const source = resolveSource(graph);
  const target = resolveTarget(graph, source);
  const labels = nodeLabelMap(graph);

  if (source === null) {
    return {
      algoId: 'dijkstra',
      steps: [],
      summary: 'Add at least one node to run Dijkstra.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const hasNeg = graph.edges.some((e) => e.weight < 0);
  const adj = buildAdjacency(graph);
  const dist = new Map<number, number>();
  const parentNode = new Map<number, number>();
  const parentEdge = new Map<number, string>();
  const visited = new Set<number>();
  const frontier = new Set<number>([source]);
  const heap = new MinHeap<number>();

  for (const n of graph.nodes) dist.set(n.id, Infinity);
  dist.set(source, 0);
  heap.push(source, 0);

  let relaxations = 0;
  let comparisons = 0;

  const pushStep = (
    title: string,
    detail: string,
    activeNodeId: number | null,
    activeEdgeId: string | null,
    pathNodes: number[] = [],
    acceptedEdges: string[] = Array.from(parentEdge.values()),
    frontierEdges: string[] = [],
  ) => {
    const pqItems = heap
      .peekAllSorted(8)
      .map((item) => `${labels.get(item.value) ?? item.value}: ${fmtNum(item.priority)}`);
    steps.push({
      index: steps.length,
      title,
      detail,
      activeNodeId,
      activeEdgeId,
      visitedNodes: Array.from(visited),
      frontierNodes: Array.from(frontier),
      pathNodes,
      acceptedEdges,
      frontierEdges,
      rejectedEdges: [],
      distances: distRecord(dist),
      structureLabel: 'Min-Heap (dist)',
      structureItems: pqItems,
      metrics: {
        visitedCount: visited.size,
        relaxations,
        comparisons,
        totalCost:
          target !== null && Number.isFinite(dist.get(target) ?? Infinity)
            ? Number((dist.get(target) ?? 0).toFixed(2))
            : null,
      },
    });
  };

  pushStep(
    'Initialize Dijkstra',
    hasNeg
      ? `Start at node ${labels.get(source)}. Warning: graph contains negative weights; use Bellman-Ford for guaranteed optimality.`
      : `Set dist[${labels.get(source)}] = 0 and push to min-heap.`,
    source,
    null,
    [],
    [],
  );

  while (!heap.isEmpty()) {
    const popped = heap.pop()!;
    const u = popped.value;
    if (visited.has(u)) continue;

    frontier.delete(u);
    visited.add(u);
    const du = dist.get(u)!;

    pushStep(
      `Settle node ${labels.get(u)}`,
      `Popped minimum distance node ${labels.get(u)} with dist = ${fmtNum(du)}.`,
      u,
      parentEdge.get(u) ?? null,
    );

    if (target !== null && u === target) {
      const { pathNodes, pathEdges } = reconstructPath(source, target, parentNode, parentEdge);
      const totalCost = Number(du.toFixed(2));
      pushStep(
        `Target ${labels.get(target)} reached`,
        `Shortest path ${pathNodes.map((id) => labels.get(id)).join(' -> ')} has total cost ${fmtNum(totalCost)}.`,
        target,
        null,
        pathNodes,
        pathEdges,
      );
      return {
        algoId: 'dijkstra',
        steps,
        summary: `Shortest path ${labels.get(source)} -> ${labels.get(target)}: cost ${fmtNum(totalCost)} (${visited.size} visited)`,
        totalCost,
        negativeCycle: false,
        path: pathNodes,
        acceptedEdges: pathEdges,
        distances: distRecord(dist),
      };
    }

    const neighbors = adj.get(u) ?? [];
    for (const edge of neighbors) {
      if (visited.has(edge.to)) continue;
      comparisons++;
      const candidate = du + edge.weight;
      const current = dist.get(edge.to) ?? Infinity;
      if (candidate < current) {
        dist.set(edge.to, candidate);
        parentNode.set(edge.to, u);
        parentEdge.set(edge.to, edge.edgeId);
        frontier.add(edge.to);
        heap.push(edge.to, candidate);
        relaxations++;
        pushStep(
          `Relax ${labels.get(u)} -> ${labels.get(edge.to)}`,
          `Updated dist[${labels.get(edge.to)}] from ${fmtNum(current)} to ${fmtNum(candidate)} (edge weight ${fmtNum(edge.weight)}).`,
          edge.to,
          edge.edgeId,
          [],
          Array.from(parentEdge.values()),
          [edge.edgeId],
        );
      }
    }
  }

  const acceptedEdges = Array.from(parentEdge.values());
  pushStep(
    'Search complete',
    target !== null
      ? `Target node ${labels.get(target)} is unreachable from ${labels.get(source)}.`
      : `Explored all ${visited.size} reachable nodes from ${labels.get(source)}.`,
    null,
    null,
    [],
    acceptedEdges,
  );

  return {
    algoId: 'dijkstra',
    steps,
    summary:
      target !== null
        ? `Target ${labels.get(target)} unreachable from ${labels.get(source)}`
        : `Settled ${visited.size} nodes from ${labels.get(source)}`,
    totalCost: null,
    negativeCycle: false,
    path: [],
    acceptedEdges,
    distances: distRecord(dist),
  };
}

export function runAStar(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const source = resolveSource(graph);
  const target = resolveTarget(graph, source);
  const labels = nodeLabelMap(graph);

  if (source === null || target === null) {
    return {
      algoId: 'astar',
      steps: [],
      summary: 'A* requires both a source and target node.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const nodeMap = new Map<number, GraphNode>(graph.nodes.map((n) => [n.id, n]));
  const targetNode = nodeMap.get(target)!;
  const hScale = computeAdmissibleScale(graph);
  const heuristic = (id: number): number => {
    const n = nodeMap.get(id);
    if (!n || hScale === 0) return 0;
    return euclideanDistance(n, targetNode) * hScale;
  };

  const adj = buildAdjacency(graph);
  const gScore = new Map<number, number>();
  const fScore = new Map<number, number>();
  const parentNode = new Map<number, number>();
  const parentEdge = new Map<number, string>();
  const visited = new Set<number>();
  const frontier = new Set<number>([source]);
  const heap = new MinHeap<number>();

  for (const n of graph.nodes) {
    gScore.set(n.id, Infinity);
    fScore.set(n.id, Infinity);
  }
  const h0 = heuristic(source);
  gScore.set(source, 0);
  fScore.set(source, h0);
  heap.push(source, h0);

  let relaxations = 0;
  let comparisons = 0;

  const pushStep = (
    title: string,
    detail: string,
    activeNodeId: number | null,
    activeEdgeId: string | null,
    pathNodes: number[] = [],
    acceptedEdges: string[] = Array.from(parentEdge.values()),
    frontierEdges: string[] = [],
  ) => {
    const pqItems = heap
      .peekAllSorted(8)
      .map((item) => `${labels.get(item.value) ?? item.value}: f=${fmtNum(item.priority)}`);
    steps.push({
      index: steps.length,
      title,
      detail,
      activeNodeId,
      activeEdgeId,
      visitedNodes: Array.from(visited),
      frontierNodes: Array.from(frontier),
      pathNodes,
      acceptedEdges,
      frontierEdges,
      rejectedEdges: [],
      distances: distRecord(gScore),
      fScores: distRecord(fScore),
      structureLabel: 'Open Set (f = g + h)',
      structureItems: pqItems,
      metrics: {
        visitedCount: visited.size,
        relaxations,
        comparisons,
        totalCost: Number.isFinite(gScore.get(target) ?? Infinity)
          ? Number((gScore.get(target) ?? 0).toFixed(2))
          : null,
      },
    });
  };

  pushStep(
    'Initialize A*',
    `Source ${labels.get(source)} -> Target ${labels.get(target)}. Admissible Euclidean heuristic h(${labels.get(source)}) = ${fmtNum(h0)}.`,
    source,
    null,
    [],
    [],
  );

  while (!heap.isEmpty()) {
    const popped = heap.pop()!;
    const u = popped.value;
    if (visited.has(u)) continue;

    frontier.delete(u);
    visited.add(u);
    const gu = gScore.get(u)!;
    const fu = fScore.get(u)!;

    pushStep(
      `Expand node ${labels.get(u)}`,
      `Popped lowest f-score node ${labels.get(u)} (g=${fmtNum(gu)}, h=${fmtNum(fu - gu)}, f=${fmtNum(fu)}).`,
      u,
      parentEdge.get(u) ?? null,
    );

    if (u === target) {
      const { pathNodes, pathEdges } = reconstructPath(source, target, parentNode, parentEdge);
      const totalCost = Number(gu.toFixed(2));
      pushStep(
        `Target ${labels.get(target)} reached`,
        `Optimal path ${pathNodes.map((id) => labels.get(id)).join(' -> ')} with cost ${fmtNum(totalCost)} after visiting ${visited.size} nodes.`,
        target,
        null,
        pathNodes,
        pathEdges,
      );
      return {
        algoId: 'astar',
        steps,
        summary: `A* path ${labels.get(source)} -> ${labels.get(target)}: cost ${fmtNum(totalCost)} (${visited.size} visited)`,
        totalCost,
        negativeCycle: false,
        path: pathNodes,
        acceptedEdges: pathEdges,
        distances: distRecord(gScore),
      };
    }

    for (const edge of adj.get(u) ?? []) {
      if (visited.has(edge.to)) continue;
      comparisons++;
      const tentativeG = gu + edge.weight;
      const currentG = gScore.get(edge.to) ?? Infinity;
      if (tentativeG < currentG) {
        const h = heuristic(edge.to);
        const f = tentativeG + h;
        gScore.set(edge.to, tentativeG);
        fScore.set(edge.to, f);
        parentNode.set(edge.to, u);
        parentEdge.set(edge.to, edge.edgeId);
        frontier.add(edge.to);
        heap.push(edge.to, f);
        relaxations++;
        pushStep(
          `Update ${labels.get(u)} -> ${labels.get(edge.to)}`,
          `g[${labels.get(edge.to)}] = ${fmtNum(tentativeG)}, h = ${fmtNum(h)}, f = ${fmtNum(f)}.`,
          edge.to,
          edge.edgeId,
          [],
          Array.from(parentEdge.values()),
          [edge.edgeId],
        );
      }
    }
  }

  pushStep(
    'No path found',
    `Target ${labels.get(target)} is unreachable from ${labels.get(source)}.`,
    null,
    null,
    [],
    Array.from(parentEdge.values()),
  );

  return {
    algoId: 'astar',
    steps,
    summary: `Target ${labels.get(target)} unreachable from ${labels.get(source)}`,
    totalCost: null,
    negativeCycle: false,
    path: [],
    acceptedEdges: [],
    distances: distRecord(gScore),
  };
}

export function runBellmanFord(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const source = resolveSource(graph);
  const target = resolveTarget(graph, source);
  const labels = nodeLabelMap(graph);

  if (source === null) {
    return {
      algoId: 'bellman-ford',
      steps: [],
      summary: 'Add at least one node to run Bellman-Ford.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const directedEdges: { from: number; to: number; weight: number; id: string }[] = [];
  for (const e of graph.edges) {
    directedEdges.push({ from: e.from, to: e.to, weight: e.weight, id: e.id });
    if (!graph.directed) {
      directedEdges.push({ from: e.to, to: e.from, weight: e.weight, id: e.id });
    }
  }

  const dist = new Map<number, number>();
  const parentNode = new Map<number, number>();
  const parentEdge = new Map<number, string>();
  for (const n of graph.nodes) dist.set(n.id, Infinity);
  dist.set(source, 0);

  const nCount = graph.nodes.length;
  let relaxations = 0;
  let comparisons = 0;

  const reachedNodes = () =>
    graph.nodes.filter((n) => Number.isFinite(dist.get(n.id) ?? Infinity)).map((n) => n.id);

  const pushStep = (
    title: string,
    detail: string,
    activeNodeId: number | null,
    activeEdgeId: string | null,
    opts?: {
      pathNodes?: number[];
      acceptedEdges?: string[];
      rejectedEdges?: string[];
      negativeCycleDetected?: boolean;
      passLabel?: string;
    },
  ) => {
    const reached = reachedNodes();
    steps.push({
      index: steps.length,
      title,
      detail,
      activeNodeId,
      activeEdgeId,
      visitedNodes: reached,
      frontierNodes: activeNodeId !== null ? [activeNodeId] : [],
      pathNodes: opts?.pathNodes ?? [],
      acceptedEdges: opts?.acceptedEdges ?? Array.from(parentEdge.values()),
      frontierEdges: activeEdgeId ? [activeEdgeId] : [],
      rejectedEdges: opts?.rejectedEdges ?? [],
      distances: distRecord(dist),
      negativeCycleDetected: opts?.negativeCycleDetected,
      structureLabel: opts?.passLabel ?? 'Relaxation Passes',
      structureItems: reached.slice(0, 8).map((id) => `${labels.get(id)}: ${fmtNum(dist.get(id)!)}`),
      metrics: {
        visitedCount: reached.length,
        relaxations,
        comparisons,
        totalCost:
          !opts?.negativeCycleDetected &&
          target !== null &&
          Number.isFinite(dist.get(target) ?? Infinity)
            ? Number((dist.get(target) ?? 0).toFixed(2))
            : null,
      },
    });
  };

  pushStep(
    'Initialize Bellman-Ford',
    `Set dist[${labels.get(source)}] = 0. Will run up to ${Math.max(0, nCount - 1)} edge-relaxation passes.`,
    source,
    null,
    { acceptedEdges: [], passLabel: `Pass 0 / ${Math.max(0, nCount - 1)}` },
  );

  for (let pass = 1; pass <= nCount - 1; pass++) {
    let changed = false;
    for (const e of directedEdges) {
      const du = dist.get(e.from) ?? Infinity;
      if (!Number.isFinite(du)) continue;
      comparisons++;
      const candidate = du + e.weight;
      const dv = dist.get(e.to) ?? Infinity;
      if (candidate < dv - 1e-9) {
        dist.set(e.to, candidate);
        parentNode.set(e.to, e.from);
        parentEdge.set(e.to, e.id);
        relaxations++;
        changed = true;
        pushStep(
          `Pass ${pass}: relax ${labels.get(e.from)} -> ${labels.get(e.to)}`,
          `dist[${labels.get(e.to)}] improved ${fmtNum(dv)} -> ${fmtNum(candidate)} (w = ${fmtNum(e.weight)}).`,
          e.to,
          e.id,
          { passLabel: `Pass ${pass} / ${nCount - 1}` },
        );
      }
    }
    if (!changed) {
      pushStep(
        `Converged on pass ${pass}`,
        `No edges relaxed on pass ${pass}; stopping early.`,
        null,
        null,
        { passLabel: `Converged (pass ${pass})` },
      );
      break;
    }
  }

  // Negative cycle check
  const cycleEdges: string[] = [];
  let cycleNode: number | null = null;
  for (const e of directedEdges) {
    const du = dist.get(e.from) ?? Infinity;
    const dv = dist.get(e.to) ?? Infinity;
    if (Number.isFinite(du) && du + e.weight < dv - 1e-9) {
      cycleNode = e.to;
      cycleEdges.push(e.id);
      break;
    }
  }

  if (cycleNode !== null) {
    // Walk back nCount steps to land inside the cycle, then collect its edges
    let curr: number | undefined = cycleNode;
    for (let i = 0; i < nCount && curr !== undefined; i++) {
      curr = parentNode.get(curr);
    }
    const cycleNodes: number[] = [];
    const highlightedEdges = new Set<string>(cycleEdges);
    if (curr !== undefined) {
      const start = curr;
      let walk: number | undefined = start;
      const seen = new Set<number>();
      while (walk !== undefined && !seen.has(walk)) {
        seen.add(walk);
        cycleNodes.push(walk);
        const pe = parentEdge.get(walk);
        if (pe) highlightedEdges.add(pe);
        walk = parentNode.get(walk);
        if (walk === start) break;
      }
    }
    pushStep(
      'Negative cycle detected',
      `Pass ${nCount} still lowered distances around cycle ${cycleNodes.map((id) => labels.get(id)).reverse().join(' -> ')}. Shortest paths are undefined.`,
      cycleNode,
      cycleEdges[0] ?? null,
      {
        pathNodes: cycleNodes,
        acceptedEdges: [],
        rejectedEdges: Array.from(highlightedEdges),
        negativeCycleDetected: true,
        passLabel: 'Negative Cycle!',
      },
    );
    return {
      algoId: 'bellman-ford',
      steps,
      summary: 'Negative-weight cycle detected; shortest paths are undefined.',
      totalCost: null,
      negativeCycle: true,
      acceptedEdges: [],
      distances: distRecord(dist),
    };
  }

  const finalPath =
    target !== null
      ? reconstructPath(source, target, parentNode, parentEdge)
      : { pathNodes: [], pathEdges: Array.from(parentEdge.values()) };
  const targetDist = target !== null ? (dist.get(target) ?? Infinity) : Infinity;
  const totalCost = Number.isFinite(targetDist) ? Number(targetDist.toFixed(2)) : null;

  pushStep(
    'Bellman-Ford complete',
    totalCost !== null && target !== null
      ? `No negative cycles. Shortest path ${finalPath.pathNodes.map((id) => labels.get(id)).join(' -> ')} has cost ${fmtNum(totalCost)}.`
      : `No negative cycles detected across ${nCount} nodes.`,
    target,
    null,
    {
      pathNodes: finalPath.pathNodes,
      acceptedEdges:
        finalPath.pathEdges.length > 0 ? finalPath.pathEdges : Array.from(parentEdge.values()),
      passLabel: 'Verified (no neg cycle)',
    },
  );

  return {
    algoId: 'bellman-ford',
    steps,
    summary:
      totalCost !== null && target !== null
        ? `Bellman-Ford ${labels.get(source)} -> ${labels.get(target)}: cost ${fmtNum(totalCost)}`
        : `Bellman-Ford complete (${relaxations} relaxations)`,
    totalCost,
    negativeCycle: false,
    path: finalPath.pathNodes,
    acceptedEdges:
      finalPath.pathEdges.length > 0 ? finalPath.pathEdges : Array.from(parentEdge.values()),
    distances: distRecord(dist),
  };
}

export function runFloydWarshall(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const labels = nodeLabelMap(graph);
  const nodeIds = graph.nodes.map((n) => n.id);
  const n = nodeIds.length;
  const idxOf = new Map<number, number>(nodeIds.map((id, idx) => [id, idx]));

  if (n === 0) {
    return {
      algoId: 'floyd-warshall',
      steps: [],
      summary: 'Add nodes to run Floyd-Warshall.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const dist: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)),
  );
  const nextHop: (number | null)[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => null),
  );
  const edgeLookup = new Map<string, GraphEdge>();

  for (const e of graph.edges) {
    const u = idxOf.get(e.from);
    const v = idxOf.get(e.to);
    if (u === undefined || v === undefined) continue;
    if (e.weight < dist[u][v]) {
      dist[u][v] = e.weight;
      nextHop[u][v] = v;
      edgeLookup.set(`${e.from}->${e.to}`, e);
    }
    if (!graph.directed && e.weight < dist[v][u]) {
      dist[v][u] = e.weight;
      nextHop[v][u] = u;
      edgeLookup.set(`${e.to}->${e.from}`, e);
    }
  }

  const cloneMatrix = () => dist.map((row) => [...row]);
  let relaxations = 0;
  let comparisons = 0;

  const source = resolveSource(graph);
  const target = resolveTarget(graph, source);

  const currentPairPath = () => {
    if (source === null || target === null) return { pathNodes: [], pathEdges: [] };
    const si = idxOf.get(source);
    const ti = idxOf.get(target);
    if (si === undefined || ti === undefined || nextHop[si][ti] === null) {
      return { pathNodes: [], pathEdges: [] };
    }
    const pathNodes = [source];
    const pathEdges: string[] = [];
    let cur = si;
    let guard = 0;
    while (cur !== ti && guard++ <= n) {
      const nxt = nextHop[cur][ti];
      if (nxt === null) return { pathNodes: [], pathEdges: [] };
      const uId = nodeIds[cur];
      const vId = nodeIds[nxt];
      const edge = edgeLookup.get(`${uId}->${vId}`);
      if (edge) pathEdges.push(edge.id);
      pathNodes.push(vId);
      cur = nxt;
    }
    return cur === ti ? { pathNodes, pathEdges } : { pathNodes: [], pathEdges: [] };
  };

  steps.push({
    index: 0,
    title: 'Initialize all-pairs matrix',
    detail: `Loaded ${graph.edges.length} edges into ${n}x${n} distance matrix.`,
    activeNodeId: null,
    activeEdgeId: null,
    visitedNodes: [],
    frontierNodes: [],
    pathNodes: [],
    acceptedEdges: [],
    frontierEdges: [],
    rejectedEdges: [],
    matrix: { nodeIds, values: cloneMatrix() },
    structureLabel: 'Pivot Progress',
    structureItems: [`0 / ${n} pivots completed`],
    metrics: { visitedCount: 0, relaxations: 0, comparisons: 0, totalCost: null },
  });

  const completedPivots: number[] = [];
  for (let k = 0; k < n; k++) {
    let updatedInPivot = 0;
    for (let i = 0; i < n; i++) {
      if (!Number.isFinite(dist[i][k])) continue;
      for (let j = 0; j < n; j++) {
        if (!Number.isFinite(dist[k][j])) continue;
        comparisons++;
        const viaK = dist[i][k] + dist[k][j];
        if (viaK < dist[i][j] - 1e-9) {
          dist[i][j] = viaK;
          nextHop[i][j] = nextHop[i][k];
          relaxations++;
          updatedInPivot++;
        }
      }
    }
    completedPivots.push(nodeIds[k]);
    const pair = currentPairPath();
    const sIdx = source !== null ? idxOf.get(source) : undefined;
    const tIdx = target !== null ? idxOf.get(target) : undefined;
    const pairCost =
      sIdx !== undefined && tIdx !== undefined && Number.isFinite(dist[sIdx][tIdx])
        ? Number(dist[sIdx][tIdx].toFixed(2))
        : null;

    steps.push({
      index: steps.length,
      title: `Pivot k = ${labels.get(nodeIds[k])}`,
      detail: `Allowed paths through node ${labels.get(nodeIds[k])}; improved ${updatedInPivot} pair distance${updatedInPivot === 1 ? '' : 's'}.`,
      activeNodeId: nodeIds[k],
      activeEdgeId: null,
      visitedNodes: [...completedPivots],
      frontierNodes: [nodeIds[k]],
      pathNodes: pair.pathNodes,
      acceptedEdges: pair.pathEdges,
      frontierEdges: [],
      rejectedEdges: [],
      matrix: { nodeIds, values: cloneMatrix(), pivotK: nodeIds[k] },
      structureLabel: 'Pivot Progress',
      structureItems: [
        `Pivot ${k + 1} / ${n}: node ${labels.get(nodeIds[k])}`,
        `Improved pairs: ${updatedInPivot}`,
      ],
      metrics: {
        visitedCount: completedPivots.length,
        relaxations,
        comparisons,
        totalCost: pairCost,
      },
    });
  }

  let negativeCycle = false;
  for (let i = 0; i < n; i++) {
    if (dist[i][i] < -1e-9) {
      negativeCycle = true;
      break;
    }
  }

  const finalPair = negativeCycle ? { pathNodes: [], pathEdges: [] } : currentPairPath();
  const sIdx = source !== null ? idxOf.get(source) : undefined;
  const tIdx = target !== null ? idxOf.get(target) : undefined;
  const finalCost =
    !negativeCycle && sIdx !== undefined && tIdx !== undefined && Number.isFinite(dist[sIdx][tIdx])
      ? Number(dist[sIdx][tIdx].toFixed(2))
      : null;

  steps.push({
    index: steps.length,
    title: negativeCycle ? 'Negative cycle detected' : 'All-pairs matrix complete',
    detail: negativeCycle
      ? 'A diagonal entry dist[i][i] < 0 indicates a negative-weight cycle.'
      : finalCost !== null && source !== null && target !== null
        ? `Computed all ${n}x${n} shortest pairs. ${labels.get(source)} -> ${labels.get(target)} = ${fmtNum(finalCost)}.`
        : `Computed all ${n}x${n} shortest pair distances.`,
    activeNodeId: null,
    activeEdgeId: null,
    visitedNodes: [...nodeIds],
    frontierNodes: [],
    pathNodes: finalPair.pathNodes,
    acceptedEdges: finalPair.pathEdges,
    frontierEdges: [],
    rejectedEdges: [],
    negativeCycleDetected: negativeCycle,
    matrix: { nodeIds, values: cloneMatrix() },
    structureLabel: 'Matrix Status',
    structureItems: [negativeCycle ? 'Negative cycle on diagonal' : `${n}x${n} matrix ready`],
    metrics: {
      visitedCount: n,
      relaxations,
      comparisons,
      totalCost: finalCost,
    },
  });

  return {
    algoId: 'floyd-warshall',
    steps,
    summary: negativeCycle
      ? 'Negative cycle detected on matrix diagonal.'
      : finalCost !== null && source !== null && target !== null
        ? `All-pairs complete; ${labels.get(source)} -> ${labels.get(target)} = ${fmtNum(finalCost)}`
        : `All-pairs shortest paths computed (${n}x${n})`,
    totalCost: finalCost,
    negativeCycle,
    path: finalPair.pathNodes,
    acceptedEdges: finalPair.pathEdges,
    matrix: { nodeIds, values: cloneMatrix() },
  };
}

export function runBfs(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const source = resolveSource(graph);
  const target = resolveTarget(graph, source);
  const labels = nodeLabelMap(graph);

  if (source === null) {
    return {
      algoId: 'bfs',
      steps: [],
      summary: 'Add at least one node to run BFS.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const adj = buildAdjacency(graph);
  const visited = new Set<number>([source]);
  const dist = new Map<number, number>();
  for (const n of graph.nodes) dist.set(n.id, Infinity);
  dist.set(source, 0);

  const parentNode = new Map<number, number>();
  const parentEdge = new Map<number, string>();
  const queue: number[] = [source];
  let comparisons = 0;

  const pushStep = (
    title: string,
    detail: string,
    activeNodeId: number | null,
    activeEdgeId: string | null,
    pathNodes: number[] = [],
    acceptedEdges: string[] = Array.from(parentEdge.values()),
  ) => {
    steps.push({
      index: steps.length,
      title,
      detail,
      activeNodeId,
      activeEdgeId,
      visitedNodes: Array.from(visited),
      frontierNodes: [...queue],
      pathNodes,
      acceptedEdges,
      frontierEdges: activeEdgeId ? [activeEdgeId] : [],
      rejectedEdges: [],
      distances: distRecord(dist),
      structureLabel: 'FIFO Queue',
      structureItems: queue.slice(0, 10).map((id) => `${labels.get(id)} (hop ${dist.get(id)})`),
      metrics: {
        visitedCount: visited.size,
        relaxations: parentEdge.size,
        comparisons,
        totalCost:
          target !== null && Number.isFinite(dist.get(target) ?? Infinity)
            ? dist.get(target)!
            : null,
      },
    });
  };

  pushStep(
    'Initialize BFS',
    `Enqueue source node ${labels.get(source)} at hop depth 0 (unweighted shortest path).`,
    source,
    null,
    [],
    [],
  );

  while (queue.length > 0) {
    const u = queue.shift()!;
    const depth = dist.get(u)!;
    pushStep(
      `Dequeue ${labels.get(u)}`,
      `Exploring neighbors of ${labels.get(u)} at depth ${depth}.`,
      u,
      parentEdge.get(u) ?? null,
    );

    if (target !== null && u === target) {
      const { pathNodes, pathEdges } = reconstructPath(source, target, parentNode, parentEdge);
      pushStep(
        `Target ${labels.get(target)} found`,
        `Fewest-hop path: ${pathNodes.map((id) => labels.get(id)).join(' -> ')} (${depth} hops).`,
        target,
        null,
        pathNodes,
        pathEdges,
      );
      return {
        algoId: 'bfs',
        steps,
        summary: `BFS ${labels.get(source)} -> ${labels.get(target)}: ${depth} hops (${visited.size} visited)`,
        totalCost: depth,
        negativeCycle: false,
        path: pathNodes,
        acceptedEdges: pathEdges,
        distances: distRecord(dist),
      };
    }

    for (const edge of adj.get(u) ?? []) {
      comparisons++;
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        dist.set(edge.to, depth + 1);
        parentNode.set(edge.to, u);
        parentEdge.set(edge.to, edge.edgeId);
        queue.push(edge.to);
        pushStep(
          `Discover ${labels.get(edge.to)}`,
          `Enqueued ${labels.get(edge.to)} via ${labels.get(u)} at depth ${depth + 1}.`,
          edge.to,
          edge.edgeId,
        );
      }
    }
  }

  pushStep(
    'BFS complete',
    target !== null
      ? `Target ${labels.get(target)} is unreachable from ${labels.get(source)}.`
      : `Visited ${visited.size} reachable nodes.`,
    null,
    null,
  );

  return {
    algoId: 'bfs',
    steps,
    summary: `BFS visited ${visited.size} nodes`,
    totalCost: null,
    negativeCycle: false,
    path: [],
    acceptedEdges: Array.from(parentEdge.values()),
    distances: distRecord(dist),
  };
}

export function runDfs(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const source = resolveSource(graph);
  const target = resolveTarget(graph, source);
  const labels = nodeLabelMap(graph);

  if (source === null) {
    return {
      algoId: 'dfs',
      steps: [],
      summary: 'Add at least one node to run DFS.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const adj = buildAdjacency(graph);
  const visited = new Set<number>();
  const parentNode = new Map<number, number>();
  const parentEdge = new Map<number, string>();
  const order = new Map<number, number>();
  const stack: number[] = [source];
  let comparisons = 0;

  const pushStep = (
    title: string,
    detail: string,
    activeNodeId: number | null,
    activeEdgeId: string | null,
    pathNodes: number[] = [],
    acceptedEdges: string[] = Array.from(parentEdge.values()),
  ) => {
    steps.push({
      index: steps.length,
      title,
      detail,
      activeNodeId,
      activeEdgeId,
      visitedNodes: Array.from(visited),
      frontierNodes: [...stack],
      pathNodes,
      acceptedEdges,
      frontierEdges: activeEdgeId ? [activeEdgeId] : [],
      rejectedEdges: [],
      distances: distRecord(order),
      structureLabel: 'LIFO Stack (top ->)',
      structureItems: [...stack]
        .reverse()
        .slice(0, 10)
        .map((id) => `${labels.get(id)}`),
      metrics: {
        visitedCount: visited.size,
        relaxations: parentEdge.size,
        comparisons,
        totalCost: pathNodes.length > 0 ? pathNodes.length - 1 : null,
      },
    });
  };

  pushStep(
    'Initialize DFS',
    `Push source node ${labels.get(source)} onto the stack.`,
    source,
    null,
    [],
    [],
  );

  while (stack.length > 0) {
    const u = stack.pop()!;
    if (visited.has(u)) continue;
    visited.add(u);
    order.set(u, visited.size);

    pushStep(
      `Visit ${labels.get(u)} (#${visited.size})`,
      `Popped ${labels.get(u)} from stack.`,
      u,
      parentEdge.get(u) ?? null,
    );

    if (target !== null && u === target) {
      const { pathNodes, pathEdges } = reconstructPath(source, target, parentNode, parentEdge);
      pushStep(
        `Reached target ${labels.get(target)}`,
        `DFS path: ${pathNodes.map((id) => labels.get(id)).join(' -> ')} (${pathNodes.length - 1} edges).`,
        target,
        null,
        pathNodes,
        pathEdges,
      );
      return {
        algoId: 'dfs',
        steps,
        summary: `DFS reached ${labels.get(target)} in ${pathNodes.length - 1} edges (${visited.size} visited)`,
        totalCost: pathNodes.length - 1,
        negativeCycle: false,
        path: pathNodes,
        acceptedEdges: pathEdges,
        distances: distRecord(order),
      };
    }

    const neighbors = [...(adj.get(u) ?? [])].reverse();
    for (const edge of neighbors) {
      comparisons++;
      if (!visited.has(edge.to)) {
        if (!parentNode.has(edge.to)) {
          parentNode.set(edge.to, u);
          parentEdge.set(edge.to, edge.edgeId);
        }
        stack.push(edge.to);
      }
    }
  }

  pushStep(
    'DFS complete',
    `Explored ${visited.size} reachable nodes from ${labels.get(source)}.`,
    null,
    null,
  );

  return {
    algoId: 'dfs',
    steps,
    summary: `DFS visited ${visited.size} nodes`,
    totalCost: null,
    negativeCycle: false,
    path: [],
    acceptedEdges: Array.from(parentEdge.values()),
    distances: distRecord(order),
  };
}
