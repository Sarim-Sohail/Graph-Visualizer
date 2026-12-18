import { AlgoId, AlgoMeta, AlgoResult, Graph } from '../graph/types';
import { runClusteringCoefficient } from './clustering';
import { runBoruvka, runKruskal, runPrim } from './mst';
import {
  runAStar,
  runBellmanFord,
  runBfs,
  runDfs,
  runDijkstra,
  runFloydWarshall,
} from './shortestPath';

export const ALGORITHMS: AlgoMeta[] = [
  {
    id: 'astar',
    name: 'A* Search',
    shortName: 'A*',
    category: 'shortest-path',
    complexity: 'O((V + E) log V)',
    supportsDirected: true,
    supportsNegativeWeights: false,
    usesSource: true,
    usesTarget: true,
    summary: 'Goal-directed shortest path using an admissible Euclidean heuristic.',
  },
  {
    id: 'dijkstra',
    name: 'Dijkstra',
    shortName: 'Dijkstra',
    category: 'shortest-path',
    complexity: 'O((V + E) log V)',
    supportsDirected: true,
    supportsNegativeWeights: false,
    usesSource: true,
    usesTarget: true,
    summary: 'Greedy shortest path with a binary min-heap for non-negative weights.',
  },
  {
    id: 'bellman-ford',
    name: 'Bellman-Ford',
    shortName: 'Bellman-Ford',
    category: 'shortest-path',
    complexity: 'O(V * E)',
    supportsDirected: true,
    supportsNegativeWeights: true,
    usesSource: true,
    usesTarget: true,
    summary: 'Handles negative edge weights and detects reachable negative cycles.',
  },
  {
    id: 'floyd-warshall',
    name: 'Floyd-Warshall',
    shortName: 'Floyd-Warshall',
    category: 'shortest-path',
    complexity: 'O(V^3)',
    supportsDirected: true,
    supportsNegativeWeights: true,
    usesSource: true,
    usesTarget: true,
    summary: 'Dynamic programming all-pairs shortest path distance matrix.',
  },
  {
    id: 'bfs',
    name: 'Breadth-First Search',
    shortName: 'BFS',
    category: 'traversal',
    complexity: 'O(V + E)',
    supportsDirected: true,
    supportsNegativeWeights: true,
    usesSource: true,
    usesTarget: true,
    summary: 'Level-order traversal finding minimum-hop paths in unweighted graphs.',
  },
  {
    id: 'dfs',
    name: 'Depth-First Search',
    shortName: 'DFS',
    category: 'traversal',
    complexity: 'O(V + E)',
    supportsDirected: true,
    supportsNegativeWeights: true,
    usesSource: true,
    usesTarget: true,
    summary: 'Stack-driven deep traversal exploring branches before backtracking.',
  },
  {
    id: 'kruskal',
    name: 'Kruskal MST',
    shortName: 'Kruskal',
    category: 'mst',
    complexity: 'O(E log E)',
    supportsDirected: false,
    supportsNegativeWeights: true,
    usesSource: false,
    usesTarget: false,
    summary: 'Sorts edges globally and merges components with Disjoint-Set Union.',
  },
  {
    id: 'prim',
    name: 'Prim MST',
    shortName: 'Prim',
    category: 'mst',
    complexity: 'O((V + E) log V)',
    supportsDirected: false,
    supportsNegativeWeights: true,
    usesSource: true,
    usesTarget: false,
    summary: 'Grows a spanning tree from the source by picking the cheapest cut edge.',
  },
  {
    id: 'boruvka',
    name: 'Boruvka MST',
    shortName: 'Boruvka',
    category: 'mst',
    complexity: 'O(E log V)',
    supportsDirected: false,
    supportsNegativeWeights: true,
    usesSource: false,
    usesTarget: false,
    summary: 'Merges every component along its cheapest outgoing edge in parallel rounds.',
  },
  {
    id: 'clustering',
    name: 'Clustering Coefficient',
    shortName: 'Clustering',
    category: 'analysis',
    complexity: 'O(sum deg(v)^2)',
    supportsDirected: false,
    supportsNegativeWeights: true,
    usesSource: false,
    usesTarget: false,
    summary: 'Measures local triangle density and average clustering across the network.',
  },
];

export const ALGO_BY_ID: Record<AlgoId, AlgoMeta> = Object.fromEntries(
  ALGORITHMS.map((a) => [a.id, a]),
) as Record<AlgoId, AlgoMeta>;

export function runAlgorithm(algoId: AlgoId, graph: Graph): AlgoResult {
  switch (algoId) {
    case 'astar':
      return runAStar(graph);
    case 'dijkstra':
      return runDijkstra(graph);
    case 'bellman-ford':
      return runBellmanFord(graph);
    case 'floyd-warshall':
      return runFloydWarshall(graph);
    case 'bfs':
      return runBfs(graph);
    case 'dfs':
      return runDfs(graph);
    case 'kruskal':
      return runKruskal(graph);
    case 'prim':
      return runPrim(graph);
    case 'boruvka':
      return runBoruvka(graph);
    case 'clustering':
      return runClusteringCoefficient(graph);
  }
}
