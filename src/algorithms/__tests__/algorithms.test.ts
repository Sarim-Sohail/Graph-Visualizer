import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runAlgorithm } from '../index';
import { parseGraphText } from '../../graph/netsimParser';
import {
  buildCityGridPreset,
  buildClusteredNetworkPreset,
  buildMstNetworkPreset,
  buildNegativeCyclePreset,
  buildNegativeWeightPreset,
} from '../../graph/presets';
import { Graph } from '../../graph/types';

describe('Shortest path algorithms', () => {
  it('A* matches Dijkstra optimal cost on the City Grid while visiting fewer nodes', () => {
    const graph = buildCityGridPreset();
    const dijkstra = runAlgorithm('dijkstra', graph);
    const astar = runAlgorithm('astar', graph);

    expect(dijkstra.totalCost).not.toBeNull();
    expect(astar.totalCost).toBeCloseTo(dijkstra.totalCost!, 2);

    const dijkstraVisited = dijkstra.steps[dijkstra.steps.length - 1].metrics.visitedCount;
    const astarVisited = astar.steps[astar.steps.length - 1].metrics.visitedCount;
    expect(astarVisited).toBeLessThan(dijkstraVisited);
  });

  it('Bellman-Ford and Floyd-Warshall agree on directed graphs with negative weights', () => {
    const graph = buildNegativeWeightPreset();
    const bf = runAlgorithm('bellman-ford', graph);
    const fw = runAlgorithm('floyd-warshall', graph);

    expect(bf.negativeCycle).toBe(false);
    expect(fw.negativeCycle).toBe(false);
    expect(bf.totalCost).not.toBeNull();
    expect(fw.totalCost).toBeCloseTo(bf.totalCost!, 5);

    // 0 -> 2 (5) -> 1 (-3) -> 3 (-2) -> 4 (2) -> 6 (-4) -> 7 (4) = 2
    expect(bf.totalCost).toBe(2);
    expect(bf.path).toEqual([0, 2, 1, 3, 4, 6, 7]);
  });

  it('Bellman-Ford and Floyd-Warshall both detect negative cycles', () => {
    const graph = buildNegativeCyclePreset();
    const bf = runAlgorithm('bellman-ford', graph);
    const fw = runAlgorithm('floyd-warshall', graph);

    expect(bf.negativeCycle).toBe(true);
    expect(fw.negativeCycle).toBe(true);
    expect(bf.totalCost).toBeNull();
    expect(fw.totalCost).toBeNull();
  });

  it('BFS finds minimum-hop path regardless of edge weights', () => {
    const graph: Graph = {
      directed: false,
      sourceId: 0,
      targetId: 3,
      nodes: [
        { id: 0, label: '0', x: 0, y: 0 },
        { id: 1, label: '1', x: 100, y: 0 },
        { id: 2, label: '2', x: 200, y: 0 },
        { id: 3, label: '3', x: 300, y: 0 },
      ],
      edges: [
        { id: '0-1', from: 0, to: 1, weight: 1 },
        { id: '1-2', from: 1, to: 2, weight: 1 },
        { id: '2-3', from: 2, to: 3, weight: 1 },
        { id: '0-3', from: 0, to: 3, weight: 99 },
      ],
    };

    const bfs = runAlgorithm('bfs', graph);
    const dijkstra = runAlgorithm('dijkstra', graph);

    expect(bfs.totalCost).toBe(1);
    expect(bfs.path).toEqual([0, 3]);
    expect(dijkstra.totalCost).toBe(3);
    expect(dijkstra.path).toEqual([0, 1, 2, 3]);
  });
});

describe('Minimum Spanning Tree algorithms', () => {
  it('Kruskal, Prim, and Boruvka produce identical optimal MST total weight on Regional Mesh', () => {
    const graph = buildMstNetworkPreset();
    const kruskal = runAlgorithm('kruskal', graph);
    const prim = runAlgorithm('prim', graph);
    const boruvka = runAlgorithm('boruvka', graph);

    expect(kruskal.acceptedEdges).toHaveLength(graph.nodes.length - 1);
    expect(prim.acceptedEdges).toHaveLength(graph.nodes.length - 1);
    expect(boruvka.acceptedEdges).toHaveLength(graph.nodes.length - 1);

    expect(kruskal.totalCost).toBeCloseTo(prim.totalCost!, 5);
    expect(kruskal.totalCost).toBeCloseTo(boruvka.totalCost!, 5);
  });

  it('Kruskal, Prim, and Boruvka agree on legacy NETSIM input10.txt', () => {
    const raw = readFileSync(resolve(process.cwd(), 'public/samples/input10.txt'), 'utf-8');
    const graph = parseGraphText(raw).graph;

    const kruskal = runAlgorithm('kruskal', graph);
    const prim = runAlgorithm('prim', graph);
    const boruvka = runAlgorithm('boruvka', graph);

    expect(kruskal.acceptedEdges).toHaveLength(9);
    expect(kruskal.totalCost).toBeCloseTo(prim.totalCost!, 2);
    expect(kruskal.totalCost).toBeCloseTo(boruvka.totalCost!, 2);
  });
});

describe('Clustering Coefficient', () => {
  it('computes exact C=1.0 for a complete triangle and C=0.0 for a star center', () => {
    const triangle: Graph = {
      directed: false,
      sourceId: 0,
      targetId: 2,
      nodes: [
        { id: 0, label: 'A', x: 0, y: 0 },
        { id: 1, label: 'B', x: 100, y: 0 },
        { id: 2, label: 'C', x: 50, y: 80 },
      ],
      edges: [
        { id: '0-1', from: 0, to: 1, weight: 1 },
        { id: '1-2', from: 1, to: 2, weight: 1 },
        { id: '0-2', from: 0, to: 2, weight: 1 },
      ],
    };
    const triRes = runAlgorithm('clustering', triangle);
    expect(triRes.averageClustering).toBeCloseTo(1.0, 4);

    const star: Graph = {
      directed: false,
      sourceId: 0,
      targetId: 3,
      nodes: [
        { id: 0, label: '0', x: 50, y: 50 },
        { id: 1, label: '1', x: 0, y: 0 },
        { id: 2, label: '2', x: 100, y: 0 },
        { id: 3, label: '3', x: 50, y: 100 },
      ],
      edges: [
        { id: '0-1', from: 0, to: 1, weight: 1 },
        { id: '0-2', from: 0, to: 2, weight: 1 },
        { id: '0-3', from: 0, to: 3, weight: 1 },
      ],
    };
    const starRes = runAlgorithm('clustering', star);
    expect(starRes.averageClustering).toBe(0);
  });

  it('produces non-trivial clustering contrast on the Clustered Communities preset', () => {
    const graph = buildClusteredNetworkPreset();
    const res = runAlgorithm('clustering', graph);
    const finalStep = res.steps[res.steps.length - 1];
    const values = Object.values(finalStep.clustering ?? {});

    expect(res.averageClustering).toBeGreaterThan(0.25);
    expect(res.averageClustering).toBeLessThan(0.85);
    expect(Math.max(...values)).toBeGreaterThanOrEqual(0.6);
    expect(Math.min(...values)).toBe(0);
  });
});
