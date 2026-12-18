import { AlgoId, AlgoStep, Graph, GraphEdge, GraphNode } from '../graph/types';
import { ALGO_BY_ID } from '../algorithms';

export interface Camera {
  tx: number;
  ty: number;
  scale: number;
}

export type CanvasTheme = 'light' | 'dark';

export interface RenderOptions {
  graph: Graph;
  step: AlgoStep | null;
  algoId: AlgoId;
  camera: Camera;
  theme?: CanvasTheme;
  hoveredNodeId?: number | null;
  hoveredEdgeId?: string | null;
  selectedNodeId?: number | null;
  draftEdge?: { fromId: number; toX: number; toY: number } | null;
  showWeights?: boolean;
  compact?: boolean;
}

export const NODE_RADIUS = 18;

interface ThemePalette {
  bg: string;
  gridLine: string;
  edgeBase: string;
  edgeHover: string;
  edgeActive: string;
  edgeAccepted: string;
  edgeFrontier: string;
  edgeRejected: string;
  edgeNeg: string;
  labelHalo: string;
  labelText: string;
  labelActiveText: string;
  labelAcceptedText: string;
  labelNegText: string;
  nodeFill: string;
  nodeStroke: string;
  nodeText: string;
  nodeVisitedFill: string;
  nodeVisitedStroke: string;
  nodeVisitedText: string;
  nodeFrontierFill: string;
  nodeFrontierStroke: string;
  nodeFrontierText: string;
  nodeActiveFill: string;
  nodeActiveStroke: string;
  nodeActiveText: string;
  nodePathFill: string;
  nodePathStroke: string;
  nodePathText: string;
  nodeDangerFill: string;
  nodeDangerStroke: string;
  nodeDangerText: string;
  sourceBadge: string;
  targetBadge: string;
  badgeText: string;
  metricText: string;
  metricPathText: string;
  triangleFill: string;
  triangleActiveFill: string;
}

const DARK_PALETTE: ThemePalette = {
  bg: '#141416',
  gridLine: 'rgba(255, 255, 255, 0.032)',
  edgeBase: '#33333b',
  edgeHover: '#8a8a96',
  edgeActive: '#e8833a',
  edgeAccepted: '#52c49b',
  edgeFrontier: '#e8b339',
  edgeRejected: '#e06c75',
  edgeNeg: '#c85b64',
  labelHalo: '#141416',
  labelText: '#8f8f9b',
  labelActiveText: '#f4a261',
  labelAcceptedText: '#75d4b0',
  labelNegText: '#e6838b',
  nodeFill: '#1c1c20',
  nodeStroke: '#464650',
  nodeText: '#e4e4e8',
  nodeVisitedFill: '#1a2533',
  nodeVisitedStroke: '#6fa8dc',
  nodeVisitedText: '#d4e6f7',
  nodeFrontierFill: '#292214',
  nodeFrontierStroke: '#e8b339',
  nodeFrontierText: '#fae09e',
  nodeActiveFill: '#e8833a',
  nodeActiveStroke: '#f4a261',
  nodeActiveText: '#141416',
  nodePathFill: '#152a22',
  nodePathStroke: '#52c49b',
  nodePathText: '#ccf0e2',
  nodeDangerFill: '#2f171a',
  nodeDangerStroke: '#e06c75',
  nodeDangerText: '#f7c6ca',
  sourceBadge: '#6fa8dc',
  targetBadge: '#b392f0',
  badgeText: '#141416',
  metricText: '#8f8f9b',
  metricPathText: '#75d4b0',
  triangleFill: 'rgba(82, 196, 155, 0.08)',
  triangleActiveFill: 'rgba(232, 131, 58, 0.14)',
};

const LIGHT_PALETTE: ThemePalette = {
  bg: '#f6f5f2',
  gridLine: 'rgba(28, 28, 30, 0.045)',
  edgeBase: '#cfccc5',
  edgeHover: '#66666e',
  edgeActive: '#d45d1a',
  edgeAccepted: '#1b8a5a',
  edgeFrontier: '#c98412',
  edgeRejected: '#c93b3b',
  edgeNeg: '#cf5a5a',
  labelHalo: '#f6f5f2',
  labelText: '#66666e',
  labelActiveText: '#c04f10',
  labelAcceptedText: '#136e46',
  labelNegText: '#b52f2f',
  nodeFill: '#ffffff',
  nodeStroke: '#a6a39c',
  nodeText: '#1c1c1e',
  nodeVisitedFill: '#e6eff8',
  nodeVisitedStroke: '#2563a6',
  nodeVisitedText: '#184475',
  nodeFrontierFill: '#fdf3dc',
  nodeFrontierStroke: '#c98412',
  nodeFrontierText: '#875405',
  nodeActiveFill: '#d45d1a',
  nodeActiveStroke: '#b54a0f',
  nodeActiveText: '#ffffff',
  nodePathFill: '#e3f4ec',
  nodePathStroke: '#1b8a5a',
  nodePathText: '#115e3d',
  nodeDangerFill: '#fae5e5',
  nodeDangerStroke: '#c93b3b',
  nodeDangerText: '#8f2424',
  sourceBadge: '#2563a6',
  targetBadge: '#6f42c1',
  badgeText: '#ffffff',
  metricText: '#66666e',
  metricPathText: '#136e46',
  triangleFill: 'rgba(27, 138, 90, 0.08)',
  triangleActiveFill: 'rgba(212, 93, 26, 0.12)',
};

const COMPONENT_PALETTE_DARK = [
  '#6fa8dc',
  '#52c49b',
  '#e8b339',
  '#b392f0',
  '#56b6c2',
  '#e8833a',
  '#8fa8e8',
  '#c690d6',
];

const COMPONENT_PALETTE_LIGHT = [
  '#2563a6',
  '#1b8a5a',
  '#c98412',
  '#6f42c1',
  '#1a7f8a',
  '#d45d1a',
  '#3f51b5',
  '#8e44ad',
];

function fmtWeight(w: number): string {
  return Number.isInteger(w) ? String(w) : w.toFixed(1).replace(/\.0$/, '');
}

function fmtMetric(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, '');
}

function heatColor(
  t: number,
  dark: boolean,
): { fill: string; stroke: string; text: string } {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped === 0) {
    return dark
      ? { fill: '#1c1c20', stroke: '#464650', text: '#8f8f9b' }
      : { fill: '#ffffff', stroke: '#b5b2aa', text: '#66666e' };
  }
  if (clamped < 0.5) {
    return dark
      ? { fill: '#1a2832', stroke: '#56b6c2', text: '#d6f2f5' }
      : { fill: '#e4f3f5', stroke: '#1a7f8a', text: '#10535b' };
  }
  if (clamped < 0.85) {
    return dark
      ? { fill: '#152a22', stroke: '#52c49b', text: '#ccf0e2' }
      : { fill: '#e3f4ec', stroke: '#1b8a5a', text: '#115e3d' };
  }
  return dark
    ? { fill: '#302114', stroke: '#e8833a', text: '#fbd6b8' }
    : { fill: '#fcece1', stroke: '#d45d1a', text: '#8c3a0d' };
}

export function fitGraphToViewport(
  graph: Graph,
  width: number,
  height: number,
  padding = 58,
): Camera {
  if (graph.nodes.length === 0 || width <= 0 || height <= 0) {
    return { tx: 0, ty: 0, scale: 1 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const n of graph.nodes) {
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x);
    minY = Math.min(minY, n.y);
    maxY = Math.max(maxY, n.y);
  }
  const spanX = Math.max(maxX - minX, 120);
  const spanY = Math.max(maxY - minY, 120);
  const availW = Math.max(width - padding * 2, 100);
  const availH = Math.max(height - padding * 2, 100);
  const scale = Math.min(1.32, Math.max(0.32, Math.min(availW / spanX, availH / spanY)));
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return {
    scale,
    tx: width / 2 - cx * scale,
    ty: height / 2 - cy * scale,
  };
}

export function screenToWorld(
  sx: number,
  sy: number,
  camera: Camera,
): { x: number; y: number } {
  return {
    x: (sx - camera.tx) / camera.scale,
    y: (sy - camera.ty) / camera.scale,
  };
}

export function renderGraphCanvas(
  canvas: HTMLCanvasElement,
  opts: RenderOptions,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const isDark = opts.theme !== 'light';
  const pal = isDark ? DARK_PALETTE : LIGHT_PALETTE;
  const compPalette = isDark ? COMPONENT_PALETTE_DARK : COMPONENT_PALETTE_LIGHT;

  const dpr = Math.max(window.devicePixelRatio || 1, 1);
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));

  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  // Matte drafting surface
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  // Ultra-fine CAD drafting grid (hairlines instead of generic dots)
  const { camera } = opts;
  const gridSpacing = 40 * camera.scale;
  if (gridSpacing >= 16) {
    ctx.strokeStyle = pal.gridLine;
    ctx.lineWidth = 1;
    const ox = ((camera.tx % gridSpacing) + gridSpacing) % gridSpacing;
    const oy = ((camera.ty % gridSpacing) + gridSpacing) % gridSpacing;
    ctx.beginPath();
    for (let x = ox; x < width; x += gridSpacing) {
      ctx.moveTo(Math.round(x) + 0.5, 0);
      ctx.lineTo(Math.round(x) + 0.5, height);
    }
    for (let y = oy; y < height; y += gridSpacing) {
      ctx.moveTo(0, Math.round(y) + 0.5);
      ctx.lineTo(width, Math.round(y) + 0.5);
    }
    ctx.stroke();
  }

  ctx.translate(camera.tx, camera.ty);
  ctx.scale(camera.scale, camera.scale);

  const { graph, step, algoId } = opts;
  const meta = ALGO_BY_ID[algoId];
  const nodeMap = new Map<number, GraphNode>(graph.nodes.map((n) => [n.id, n]));

  const visitedSet = new Set(step?.visitedNodes ?? []);
  const frontierSet = new Set(step?.frontierNodes ?? []);
  const pathSet = new Set(step?.pathNodes ?? []);
  const acceptedEdgeSet = new Set(step?.acceptedEdges ?? []);
  const frontierEdgeSet = new Set(step?.frontierEdges ?? []);
  const rejectedEdgeSet = new Set(step?.rejectedEdges ?? []);

  // Draw clustering triangles underneath edges
  if (step?.triangles && step.triangles.length > 0) {
    ctx.save();
    for (const tri of step.triangles) {
      const a = nodeMap.get(tri.a);
      const b = nodeMap.get(tri.b);
      const c = nodeMap.get(tri.c);
      if (!a || !b || !c) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.closePath();
      ctx.fillStyle =
        step.activeNodeId !== null ? pal.triangleActiveFill : pal.triangleFill;
      ctx.fill();
    }
    ctx.restore();
  }

  const directedPairs = new Set<string>();
  if (graph.directed) {
    for (const e of graph.edges) directedPairs.add(`${e.from}->${e.to}`);
  }

  const showWeights =
    opts.showWeights !== false &&
    (graph.edges.length <= 55 || camera.scale >= 0.9);

  const edgePriority = (e: GraphEdge): number => {
    if (step?.activeEdgeId === e.id) return 5;
    if (opts.hoveredEdgeId === e.id) return 4;
    if (acceptedEdgeSet.has(e.id)) return 3;
    if (frontierEdgeSet.has(e.id)) return 2;
    if (rejectedEdgeSet.has(e.id)) return 1;
    return 0;
  };
  const sortedEdges = [...graph.edges].sort((a, b) => edgePriority(a) - edgePriority(b));

  for (const e of sortedEdges) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;

    const isActive = step?.activeEdgeId === e.id;
    const isAccepted = acceptedEdgeSet.has(e.id);
    const isFrontier = frontierEdgeSet.has(e.id);
    const isRejected = rejectedEdgeSet.has(e.id);
    const isHovered = opts.hoveredEdgeId === e.id;
    const hasReverse = graph.directed && directedPairs.has(`${e.to}->${e.from}`);

    let stroke = pal.edgeBase;
    let lineWidth = 1.5;
    let dashed = false;

    if (isRejected) {
      stroke = pal.edgeRejected;
      lineWidth = step?.negativeCycleDetected ? 2.8 : 1.5;
      dashed = true;
    } else if (isActive) {
      stroke = pal.edgeActive;
      lineWidth = 3.0;
    } else if (isAccepted) {
      stroke = pal.edgeAccepted;
      lineWidth = 2.8;
    } else if (isFrontier) {
      stroke = pal.edgeFrontier;
      lineWidth = 2.2;
    } else if (isHovered) {
      stroke = pal.edgeHover;
      lineWidth = 2.2;
    } else if (e.weight < 0) {
      stroke = pal.edgeNeg;
      lineWidth = 1.8;
    }

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const curveOffset = hasReverse ? 20 : 0;
    const midX = (a.x + b.x) / 2 + nx * curveOffset;
    const midY = (a.y + b.y) / 2 + ny * curveOffset;

    ctx.save();
    ctx.beginPath();
    if (curveOffset !== 0) {
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(midX, midY, b.x, b.y);
    } else {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([5, 5]);
    ctx.stroke();

    if (graph.directed) {
      const tangentX = curveOffset !== 0 ? b.x - midX : dx;
      const tangentY = curveOffset !== 0 ? b.y - midY : dy;
      const tLen = Math.hypot(tangentX, tangentY) || 1;
      const tx = tangentX / tLen;
      const ty = tangentY / tLen;
      const tipX = b.x - tx * (NODE_RADIUS + 4);
      const tipY = b.y - ty * (NODE_RADIUS + 4);
      const headLen = 9;
      const angle = Math.atan2(ty, tx);

      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(
        tipX - headLen * Math.cos(angle - Math.PI / 7),
        tipY - headLen * Math.sin(angle - Math.PI / 7),
      );
      ctx.lineTo(
        tipX - headLen * Math.cos(angle + Math.PI / 7),
        tipY - headLen * Math.sin(angle + Math.PI / 7),
      );
      ctx.closePath();
      ctx.fillStyle = stroke;
      ctx.fill();
    }
    ctx.restore();

    // Clean knock-out weight labels (no pill boxes around every weight!)
    const shouldLabelEdge =
      algoId !== 'bfs' &&
      algoId !== 'dfs' &&
      algoId !== 'clustering' &&
      (showWeights || isActive || isAccepted || isHovered);

    if (shouldLabelEdge) {
      const lx = curveOffset !== 0 ? (a.x + 2 * midX + b.x) / 4 : midX;
      const ly = curveOffset !== 0 ? (a.y + 2 * midY + b.y) / 4 : midY;
      const text = fmtWeight(e.weight);
      ctx.save();
      ctx.font = '500 10.5px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = pal.labelHalo;
      ctx.strokeText(text, lx, ly + 0.5);

      ctx.fillStyle = isActive
        ? pal.labelActiveText
        : isAccepted
          ? pal.labelAcceptedText
          : e.weight < 0
            ? pal.labelNegText
            : pal.labelText;
      ctx.fillText(text, lx, ly + 0.5);
      ctx.restore();
    }
  }

  // Interactive draft edge preview
  if (opts.draftEdge) {
    const from = nodeMap.get(opts.draftEdge.fromId);
    if (from) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(opts.draftEdge.toX, opts.draftEdge.toY);
      ctx.strokeStyle = pal.edgeActive;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw nodes — flat, crisp drafting geometry
  for (const node of graph.nodes) {
    const isSource = meta.usesSource && graph.sourceId === node.id;
    const isTarget = meta.usesTarget && graph.targetId === node.id;
    const isActive = step?.activeNodeId === node.id;
    const isPath = pathSet.has(node.id);
    const isVisited = visitedSet.has(node.id);
    const isFrontier = frontierSet.has(node.id);
    const isHovered = opts.hoveredNodeId === node.id;
    const isSelected = opts.selectedNodeId === node.id;

    let fill = pal.nodeFill;
    let stroke = pal.nodeStroke;
    let textColor = pal.nodeText;
    let strokeWidth = 1.6;

    if (algoId === 'clustering' && step?.clustering && node.id in step.clustering) {
      const heat = heatColor(step.clustering[node.id], isDark);
      fill = heat.fill;
      stroke = heat.stroke;
      textColor = heat.text;
      strokeWidth = 2.0;
    } else if (isPath) {
      fill = step?.negativeCycleDetected ? pal.nodeDangerFill : pal.nodePathFill;
      stroke = step?.negativeCycleDetected ? pal.nodeDangerStroke : pal.nodePathStroke;
      textColor = step?.negativeCycleDetected ? pal.nodeDangerText : pal.nodePathText;
      strokeWidth = 2.2;
    } else if (isActive) {
      fill = pal.nodeActiveFill;
      stroke = pal.nodeActiveStroke;
      textColor = pal.nodeActiveText;
      strokeWidth = 2.2;
    } else if (isVisited) {
      fill = pal.nodeVisitedFill;
      stroke = pal.nodeVisitedStroke;
      textColor = pal.nodeVisitedText;
      strokeWidth = 1.8;
    } else if (isFrontier) {
      fill = pal.nodeFrontierFill;
      stroke = pal.nodeFrontierStroke;
      textColor = pal.nodeFrontierText;
      strokeWidth = 1.8;
    }

    if (
      (algoId === 'kruskal' || algoId === 'boruvka') &&
      step?.components &&
      node.id in step.components &&
      isVisited
    ) {
      const distinctRoots = new Set(Object.values(step.components)).size;
      if (distinctRoots <= 1) {
        fill = pal.nodePathFill;
        stroke = pal.nodePathStroke;
        textColor = pal.nodePathText;
        strokeWidth = 2.2;
      } else {
        const root = step.components[node.id];
        stroke = compPalette[Math.abs(root) % compPalette.length];
        strokeWidth = 2.2;
      }
    }

    if (isHovered || isSelected) {
      stroke = pal.edgeActive;
      strokeWidth = 2.4;
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(node.x, node.y, NODE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    // Node label
    ctx.fillStyle = textColor;
    ctx.font = '600 11.5px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.label, node.x, node.y + 0.5);

    // S / T minimal corner marker
    if (isSource || isTarget) {
      const tag = isSource ? 'S' : 'T';
      const bx = node.x + NODE_RADIUS * 0.76;
      const by = node.y - NODE_RADIUS * 0.76;
      ctx.beginPath();
      ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = isSource ? pal.sourceBadge : pal.targetBadge;
      ctx.fill();
      ctx.fillStyle = pal.badgeText;
      ctx.font = '600 9px "IBM Plex Mono", monospace';
      ctx.fillText(tag, bx, by + 0.5);
    }

    // Bare knock-out metric caption below node (no box pill!)
    let badgeText: string | null = null;
    if (algoId === 'clustering' && step?.clustering && node.id in step.clustering) {
      badgeText = step.clustering[node.id].toFixed(2);
    } else if (step?.distances && node.id in step.distances) {
      const d = step.distances[node.id];
      if (Number.isFinite(d)) {
        badgeText =
          algoId === 'astar' && step.fScores && Number.isFinite(step.fScores[node.id])
            ? `${fmtMetric(d)}/${fmtMetric(step.fScores[node.id])}`
            : algoId === 'dfs'
              ? `#${d}`
              : fmtMetric(d);
      }
    }

    if (badgeText && (!opts.compact || isVisited || isPath || isActive)) {
      ctx.font = '500 9.5px "IBM Plex Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const by = node.y + NODE_RADIUS + 4;
      ctx.lineWidth = 4;
      ctx.strokeStyle = pal.labelHalo;
      ctx.strokeText(badgeText, node.x, by);
      ctx.fillStyle = isPath ? pal.metricPathText : pal.metricText;
      ctx.fillText(badgeText, node.x, by);
    }

    ctx.restore();
  }

  ctx.restore();
}

export function hitTestNode(
  graph: Graph,
  wx: number,
  wy: number,
  radius = NODE_RADIUS + 4,
): GraphNode | null {
  for (let i = graph.nodes.length - 1; i >= 0; i--) {
    const n = graph.nodes[i];
    if (Math.hypot(n.x - wx, n.y - wy) <= radius) return n;
  }
  return null;
}

export function hitTestEdge(
  graph: Graph,
  wx: number,
  wy: number,
  threshold = 9,
): GraphEdge | null {
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  let best: GraphEdge | null = null;
  let bestDist = threshold;

  for (const e of graph.edges) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    const d = pointToSegmentDistance(wx, wy, a.x, a.y, b.x, b.y);
    if (d < bestDist) {
      bestDist = d;
      best = e;
    }
  }
  return best;
}

function pointToSegmentDistance(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
