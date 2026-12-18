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

export const NODE_RADIUS = 19;

interface ThemePalette {
  bg: string;
  gridDot: string;
  edgeBase: string;
  edgeHover: string;
  edgeActive: string;
  edgeAccepted: string;
  edgeFrontier: string;
  edgeRejected: string;
  edgeNeg: string;
  pillBg: string;
  pillBorder: string;
  pillText: string;
  pillActiveBg: string;
  pillActiveText: string;
  pillAcceptedBg: string;
  pillAcceptedText: string;
  pillNegBg: string;
  pillNegText: string;
  nodeFill: string;
  nodeStroke: string;
  nodeText: string;
  nodeShadow: string;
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
  badgeRing: string;
  metricBg: string;
  metricBorder: string;
  metricText: string;
  metricPathBg: string;
  metricPathText: string;
  triangleFill: string;
  triangleActiveFill: string;
}

const LIGHT_PALETTE: ThemePalette = {
  bg: '#f8f9fa',
  gridDot: '#dadce0',
  edgeBase: '#bdc1c6',
  edgeHover: '#5f6368',
  edgeActive: '#1a73e8',
  edgeAccepted: '#188038',
  edgeFrontier: '#e37400',
  edgeRejected: '#d93025',
  edgeNeg: '#e06666',
  pillBg: '#ffffff',
  pillBorder: '#dadce0',
  pillText: '#3c4043',
  pillActiveBg: '#d3e3fd',
  pillActiveText: '#041e49',
  pillAcceptedBg: '#e6f4ea',
  pillAcceptedText: '#0d652d',
  pillNegBg: '#fce8e6',
  pillNegText: '#a50e0e',
  nodeFill: '#ffffff',
  nodeStroke: '#80868b',
  nodeText: '#202124',
  nodeShadow: 'rgba(60, 64, 67, 0.16)',
  nodeVisitedFill: '#e8f0fe',
  nodeVisitedStroke: '#1a73e8',
  nodeVisitedText: '#174ea6',
  nodeFrontierFill: '#fef7e0',
  nodeFrontierStroke: '#e37400',
  nodeFrontierText: '#b06000',
  nodeActiveFill: '#1a73e8',
  nodeActiveStroke: '#1557b0',
  nodeActiveText: '#ffffff',
  nodePathFill: '#e6f4ea',
  nodePathStroke: '#188038',
  nodePathText: '#0d652d',
  nodeDangerFill: '#fce8e6',
  nodeDangerStroke: '#d93025',
  nodeDangerText: '#a50e0e',
  sourceBadge: '#1a73e8',
  targetBadge: '#7627bb',
  badgeText: '#ffffff',
  badgeRing: '#ffffff',
  metricBg: '#ffffff',
  metricBorder: '#dadce0',
  metricText: '#5f6368',
  metricPathBg: '#e6f4ea',
  metricPathText: '#0d652d',
  triangleFill: 'rgba(24, 128, 56, 0.08)',
  triangleActiveFill: 'rgba(227, 116, 0, 0.14)',
};

const DARK_PALETTE: ThemePalette = {
  bg: '#131314',
  gridDot: '#2d2f31',
  edgeBase: '#444746',
  edgeHover: '#9aa0a6',
  edgeActive: '#8ab4f8',
  edgeAccepted: '#81c995',
  edgeFrontier: '#fdd663',
  edgeRejected: '#f28b82',
  edgeNeg: '#ee675c',
  pillBg: '#1e1f20',
  pillBorder: '#3c4043',
  pillText: '#e3e3e3',
  pillActiveBg: '#0842a0',
  pillActiveText: '#d3e3fd',
  pillAcceptedBg: '#0f5223',
  pillAcceptedText: '#c4eed0',
  pillNegBg: '#601410',
  pillNegText: '#f9dedc',
  nodeFill: '#1e1f20',
  nodeStroke: '#5f6368',
  nodeText: '#e3e3e3',
  nodeShadow: 'rgba(0, 0, 0, 0.4)',
  nodeVisitedFill: '#1b2c47',
  nodeVisitedStroke: '#8ab4f8',
  nodeVisitedText: '#d3e3fd',
  nodeFrontierFill: '#3b2d0c',
  nodeFrontierStroke: '#fdd663',
  nodeFrontierText: '#fde293',
  nodeActiveFill: '#8ab4f8',
  nodeActiveStroke: '#d3e3fd',
  nodeActiveText: '#062e6f',
  nodePathFill: '#123a22',
  nodePathStroke: '#81c995',
  nodePathText: '#c4eed0',
  nodeDangerFill: '#4c1816',
  nodeDangerStroke: '#f28b82',
  nodeDangerText: '#f9dedc',
  sourceBadge: '#8ab4f8',
  targetBadge: '#c58af9',
  badgeText: '#131314',
  badgeRing: '#131314',
  metricBg: '#1e1f20',
  metricBorder: '#3c4043',
  metricText: '#c4c7c5',
  metricPathBg: '#0f5223',
  metricPathText: '#c4eed0',
  triangleFill: 'rgba(129, 201, 149, 0.1)',
  triangleActiveFill: 'rgba(253, 214, 99, 0.16)',
};

const COMPONENT_PALETTE_LIGHT = [
  '#1a73e8',
  '#188038',
  '#e37400',
  '#7627bb',
  '#007b83',
  '#3949ab',
  '#8e24aa',
  '#0277bd',
];

const COMPONENT_PALETTE_DARK = [
  '#8ab4f8',
  '#81c995',
  '#fdd663',
  '#c58af9',
  '#78d9ec',
  '#9fa8da',
  '#ce93d8',
  '#81d4fa',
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
      ? { fill: '#1e1f20', stroke: '#5f6368', text: '#c4c7c5' }
      : { fill: '#ffffff', stroke: '#9aa0a6', text: '#5f6368' };
  }
  if (clamped < 0.5) {
    return dark
      ? { fill: '#133a3d', stroke: '#4dd0e1', text: '#e0f7fa' }
      : { fill: '#e4f7fb', stroke: '#007b83', text: '#004d54' };
  }
  if (clamped < 0.85) {
    return dark
      ? { fill: '#123a22', stroke: '#81c995', text: '#c4eed0' }
      : { fill: '#e6f4ea', stroke: '#188038', text: '#0d652d' };
  }
  return dark
    ? { fill: '#5c3c00', stroke: '#fdd663', text: '#fde293' }
    : { fill: '#fef7e0', stroke: '#e37400', text: '#b06000' };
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
  const scale = Math.min(1.35, Math.max(0.32, Math.min(availW / spanX, availH / spanY)));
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

  const isDark = opts.theme === 'dark';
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

  // Clean Material surface canvas background
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural dot grid
  const { camera } = opts;
  const gridSpacing = 28 * camera.scale;
  if (gridSpacing >= 12) {
    ctx.fillStyle = pal.gridDot;
    const offsetX = ((camera.tx % gridSpacing) + gridSpacing) % gridSpacing;
    const offsetY = ((camera.ty % gridSpacing) + gridSpacing) % gridSpacing;
    for (let x = offsetX; x < width; x += gridSpacing) {
      for (let y = offsetY; y < height; y += gridSpacing) {
        ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
      }
    }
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
    let lineWidth = 1.75;
    let dashed = false;

    if (isRejected) {
      stroke = pal.edgeRejected;
      lineWidth = step?.negativeCycleDetected ? 3.2 : 1.75;
      dashed = true;
    } else if (isActive) {
      stroke = pal.edgeActive;
      lineWidth = 3.4;
    } else if (isAccepted) {
      stroke = pal.edgeAccepted;
      lineWidth = 3.2;
    } else if (isFrontier) {
      stroke = pal.edgeFrontier;
      lineWidth = 2.5;
    } else if (isHovered) {
      stroke = pal.edgeHover;
      lineWidth = 2.6;
    } else if (e.weight < 0) {
      stroke = pal.edgeNeg;
      lineWidth = 2.0;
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
    if (dashed) ctx.setLineDash([6, 5]);
    ctx.stroke();

    if (graph.directed) {
      const tangentX = curveOffset !== 0 ? b.x - midX : dx;
      const tangentY = curveOffset !== 0 ? b.y - midY : dy;
      const tLen = Math.hypot(tangentX, tangentY) || 1;
      const tx = tangentX / tLen;
      const ty = tangentY / tLen;
      const tipX = b.x - tx * (NODE_RADIUS + 4);
      const tipY = b.y - ty * (NODE_RADIUS + 4);
      const headLen = 10;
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
      ctx.font = '500 10.5px "Roboto Mono", ui-monospace, monospace';
      const tw = ctx.measureText(text).width;
      const pw = tw + 10;
      const ph = 17;

      ctx.fillStyle = isActive
        ? pal.pillActiveBg
        : isAccepted
          ? pal.pillAcceptedBg
          : e.weight < 0
            ? pal.pillNegBg
            : pal.pillBg;
      ctx.strokeStyle = isActive
        ? pal.edgeActive
        : isAccepted
          ? pal.edgeAccepted
          : isHovered
            ? pal.edgeHover
            : e.weight < 0
              ? pal.edgeRejected
              : pal.pillBorder;
      ctx.lineWidth = 1;
      roundRect(ctx, lx - pw / 2, ly - ph / 2, pw, ph, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isActive
        ? pal.pillActiveText
        : isAccepted
          ? pal.pillAcceptedText
          : e.weight < 0
            ? pal.pillNegText
            : pal.pillText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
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
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Draw nodes with clean Material elevation shadows (no neon glow)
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
    let strokeWidth = 1.8;

    if (algoId === 'clustering' && step?.clustering && node.id in step.clustering) {
      const heat = heatColor(step.clustering[node.id], isDark);
      fill = heat.fill;
      stroke = heat.stroke;
      textColor = heat.text;
      strokeWidth = 2.2;
    } else if (isPath) {
      fill = step?.negativeCycleDetected ? pal.nodeDangerFill : pal.nodePathFill;
      stroke = step?.negativeCycleDetected ? pal.nodeDangerStroke : pal.nodePathStroke;
      textColor = step?.negativeCycleDetected ? pal.nodeDangerText : pal.nodePathText;
      strokeWidth = 2.6;
    } else if (isActive) {
      fill = pal.nodeActiveFill;
      stroke = pal.nodeActiveStroke;
      textColor = pal.nodeActiveText;
      strokeWidth = 2.6;
    } else if (isVisited) {
      fill = pal.nodeVisitedFill;
      stroke = pal.nodeVisitedStroke;
      textColor = pal.nodeVisitedText;
      strokeWidth = 2.0;
    } else if (isFrontier) {
      fill = pal.nodeFrontierFill;
      stroke = pal.nodeFrontierStroke;
      textColor = pal.nodeFrontierText;
      strokeWidth = 2.0;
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
        strokeWidth = 2.4;
      } else {
        const root = step.components[node.id];
        stroke = compPalette[Math.abs(root) % compPalette.length];
        strokeWidth = 2.4;
      }
    }

    if (isHovered || isSelected) {
      stroke = pal.edgeActive;
      strokeWidth = 2.8;
    }

    ctx.save();
    // Subtle M3 elevation drop shadow
    ctx.shadowColor = pal.nodeShadow;
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;

    ctx.beginPath();
    ctx.arc(node.x, node.y, NODE_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();

    // Crisp stroke without shadow blur
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = strokeWidth;
    ctx.strokeStyle = stroke;
    ctx.stroke();

    // Node label
    ctx.fillStyle = textColor;
    ctx.font = '600 12px "Roboto Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(node.label, node.x, node.y + 0.5);

    // S / T corner badge
    if (isSource || isTarget) {
      const tag = isSource ? 'S' : 'T';
      const bx = node.x + NODE_RADIUS * 0.72;
      const by = node.y - NODE_RADIUS * 0.72;
      ctx.beginPath();
      ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = isSource ? pal.sourceBadge : pal.targetBadge;
      ctx.fill();
      ctx.strokeStyle = pal.badgeRing;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = pal.badgeText;
      ctx.font = '700 9.5px "Roboto", sans-serif';
      ctx.fillText(tag, bx, by + 0.5);
    }

    // Distance / f-score / C(v) chip below node
    let badgeText: string | null = null;
    if (algoId === 'clustering' && step?.clustering && node.id in step.clustering) {
      badgeText = step.clustering[node.id].toFixed(2);
    } else if (step?.distances && node.id in step.distances) {
      const d = step.distances[node.id];
      if (Number.isFinite(d)) {
        badgeText =
          algoId === 'astar' && step.fScores && Number.isFinite(step.fScores[node.id])
            ? `${fmtMetric(d)} | f:${fmtMetric(step.fScores[node.id])}`
            : algoId === 'dfs'
              ? `#${d}`
              : fmtMetric(d);
      }
    }

    if (badgeText && (!opts.compact || isVisited || isPath || isActive)) {
      ctx.font = '500 9.5px "Roboto Mono", ui-monospace, monospace';
      const bw = ctx.measureText(badgeText).width + 8;
      const bh = 15;
      const bx = node.x - bw / 2;
      const by = node.y + NODE_RADIUS + 4;
      ctx.fillStyle = isPath ? pal.metricPathBg : pal.metricBg;
      ctx.strokeStyle = isPath ? pal.nodePathStroke : pal.metricBorder;
      ctx.lineWidth = 1;
      roundRect(ctx, bx, by, bw, bh, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isPath ? pal.metricPathText : pal.metricText;
      ctx.fillText(badgeText, node.x, by + bh / 2 + 0.5);
    }

    ctx.restore();
  }

  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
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
