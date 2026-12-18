import { Graph, GraphEdge, GraphNode, makeEdgeId, roundedCoordWeight } from './types';
import { parseGraphText } from './netsimParser';
import input10Raw from '../../samples/input10.txt?raw';
import input20Raw from '../../samples/input20.txt?raw';
import input50Raw from '../../samples/input50.txt?raw';

export interface PresetDescriptor {
  id: string;
  label: string;
  description: string;
  recommendedAlgo?: string;
  build: () => Graph;
}

function addUndirectedEdge(
  edges: GraphEdge[],
  seen: Set<string>,
  nodes: Map<number, GraphNode>,
  u: number,
  v: number,
  customWeight?: number,
): void {
  const id = makeEdgeId(u, v, false);
  if (seen.has(id) || u === v) return;
  const a = nodes.get(u);
  const b = nodes.get(v);
  if (!a || !b) return;
  seen.add(id);
  edges.push({
    id,
    from: Math.min(u, v),
    to: Math.max(u, v),
    weight: customWeight ?? roundedCoordWeight(a, b),
  });
}

/**
 * 25-node Euclidean road network with a central barrier gap so A* visibly
 * outperforms Dijkstra in Race Mode while keeping every edge weight proportional
 * to pixel distance.
 */
export function buildCityGridPreset(): Graph {
  const cols = 6;
  const rows = 5;
  const nodes: GraphNode[] = [];
  const nodeMap = new Map<number, GraphNode>();

  // Skip 3 middle cells to form a visual obstacle / canyon
  const skipped = new Set(['2,1', '2,2', '2,3', '3,1', '3,2']);
  const jitterX = [0, 14, -12, 10, -14, 6];
  const jitterY = [0, -10, 12, -8, 10];

  let nextId = 0;
  const gridIds = new Map<string, number>();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${c},${r}`;
      if (skipped.has(key)) continue;
      const x = 95 + c * 158 + jitterX[(c + r) % jitterX.length];
      const y = 78 + r * 116 + jitterY[(r + c * 2) % jitterY.length];
      const node: GraphNode = { id: nextId, label: String(nextId), x, y };
      nodes.push(node);
      nodeMap.set(nextId, node);
      gridIds.set(key, nextId);
      nextId++;
    }
  }

  const edges: GraphEdge[] = [];
  const seen = new Set<string>();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = gridIds.get(`${c},${r}`);
      if (u === undefined) continue;
      const neighbors: [number, number][] = [
        [c + 1, r],
        [c, r + 1],
      ];
      // Add alternating single diagonals per cell so edges stay planar (no X-crossings)
      if ((c + r) % 2 === 0) {
        neighbors.push([c + 1, r + 1]);
      } else {
        neighbors.push([c + 1, r - 1]);
      }
      for (const [nc, nr] of neighbors) {
        const v = gridIds.get(`${nc},${nr}`);
        if (v !== undefined) {
          addUndirectedEdge(edges, seen, nodeMap, u, v);
        }
      }
    }
  }

  const sourceId = gridIds.get('0,2') ?? nodes[0].id;
  const targetId = gridIds.get('5,1') ?? nodes[nodes.length - 1].id;

  return {
    nodes,
    edges,
    directed: false,
    sourceId,
    targetId,
  };
}

/**
 * 14-node regional mesh well-suited to Kruskal, Prim, and Boruvka MST demos.
 */
export function buildMstNetworkPreset(): Graph {
  const coords: [number, number][] = [
    [110, 290], // 0
    [215, 130], // 1
    [225, 455], // 2
    [350, 255], // 3
    [375, 95],  // 4
    [395, 480], // 5
    [500, 325], // 6
    [525, 165], // 7
    [575, 475], // 8
    [665, 95],  // 9
    [690, 290], // 10
    [740, 465], // 11
    [835, 185], // 12
    [875, 355], // 13
  ];

  const nodes: GraphNode[] = coords.map(([x, y], id) => ({
    id,
    label: String(id),
    x,
    y,
  }));

  const rawEdges: [number, number, number][] = [
    [0, 1, 7],
    [0, 2, 6],
    [0, 3, 9],
    [1, 3, 5],
    [1, 4, 4],
    [2, 3, 8],
    [2, 5, 5],
    [3, 4, 6],
    [3, 6, 4],
    [3, 7, 11],
    [4, 7, 7],
    [4, 9, 10],
    [5, 6, 6],
    [5, 8, 3],
    [6, 7, 5],
    [6, 8, 7],
    [6, 10, 6],
    [7, 9, 4],
    [7, 10, 8],
    [8, 10, 9],
    [8, 11, 5],
    [9, 12, 6],
    [10, 11, 6],
    [10, 12, 5],
    [10, 13, 7],
    [11, 13, 4],
    [12, 13, 6],
  ];

  const edges: GraphEdge[] = rawEdges.map(([u, v, weight]) => ({
    id: makeEdgeId(u, v, false),
    from: u,
    to: v,
    weight,
  }));

  return {
    nodes,
    edges,
    directed: false,
    sourceId: 0,
    targetId: 13,
  };
}

/**
 * Directed graph with negative edge weights (no negative cycle) for Bellman-Ford
 * and Floyd-Warshall.
 */
export function buildNegativeWeightPreset(): Graph {
  const coords: [number, number][] = [
    [120, 300], // 0
    [300, 135], // 1
    [300, 455], // 2
    [500, 220], // 3
    [500, 430], // 4
    [700, 145], // 5
    [710, 375], // 6
    [870, 275], // 7
  ];
  const nodes: GraphNode[] = coords.map(([x, y], id) => ({
    id,
    label: String(id),
    x,
    y,
  }));

  const rawEdges: [number, number, number][] = [
    [0, 1, 6],
    [0, 2, 5],
    [1, 3, -2],
    [1, 5, 4],
    [2, 1, -3],
    [2, 4, 4],
    [3, 4, 2],
    [3, 5, 3],
    [3, 6, 5],
    [4, 6, -4],
    [5, 7, 3],
    [6, 5, 2],
    [6, 7, 4],
  ];

  return {
    nodes,
    edges: rawEdges.map(([from, to, weight]) => ({
      id: makeEdgeId(from, to, true),
      from,
      to,
      weight,
    })),
    directed: true,
    sourceId: 0,
    targetId: 7,
  };
}

/**
 * Directed graph containing a reachable negative cycle (2 -> 3 -> 4 -> 2 sum = -2).
 */
export function buildNegativeCyclePreset(): Graph {
  const coords: [number, number][] = [
    [130, 300], // 0
    [310, 165], // 1
    [325, 430], // 2
    [540, 260], // 3
    [555, 465], // 4
    [770, 185], // 5
    [825, 390], // 6
  ];
  const nodes: GraphNode[] = coords.map(([x, y], id) => ({
    id,
    label: String(id),
    x,
    y,
  }));

  const rawEdges: [number, number, number][] = [
    [0, 1, 4],
    [0, 2, 3],
    [1, 3, 2],
    [1, 5, 5],
    [2, 3, 2],
    [3, 4, -5],
    [4, 2, 1], // Cycle 2 -> 3 -> 4 -> 2 has weight 2 - 5 + 1 = -2
    [3, 5, 4],
    [4, 6, 6],
    [5, 6, 3],
  ];

  return {
    nodes,
    edges: rawEdges.map(([from, to, weight]) => ({
      id: makeEdgeId(from, to, true),
      from,
      to,
      weight,
    })),
    directed: true,
    sourceId: 0,
    targetId: 6,
  };
}

/**
 * Three tightly knit communities linked by sparse bridges to showcase
 * Local & Global Clustering Coefficients.
 */
export function buildClusteredNetworkPreset(): Graph {
  const coords: [number, number][] = [
    // Left clique (0..4)
    [160, 155],
    [275, 130],
    [125, 290],
    [280, 275],
    [205, 385],
    // Central hub / bridge (5..9)
    [465, 200],
    [515, 325],
    [430, 445],
    [595, 145],
    [605, 445],
    // Right clique (10..14)
    [760, 155],
    [865, 235],
    [735, 315],
    [855, 395],
    [765, 470],
  ];

  const nodes: GraphNode[] = coords.map(([x, y], id) => ({
    id,
    label: String(id),
    x,
    y,
  }));
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const pairs: [number, number][] = [
    // Left dense cluster
    [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [2, 4], [3, 4], [1, 2],
    // Bridges to middle
    [1, 5], [3, 6], [4, 7],
    // Middle sparse connectors
    [5, 6], [5, 8], [6, 7], [6, 9], [8, 10], [6, 12], [9, 14],
    // Right dense cluster
    [10, 11], [10, 12], [11, 12], [11, 13], [12, 13], [12, 14], [13, 14],
  ];

  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  for (const [u, v] of pairs) {
    addUndirectedEdge(edges, seen, nodeMap, u, v);
  }

  return {
    nodes,
    edges,
    directed: false,
    sourceId: 0,
    targetId: 13,
  };
}

/**
 * Generates a fresh connected planar-ish Euclidean graph with configurable size.
 */
export function generateRandomGraph(nodeCount = 16, directed = false): Graph {
  const clamped = Math.max(5, Math.min(40, Math.round(nodeCount)));
  const nodes: GraphNode[] = [];
  const minSpacing = clamped > 24 ? 72 : 95;

  for (let i = 0; i < clamped; i++) {
    let x = 100 + Math.random() * 780;
    let y = 75 + Math.random() * 440;
    for (let attempt = 0; attempt < 60; attempt++) {
      const cx = 85 + Math.random() * 810;
      const cy = 65 + Math.random() * 460;
      const tooClose = nodes.some((n) => Math.hypot(n.x - cx, n.y - cy) < minSpacing);
      if (!tooClose) {
        x = cx;
        y = cy;
        break;
      }
    }
    nodes.push({ id: i, label: String(i), x: Math.round(x), y: Math.round(y) });
  }

  // Sort left-to-right so source/target feel natural
  nodes.sort((a, b) => a.x - b.x);
  nodes.forEach((n, idx) => {
    n.id = idx;
    n.label = String(idx);
  });

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const edges: GraphEdge[] = [];
  const seen = new Set<string>();

  const addEdge = (u: number, v: number) => {
    const id = makeEdgeId(u, v, directed);
    if (seen.has(id) || u === v) return;
    const a = nodeMap.get(u)!;
    const b = nodeMap.get(v)!;
    seen.add(id);
    edges.push({
      id,
      from: directed ? u : Math.min(u, v),
      to: directed ? v : Math.max(u, v),
      weight: roundedCoordWeight(a, b),
    });
  };

  // Connect each node to its 2-3 nearest spatial neighbors
  for (const n of nodes) {
    const nearest = nodes
      .filter((other) => other.id !== n.id)
      .sort((a, b) => Math.hypot(a.x - n.x, a.y - n.y) - Math.hypot(b.x - n.x, b.y - n.y))
      .slice(0, 3);
    const keep = 2 + (Math.random() < 0.45 ? 1 : 0);
    for (let k = 0; k < Math.min(keep, nearest.length); k++) {
      const target = nearest[k];
      if (directed) {
        // Bias edge direction left-to-right so target stays reachable
        if (n.x <= target.x) addEdge(n.id, target.id);
        else addEdge(target.id, n.id);
      } else {
        addEdge(n.id, target.id);
      }
    }
  }

  // Guarantee connectivity via simple chain fallback on disconnected components
  const visited = new Set<number>();
  const dfs = (u: number) => {
    visited.add(u);
    for (const e of edges) {
      if (e.from === u && !visited.has(e.to)) dfs(e.to);
      if (!directed && e.to === u && !visited.has(e.from)) dfs(e.from);
    }
  };
  dfs(0);
  for (let i = 1; i < nodes.length; i++) {
    if (!visited.has(i)) {
      // Connect to closest already-visited node
      let best = 0;
      let bestDist = Infinity;
      for (const v of visited) {
        const d = Math.hypot(nodes[v].x - nodes[i].x, nodes[v].y - nodes[i].y);
        if (d < bestDist) {
          bestDist = d;
          best = v;
        }
      }
      addEdge(best, i);
      dfs(i);
    }
  }

  return {
    nodes,
    edges,
    directed,
    sourceId: 0,
    targetId: nodes.length - 1,
  };
}

export const PRESETS: PresetDescriptor[] = [
  {
    id: 'city-grid',
    label: 'City Grid (Obstacle)',
    description: '25-node planar Euclidean road grid with a central obstacle.',
    recommendedAlgo: 'astar',
    build: buildCityGridPreset,
  },
  {
    id: 'mst-network',
    label: 'Regional Mesh (14 nodes)',
    description: '14-node weighted network built for spanning tree and routing demos.',
    recommendedAlgo: 'kruskal',
    build: buildMstNetworkPreset,
  },
  {
    id: 'negative-weights',
    label: 'Negative Weights (Directed)',
    description: '8-node directed graph with negative edges for Bellman-Ford and Floyd-Warshall.',
    recommendedAlgo: 'bellman-ford',
    build: buildNegativeWeightPreset,
  },
  {
    id: 'negative-cycle',
    label: 'Negative Cycle (Directed)',
    description: '7-node directed graph containing a reachable negative cycle.',
    recommendedAlgo: 'bellman-ford',
    build: buildNegativeCyclePreset,
  },
  {
    id: 'social-clusters',
    label: 'Clustered Communities',
    description: '15-node graph with dense cliques and sparse bridges for clustering analysis.',
    recommendedAlgo: 'clustering',
    build: buildClusteredNetworkPreset,
  },
  {
    id: 'netsim-10',
    label: 'NETSIM input10.txt',
    description: 'Original 10-node coursework benchmark parsed directly in the browser.',
    recommendedAlgo: 'dijkstra',
    build: () => parseGraphText(input10Raw).graph,
  },
  {
    id: 'netsim-20',
    label: 'NETSIM input20.txt',
    description: 'Original 20-node coursework benchmark.',
    recommendedAlgo: 'kruskal',
    build: () => parseGraphText(input20Raw).graph,
  },
  {
    id: 'netsim-50',
    label: 'NETSIM input50.txt',
    description: 'Original 50-node coursework benchmark.',
    recommendedAlgo: 'boruvka',
    build: () => parseGraphText(input50Raw).graph,
  },
];
