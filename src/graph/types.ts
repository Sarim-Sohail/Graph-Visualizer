export interface GraphNode {
  id: number;
  label: string;
  /** World coordinates in [0, 1000] x [0, 640] (arbitrary world space supported) */
  x: number;
  y: number;
}

export interface GraphEdge {
  id: string;
  from: number;
  to: number;
  weight: number;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  directed: boolean;
  sourceId: number | null;
  targetId: number | null;
}

export type AlgoCategory = 'shortest-path' | 'traversal' | 'mst' | 'analysis';

export type AlgoId =
  | 'astar'
  | 'dijkstra'
  | 'bellman-ford'
  | 'floyd-warshall'
  | 'bfs'
  | 'dfs'
  | 'kruskal'
  | 'prim'
  | 'boruvka'
  | 'clustering';

export interface AlgoMeta {
  id: AlgoId;
  name: string;
  shortName: string;
  category: AlgoCategory;
  complexity: string;
  supportsDirected: boolean;
  supportsNegativeWeights: boolean;
  usesTarget: boolean;
  usesSource: boolean;
  summary: string;
}

export interface AlgoMetrics {
  visitedCount: number;
  relaxations: number;
  comparisons: number;
  totalCost: number | null;
}

export interface Triangle {
  a: number;
  b: number;
  c: number;
}

export interface AlgoStep {
  index: number;
  title: string;
  detail: string;
  activeNodeId?: number | null;
  activeEdgeId?: string | null;
  visitedNodes: number[];
  frontierNodes: number[];
  pathNodes: number[];
  acceptedEdges: string[];
  frontierEdges: string[];
  rejectedEdges: string[];
  /** Node-level distances (shortest path / traversal) */
  distances?: Record<number, number>;
  /** Heuristic f-scores for A* */
  fScores?: Record<number, number>;
  /** Component root per node (Kruskal / Boruvka) */
  components?: Record<number, number>;
  /** Local clustering coefficient per node */
  clustering?: Record<number, number>;
  /** Highlighted triangles for clustering coefficient */
  triangles?: Triangle[];
  /** Priority queue / queue / stack preview items */
  structureLabel?: string;
  structureItems?: string[];
  /** All-pairs distance matrix snapshot for Floyd-Warshall */
  matrix?: {
    nodeIds: number[];
    values: number[][];
    pivotK?: number;
  };
  /** Negative cycle flag for Bellman-Ford / Floyd-Warshall */
  negativeCycleDetected?: boolean;
  metrics: AlgoMetrics;
}

export interface AlgoResult {
  algoId: AlgoId;
  steps: AlgoStep[];
  summary: string;
  totalCost: number | null;
  negativeCycle: boolean;
  /** Average clustering coefficient when running clustering */
  averageClustering?: number;
  /** Final path node sequence when applicable */
  path?: number[];
  /** Final accepted edge ids (MST or shortest path tree) */
  acceptedEdges: string[];
  /** Final distances map when applicable */
  distances?: Record<number, number>;
  /** All-pairs distance matrix for Floyd-Warshall */
  matrix?: {
    nodeIds: number[];
    values: number[][];
  };
}

export function makeEdgeId(from: number, to: number, directed: boolean): string {
  if (directed) return `${from}->${to}`;
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  return `${lo}-${hi}`;
}

export function cloneGraph(graph: Graph): Graph {
  return {
    directed: graph.directed,
    sourceId: graph.sourceId,
    targetId: graph.targetId,
    nodes: graph.nodes.map((n) => ({ ...n })),
    edges: graph.edges.map((e) => ({ ...e })),
  };
}

export function euclideanDistance(a: GraphNode, b: GraphNode): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/** Scale factor used when deriving Euclidean edge weights from canvas coordinates */
export const COORD_WEIGHT_SCALE = 0.05;

export function roundedCoordWeight(a: GraphNode, b: GraphNode): number {
  return Math.max(1, Math.round(euclideanDistance(a, b) * COORD_WEIGHT_SCALE * 10) / 10);
}
