import { AlgoResult, AlgoStep, Graph, Triangle } from '../graph/types';

/**
 * Computes exact undirected local clustering coefficient for each node:
 *   C(v) = 2 * T(v) / (deg(v) * (deg(v) - 1))
 * where T(v) is the number of closed triangles incident to v.
 */
export function runClusteringCoefficient(graph: Graph): AlgoResult {
  const steps: AlgoStep[] = [];
  const labels = new Map(graph.nodes.map((n) => [n.id, n.label]));

  if (graph.nodes.length === 0) {
    return {
      algoId: 'clustering',
      steps: [],
      summary: 'Add nodes to compute clustering coefficients.',
      totalCost: null,
      negativeCycle: false,
      averageClustering: 0,
      acceptedEdges: [],
    };
  }

  // Build undirected neighbor sets and edge lookup
  const neighbors = new Map<number, Set<number>>();
  const edgeBetween = new Map<string, string>();
  for (const n of graph.nodes) neighbors.set(n.id, new Set());
  for (const e of graph.edges) {
    if (e.from === e.to) continue;
    neighbors.get(e.from)?.add(e.to);
    neighbors.get(e.to)?.add(e.from);
    const key = `${Math.min(e.from, e.to)}-${Math.max(e.from, e.to)}`;
    if (!edgeBetween.has(key)) edgeBetween.set(key, e.id);
  }

  const clustering: Record<number, number> = {};
  const allTrianglesMap = new Map<string, Triangle>();
  const visited: number[] = [];
  let comparisons = 0;

  steps.push({
    index: 0,
    title: 'Initialize Clustering Analysis',
    detail: `For each node v, count closed triangles among its k neighbors: C(v) = 2T / (k(k-1)).`,
    activeNodeId: null,
    activeEdgeId: null,
    visitedNodes: [],
    frontierNodes: [],
    pathNodes: [],
    acceptedEdges: [],
    frontierEdges: [],
    rejectedEdges: [],
    clustering: {},
    triangles: [],
    structureLabel: 'Local C(v)',
    structureItems: ['Scanning nodes...'],
    metrics: { visitedCount: 0, relaxations: 0, comparisons: 0, totalCost: 0 },
  });

  for (const node of graph.nodes) {
    const nbrs = Array.from(neighbors.get(node.id) ?? []).sort((a, b) => a - b);
    const k = nbrs.length;
    const nodeTriangles: Triangle[] = [];
    const triangleEdges = new Set<string>();

    if (k >= 2) {
      for (let i = 0; i < k; i++) {
        for (let j = i + 1; j < k; j++) {
          comparisons++;
          const u = nbrs[i];
          const w = nbrs[j];
          if (neighbors.get(u)?.has(w)) {
            const tri: Triangle = { a: node.id, b: u, c: w };
            nodeTriangles.push(tri);
            const sortedKey = [node.id, u, w].sort((x, y) => x - y).join('-');
            if (!allTrianglesMap.has(sortedKey)) {
              allTrianglesMap.set(sortedKey, tri);
            }
            const e1 = edgeBetween.get(`${Math.min(node.id, u)}-${Math.max(node.id, u)}`);
            const e2 = edgeBetween.get(`${Math.min(node.id, w)}-${Math.max(node.id, w)}`);
            const e3 = edgeBetween.get(`${Math.min(u, w)}-${Math.max(u, w)}`);
            if (e1) triangleEdges.add(e1);
            if (e2) triangleEdges.add(e2);
            if (e3) triangleEdges.add(e3);
          }
        }
      }
    }

    const possiblePairs = (k * (k - 1)) / 2;
    const coeff = possiblePairs > 0 ? nodeTriangles.length / possiblePairs : 0;
    clustering[node.id] = Number(coeff.toFixed(4));
    visited.push(node.id);

    const runningAvg =
      Object.values(clustering).reduce((acc, v) => acc + v, 0) / visited.length;

    steps.push({
      index: steps.length,
      title: `Inspect node ${labels.get(node.id)} (C = ${coeff.toFixed(2)})`,
      detail:
        k < 2
          ? `Degree k=${k}; fewer than 2 neighbors so C(${labels.get(node.id)}) = 0.00.`
          : `Degree k=${k}; found ${nodeTriangles.length} / ${possiblePairs} closed neighbor pairs -> C(${labels.get(node.id)}) = ${coeff.toFixed(3)}.`,
      activeNodeId: node.id,
      activeEdgeId: null,
      visitedNodes: [...visited],
      frontierNodes: nbrs,
      pathNodes: [],
      acceptedEdges: Array.from(triangleEdges),
      frontierEdges: [],
      rejectedEdges: [],
      clustering: { ...clustering },
      triangles: nodeTriangles,
      structureLabel: `Triangles for ${labels.get(node.id)}`,
      structureItems:
        nodeTriangles.length > 0
          ? nodeTriangles
              .slice(0, 8)
              .map((t) => `(${labels.get(t.a)}, ${labels.get(t.b)}, ${labels.get(t.c)})`)
          : ['No closed triangles'],
      metrics: {
        visitedCount: visited.length,
        relaxations: allTrianglesMap.size,
        comparisons,
        totalCost: Number(runningAvg.toFixed(3)),
      },
    });
  }

  const values = Object.values(clustering);
  const average = values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  const roundedAvg = Number(average.toFixed(4));

  const allTriangleEdges = new Set<string>();
  for (const t of allTrianglesMap.values()) {
    const pairs: [number, number][] = [
      [t.a, t.b],
      [t.b, t.c],
      [t.a, t.c],
    ];
    for (const [u, v] of pairs) {
      const id = edgeBetween.get(`${Math.min(u, v)}-${Math.max(u, v)}`);
      if (id) allTriangleEdges.add(id);
    }
  }

  steps.push({
    index: steps.length,
    title: 'Clustering analysis complete',
    detail: `Average clustering coefficient = ${roundedAvg.toFixed(3)} across ${graph.nodes.length} nodes (${allTrianglesMap.size} unique triangles).`,
    activeNodeId: null,
    activeEdgeId: null,
    visitedNodes: [...visited],
    frontierNodes: [],
    pathNodes: [],
    acceptedEdges: Array.from(allTriangleEdges),
    frontierEdges: [],
    rejectedEdges: [],
    clustering: { ...clustering },
    triangles: Array.from(allTrianglesMap.values()),
    structureLabel: 'Global Stats',
    structureItems: [
      `Average C: ${roundedAvg.toFixed(3)}`,
      `Unique triangles: ${allTrianglesMap.size}`,
    ],
    metrics: {
      visitedCount: visited.length,
      relaxations: allTrianglesMap.size,
      comparisons,
      totalCost: Number(roundedAvg.toFixed(3)),
    },
  });

  return {
    algoId: 'clustering',
    steps,
    summary: `Avg clustering C = ${roundedAvg.toFixed(3)} (${allTrianglesMap.size} triangles)`,
    totalCost: Number(roundedAvg.toFixed(3)),
    averageClustering: roundedAvg,
    negativeCycle: false,
    acceptedEdges: Array.from(allTriangleEdges),
  };
}
