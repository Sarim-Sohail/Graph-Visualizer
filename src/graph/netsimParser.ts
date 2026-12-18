import { Graph, GraphEdge, GraphNode, makeEdgeId } from './types';

export interface ParseResult {
  graph: Graph;
  format: 'netsim' | 'json' | 'edge-list';
  warnings: string[];
}

const WORLD_WIDTH = 920;
const WORLD_HEIGHT = 560;
const WORLD_PAD_X = 70;
const WORLD_PAD_Y = 55;

/**
 * Parses the legacy NETSIM `.txt` dataset format used by the original coursework,
 * as well as JSON exports and simple `u v [weight]` edge-list text files.
 */
export function parseGraphText(raw: string): ParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Input file is empty.');
  }

  if (trimmed.startsWith('{')) {
    return parseJsonGraph(trimmed);
  }

  const lines = trimmed.split(/\r?\n/).map((line) => line.trim());
  if (lines[0]?.toUpperCase() === 'NETSIM') {
    return parseNetsimLines(lines);
  }

  return parseEdgeList(lines);
}

function parseNetsimLines(lines: string[]): ParseResult {
  const nonEmpty = lines.filter((l) => l.length > 0);
  if (nonEmpty.length < 3) {
    throw new Error('Invalid NETSIM file: expected header, node count, and coordinates.');
  }

  const nodeCount = Number.parseInt(nonEmpty[1], 10);
  if (!Number.isFinite(nodeCount) || nodeCount <= 0) {
    throw new Error(`Invalid NETSIM node count: "${nonEmpty[1]}".`);
  }

  const coordStart = 2;
  const coordEnd = coordStart + nodeCount;
  if (nonEmpty.length < coordEnd) {
    throw new Error(`NETSIM file declares ${nodeCount} nodes but ends early.`);
  }

  const rawCoords: { id: number; nx: number; ny: number }[] = [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = coordStart; i < coordEnd; i++) {
    const parts = nonEmpty[i].split(/\s+/);
    if (parts.length < 3) {
      throw new Error(`Malformed coordinate line: "${nonEmpty[i]}".`);
    }
    const id = Number.parseInt(parts[0], 10);
    const nx = Number.parseFloat(parts[1]);
    const ny = Number.parseFloat(parts[2]);
    if (!Number.isFinite(id) || !Number.isFinite(nx) || !Number.isFinite(ny)) {
      throw new Error(`Invalid coordinate values on line: "${nonEmpty[i]}".`);
    }
    rawCoords.push({ id, nx, ny });
    minX = Math.min(minX, nx);
    maxX = Math.max(maxX, nx);
    minY = Math.min(minY, ny);
    maxY = Math.max(maxY, ny);
  }

  const spanX = Math.max(maxX - minX, 0.001);
  const spanY = Math.max(maxY - minY, 0.001);

  const nodes: GraphNode[] = rawCoords.map(({ id, nx, ny }) => ({
    id,
    label: String(id),
    x: Math.round((WORLD_PAD_X + ((nx - minX) / spanX) * (WORLD_WIDTH - 2 * WORLD_PAD_X)) * 10) / 10,
    y: Math.round((WORLD_PAD_Y + ((ny - minY) / spanY) * (WORLD_HEIGHT - 2 * WORLD_PAD_Y)) * 10) / 10,
  }));

  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const warnings: string[] = [];
  const edgeMap = new Map<string, GraphEdge>();

  const adjStart = coordEnd;
  const adjEnd = Math.min(nonEmpty.length, adjStart + nodeCount);

  for (let row = 0; row < adjEnd - adjStart; row++) {
    const sourceId = nodes[row].id;
    const tokens = nonEmpty[adjStart + row].split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;

    // Each row begins with its degree (or node index), followed by 4-tuples:
    // (targetId, bandwidth, rawCost, altMetric). The legacy tool scaled rawCost by 1e7.
    const tupleTokens = tokens.length % 4 === 1 ? tokens.slice(1) : tokens;
    for (let i = 0; i + 3 < tupleTokens.length; i += 4) {
      const targetId = Number.parseInt(tupleTokens[i], 10);
      const rawWeight = Number.parseFloat(tupleTokens[i + 2]);
      if (!nodeIdSet.has(targetId) || targetId === sourceId || !Number.isFinite(rawWeight)) {
        continue;
      }

      const scaled = Math.round((rawWeight / 1e7) * 100) / 100;
      const weight = scaled > 0 ? scaled : 1;
      const edgeId = makeEdgeId(sourceId, targetId, false);
      if (!edgeMap.has(edgeId)) {
        edgeMap.set(edgeId, {
          id: edgeId,
          from: Math.min(sourceId, targetId),
          to: Math.max(sourceId, targetId),
          weight,
        });
      }
    }
  }

  let sourceId: number | null = nodes[0]?.id ?? null;
  if (nonEmpty.length > adjEnd) {
    const parsedSource = Number.parseInt(nonEmpty[adjEnd], 10);
    if (nodeIdSet.has(parsedSource)) {
      sourceId = parsedSource;
    } else {
      warnings.push(`Ignored invalid source node "${nonEmpty[adjEnd]}".`);
    }
  }

  // Pick the farthest node from source as a helpful default target
  let targetId: number | null = null;
  const sourceNode = nodes.find((n) => n.id === sourceId);
  if (sourceNode && nodes.length > 1) {
    let bestDist = -1;
    for (const n of nodes) {
      if (n.id === sourceId) continue;
      const d = Math.hypot(n.x - sourceNode.x, n.y - sourceNode.y);
      if (d > bestDist) {
        bestDist = d;
        targetId = n.id;
      }
    }
  }

  return {
    format: 'netsim',
    warnings,
    graph: {
      nodes,
      edges: Array.from(edgeMap.values()),
      directed: false,
      sourceId,
      targetId,
    },
  };
}

function parseJsonGraph(raw: string): ParseResult {
  const parsed = JSON.parse(raw) as Partial<Graph>;
  if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
    throw new Error('JSON graph must contain "nodes" and "edges" arrays.');
  }

  const directed = Boolean(parsed.directed);
  const nodes: GraphNode[] = parsed.nodes.map((n, idx) => ({
    id: typeof n.id === 'number' ? n.id : idx,
    label: typeof n.label === 'string' && n.label.length > 0 ? n.label : String(n.id ?? idx),
    x: Number.isFinite(n.x) ? n.x : 120 + (idx % 6) * 140,
    y: Number.isFinite(n.y) ? n.y : 120 + Math.floor(idx / 6) * 120,
  }));

  const nodeIds = new Set(nodes.map((n) => n.id));
  const edgeMap = new Map<string, GraphEdge>();
  for (const e of parsed.edges) {
    if (!nodeIds.has(e.from) || !nodeIds.has(e.to) || e.from === e.to) continue;
    const weight = Number.isFinite(e.weight) ? e.weight : 1;
    const id = makeEdgeId(e.from, e.to, directed);
    if (!edgeMap.has(id)) {
      edgeMap.set(id, { id, from: e.from, to: e.to, weight });
    }
  }

  const sourceId =
    typeof parsed.sourceId === 'number' && nodeIds.has(parsed.sourceId)
      ? parsed.sourceId
      : (nodes[0]?.id ?? null);
  const targetId =
    typeof parsed.targetId === 'number' && nodeIds.has(parsed.targetId)
      ? parsed.targetId
      : (nodes[nodes.length - 1]?.id ?? null);

  return {
    format: 'json',
    warnings: [],
    graph: {
      nodes,
      edges: Array.from(edgeMap.values()),
      directed,
      sourceId,
      targetId,
    },
  };
}

function parseEdgeList(lines: string[]): ParseResult {
  const warnings: string[] = [];
  const labelToId = new Map<string, number>();
  const rawEdges: { from: number; to: number; weight: number }[] = [];

  const getId = (token: string): number => {
    const existing = labelToId.get(token);
    if (existing !== undefined) return existing;
    const next = labelToId.size;
    labelToId.set(token, next);
    return next;
  };

  for (const line of lines) {
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const parts = line.split(/[\s,;]+/).filter(Boolean);
    if (parts.length < 2) {
      warnings.push(`Skipped line "${line}" (need at least 2 tokens).`);
      continue;
    }
    const from = getId(parts[0]);
    const to = getId(parts[1]);
    if (from === to) continue;
    const parsedWeight = parts.length >= 3 ? Number.parseFloat(parts[2]) : 1;
    const weight = Number.isFinite(parsedWeight) ? parsedWeight : 1;
    rawEdges.push({ from, to, weight });
  }

  if (labelToId.size === 0) {
    throw new Error('Could not parse any nodes or edges. Expected NETSIM, JSON, or "u v weight" lines.');
  }

  const total = labelToId.size;
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;
  const radius = Math.min(WORLD_WIDTH, WORLD_HEIGHT) * 0.38;

  const nodes: GraphNode[] = Array.from(labelToId.entries()).map(([label, id]) => {
    const angle = (2 * Math.PI * id) / total - Math.PI / 2;
    return {
      id,
      label,
      x: Math.round((cx + radius * Math.cos(angle)) * 10) / 10,
      y: Math.round((cy + radius * Math.sin(angle)) * 10) / 10,
    };
  });

  const edgeMap = new Map<string, GraphEdge>();
  for (const e of rawEdges) {
    const id = makeEdgeId(e.from, e.to, false);
    if (!edgeMap.has(id)) {
      edgeMap.set(id, { id, from: e.from, to: e.to, weight: e.weight });
    }
  }

  return {
    format: 'edge-list',
    warnings,
    graph: {
      nodes,
      edges: Array.from(edgeMap.values()),
      directed: false,
      sourceId: nodes[0]?.id ?? null,
      targetId: nodes.length > 1 ? nodes[Math.floor(nodes.length / 2)].id : null,
    },
  };
}

export function serializeGraphJson(graph: Graph): string {
  return JSON.stringify(graph, null, 2);
}
