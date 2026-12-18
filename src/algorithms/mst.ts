import { AlgoResult, AlgoStep, Graph, GraphEdge } from '../graph/types';
import { MinHeap } from './heap';
import { UnionFind } from './unionFind';

function labelOf(graph: Graph): Map<number, string> {
  return new Map(graph.nodes.map((n) => [n.id, n.label]));
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, '');
}

/**
 * Deduplicates parallel directed edges into an undirected edge list for MST algorithms.
 */
function undirectedEdges(graph: Graph): GraphEdge[] {
  const best = new Map<string, GraphEdge>();
  for (const e of graph.edges) {
    const lo = Math.min(e.from, e.to);
    const hi = Math.max(e.from, e.to);
    const key = `${lo}-${hi}`;
    const existing = best.get(key);
    if (!existing || e.weight < existing.weight) {
      best.set(key, e);
    }
  }
  return Array.from(best.values());
}

export function runKruskal(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const labels = labelOf(graph);
  const nodeIds = graph.nodes.map((n) => n.id);

  if (nodeIds.length === 0) {
    return {
      algoId: 'kruskal',
      steps: [],
      summary: 'Add nodes to run Kruskal MST.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const edges = undirectedEdges(graph).sort((a, b) =>
    a.weight !== b.weight ? a.weight - b.weight : a.id.localeCompare(b.id),
  );
  const uf = new UnionFind(nodeIds);
  const accepted: string[] = [];
  const rejected: string[] = [];
  const touched = new Set<number>();
  let totalWeight = 0;
  let comparisons = 0;

  const pushStep = (
    title: string,
    detail: string,
    activeEdgeId: string | null,
    remainingIndex: number,
  ) => {
    steps.push({
      index: steps.length,
      title,
      detail,
      activeNodeId: null,
      activeEdgeId,
      visitedNodes: Array.from(touched),
      frontierNodes: [],
      pathNodes: [],
      acceptedEdges: [...accepted],
      frontierEdges: activeEdgeId ? [activeEdgeId] : [],
      rejectedEdges: [...rejected],
      components: uf.snapshot(),
      structureLabel: `Sorted Edges (${uf.componentCount} components)`,
      structureItems: edges
        .slice(remainingIndex, remainingIndex + 8)
        .map((e) => `${labels.get(e.from)}-${labels.get(e.to)} (w=${fmt(e.weight)})`),
      metrics: {
        visitedCount: touched.size,
        relaxations: accepted.length,
        comparisons,
        totalCost: Number(totalWeight.toFixed(2)),
      },
    });
  };

  pushStep(
    'Sort edges by weight',
    `Sorted ${edges.length} edges ascending. Starting with ${uf.componentCount} disjoint sets.`,
    null,
    0,
  );

  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    comparisons++;
    if (uf.union(e.from, e.to)) {
      accepted.push(e.id);
      touched.add(e.from);
      touched.add(e.to);
      totalWeight += e.weight;
      pushStep(
        `Accept ${labels.get(e.from)}-${labels.get(e.to)} (w=${fmt(e.weight)})`,
        `Merged two components; MST now has ${accepted.length} edge${accepted.length === 1 ? '' : 's'} (total ${fmt(totalWeight)}).`,
        e.id,
        i + 1,
      );
      if (accepted.length === nodeIds.length - 1) break;
    } else {
      rejected.push(e.id);
      pushStep(
        `Reject ${labels.get(e.from)}-${labels.get(e.to)} (cycle)`,
        `Nodes ${labels.get(e.from)} and ${labels.get(e.to)} are already in the same component; adding weight ${fmt(e.weight)} would form a cycle.`,
        e.id,
        i + 1,
      );
    }
  }

  const finalCost = Number(totalWeight.toFixed(2));
  const isForest = uf.componentCount > 1;
  pushStep(
    isForest ? 'Minimum Spanning Forest complete' : 'Minimum Spanning Tree complete',
    `Selected ${accepted.length} edges with total weight ${fmt(finalCost)}${isForest ? ` across ${uf.componentCount} components` : ''}.`,
    null,
    edges.length,
  );

  return {
    algoId: 'kruskal',
    steps,
    summary: `Kruskal MST weight ${fmt(finalCost)} (${accepted.length} edges)`,
    totalCost: finalCost,
    negativeCycle: false,
    acceptedEdges: accepted,
  };
}

export function runPrim(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const labels = labelOf(graph);
  const nodeIds = graph.nodes.map((n) => n.id);

  if (nodeIds.length === 0) {
    return {
      algoId: 'prim',
      steps: [],
      summary: 'Add nodes to run Prim MST.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const edges = undirectedEdges(graph);
  const adj = new Map<number, { to: number; weight: number; edgeId: string }[]>();
  for (const id of nodeIds) adj.set(id, []);
  for (const e of edges) {
    adj.get(e.from)?.push({ to: e.to, weight: e.weight, edgeId: e.id });
    adj.get(e.to)?.push({ to: e.from, weight: e.weight, edgeId: e.id });
  }

  const start =
    graph.sourceId !== null && adj.has(graph.sourceId) ? graph.sourceId : nodeIds[0];

  const inTree = new Set<number>();
  const accepted: string[] = [];
  const rejected: string[] = [];
  const heap = new MinHeap<{ from: number; to: number; weight: number; edgeId: string }>();
  let totalWeight = 0;
  let comparisons = 0;

  const pushStep = (
    title: string,
    detail: string,
    activeNodeId: number | null,
    activeEdgeId: string | null,
  ) => {
    const pqItems = heap
      .peekAllSorted(8)
      .map(
        (item) =>
          `${labels.get(item.value.from)}-${labels.get(item.value.to)} (w=${fmt(item.priority)})`,
      );
    steps.push({
      index: steps.length,
      title,
      detail,
      activeNodeId,
      activeEdgeId,
      visitedNodes: Array.from(inTree),
      frontierNodes: heap.peekAllSorted(12).map((h) => h.value.to),
      pathNodes: [],
      acceptedEdges: [...accepted],
      frontierEdges: heap.peekAllSorted(12).map((h) => h.value.edgeId),
      rejectedEdges: [...rejected],
      structureLabel: 'Cut Min-Heap',
      structureItems: pqItems,
      metrics: {
        visitedCount: inTree.size,
        relaxations: accepted.length,
        comparisons,
        totalCost: Number(totalWeight.toFixed(2)),
      },
    });
  };

  const addNodeToTree = (u: number) => {
    inTree.add(u);
    for (const neighbor of adj.get(u) ?? []) {
      if (!inTree.has(neighbor.to)) {
        heap.push({ from: u, to: neighbor.to, weight: neighbor.weight, edgeId: neighbor.edgeId }, neighbor.weight);
      }
    }
  };

  const visitComponent = (root: number, isFirst: boolean) => {
    addNodeToTree(root);
    pushStep(
      isFirst ? `Start Prim at ${labels.get(root)}` : `Jump to component ${labels.get(root)}`,
      `Added ${labels.get(root)} to tree and pushed its ${(adj.get(root) ?? []).length} incident edge(s) into the min-heap.`,
      root,
      null,
    );

    while (!heap.isEmpty()) {
      const top = heap.pop()!;
      const { from, to, weight, edgeId } = top.value;
      comparisons++;
      if (inTree.has(to)) {
        if (!accepted.includes(edgeId) && !rejected.includes(edgeId)) {
          rejected.push(edgeId);
        }
        continue;
      }
      accepted.push(edgeId);
      totalWeight += weight;
      addNodeToTree(to);
      pushStep(
        `Grow tree via ${labels.get(from)}-${labels.get(to)}`,
        `Selected cheapest crossing edge (w=${fmt(weight)}). Tree cost = ${fmt(totalWeight)}.`,
        to,
        edgeId,
      );
    }
  };

  visitComponent(start, true);
  // Handle disconnected graphs cleanly (minimum spanning forest)
  for (const id of nodeIds) {
    if (!inTree.has(id)) {
      visitComponent(id, false);
    }
  }

  const finalCost = Number(totalWeight.toFixed(2));
  pushStep(
    'Prim MST complete',
    `Selected ${accepted.length} edges with total weight ${fmt(finalCost)}.`,
    null,
    null,
  );

  return {
    algoId: 'prim',
    steps,
    summary: `Prim MST weight ${fmt(finalCost)} (${accepted.length} edges)`,
    totalCost: finalCost,
    negativeCycle: false,
    acceptedEdges: accepted,
  };
}

export function runBoruvka(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const labels = labelOf(graph);
  const nodeIds = graph.nodes.map((n) => n.id);

  if (nodeIds.length === 0) {
    return {
      algoId: 'boruvka',
      steps: [],
      summary: 'Add nodes to run Boruvka MST.',
      totalCost: null,
      negativeCycle: false,
      acceptedEdges: [],
    };
  }

  const edges = undirectedEdges(graph);
  const uf = new UnionFind(nodeIds);
  const accepted: string[] = [];
  const acceptedSet = new Set<string>();
  const touched = new Set<number>();
  let totalWeight = 0;
  let comparisons = 0;
  let round = 0;

  const edgeBetter = (a: GraphEdge, b: GraphEdge): boolean => {
    if (a.weight !== b.weight) return a.weight < b.weight;
    return a.id.localeCompare(b.id) < 0;
  };

  steps.push({
    index: 0,
    title: 'Initialize Boruvka',
    detail: `Starting with ${uf.componentCount} single-node components. Each round picks every component's cheapest outgoing edge in parallel.`,
    activeNodeId: null,
    activeEdgeId: null,
    visitedNodes: [],
    frontierNodes: [],
    pathNodes: [],
    acceptedEdges: [],
    frontierEdges: [],
    rejectedEdges: [],
    components: uf.snapshot(),
    structureLabel: 'Boruvka Rounds',
    structureItems: [`Components: ${uf.componentCount}`],
    metrics: { visitedCount: 0, relaxations: 0, comparisons: 0, totalCost: 0 },
  });

  while (uf.componentCount > 1) {
    round++;
    const cheapest = new Map<number, GraphEdge>();

    for (const e of edges) {
      const rootU = uf.find(e.from);
      const rootV = uf.find(e.to);
      comparisons++;
      if (rootU === rootV) continue;

      const curU = cheapest.get(rootU);
      if (!curU || edgeBetter(e, curU)) cheapest.set(rootU, e);

      const curV = cheapest.get(rootV);
      if (!curV || edgeBetter(e, curV)) cheapest.set(rootV, e);
    }

    if (cheapest.size === 0) break;

    const roundCandidates = Array.from(new Set(cheapest.values()));
    steps.push({
      index: steps.length,
      title: `Round ${round}: pick cheapest outgoing edges`,
      detail: `Identified ${roundCandidates.length} minimum outgoing edge${roundCandidates.length === 1 ? '' : 's'} across ${uf.componentCount} components.`,
      activeNodeId: null,
      activeEdgeId: null,
      visitedNodes: Array.from(touched),
      frontierNodes: [],
      pathNodes: [],
      acceptedEdges: [...accepted],
      frontierEdges: roundCandidates.map((e) => e.id),
      rejectedEdges: [],
      components: uf.snapshot(),
      structureLabel: `Round ${round} Candidates`,
      structureItems: roundCandidates
        .slice(0, 8)
        .map((e) => `${labels.get(e.from)}-${labels.get(e.to)} (w=${fmt(e.weight)})`),
      metrics: {
        visitedCount: touched.size,
        relaxations: accepted.length,
        comparisons,
        totalCost: Number(totalWeight.toFixed(2)),
      },
    });

    let mergedAny = false;
    const roundAccepted: string[] = [];
    for (const e of roundCandidates) {
      if (uf.union(e.from, e.to)) {
        if (!acceptedSet.has(e.id)) {
          acceptedSet.add(e.id);
          accepted.push(e.id);
          roundAccepted.push(e.id);
          touched.add(e.from);
          touched.add(e.to);
          totalWeight += e.weight;
          mergedAny = true;
        }
      }
    }

    if (!mergedAny) break;

    steps.push({
      index: steps.length,
      title: `Round ${round}: merge components`,
      detail: `Added ${roundAccepted.length} edge${roundAccepted.length === 1 ? '' : 's'}; remaining components: ${uf.componentCount}. Total weight = ${fmt(totalWeight)}.`,
      activeNodeId: null,
      activeEdgeId: roundAccepted[0] ?? null,
      visitedNodes: Array.from(touched),
      frontierNodes: [],
      pathNodes: [],
      acceptedEdges: [...accepted],
      frontierEdges: roundAccepted,
      rejectedEdges: [],
      components: uf.snapshot(),
      structureLabel: `After Round ${round}`,
      structureItems: [
        `Components left: ${uf.componentCount}`,
        `Edges added: ${roundAccepted.length}`,
      ],
      metrics: {
        visitedCount: touched.size,
        relaxations: accepted.length,
        comparisons,
        totalCost: Number(totalWeight.toFixed(2)),
      },
    });
  }

  const finalCost = Number(totalWeight.toFixed(2));
  steps.push({
    index: steps.length,
    title: 'Boruvka MST complete',
    detail: `Finished in ${round} parallel round${round === 1 ? '' : 's'}. Total MST weight = ${fmt(finalCost)} (${accepted.length} edges).`,
    activeNodeId: null,
    activeEdgeId: null,
    visitedNodes: Array.from(touched),
    frontierNodes: [],
    pathNodes: [],
    acceptedEdges: [...accepted],
    frontierEdges: [],
    rejectedEdges: [],
    components: uf.snapshot(),
    structureLabel: 'Summary',
    structureItems: [`Rounds: ${round}`, `Total weight: ${fmt(finalCost)}`],
    metrics: {
      visitedCount: touched.size,
      relaxations: accepted.length,
      comparisons,
      totalCost: finalCost,
    },
  });

  return {
    algoId: 'boruvka',
    steps,
    summary: `Boruvka MST weight ${fmt(finalCost)} in ${round} rounds`,
    totalCost: finalCost,
    negativeCycle: false,
    acceptedEdges: accepted,
  };
}
