import { Graph, GraphEdge, makeEdgeId, roundedCoordWeight } from '../graph/types';
import { Camera, hitTestEdge, hitTestNode, screenToWorld } from './renderer';

export type EditorTool = 'select' | 'add-node' | 'add-edge' | 'set-source' | 'set-target' | 'erase';

export interface CanvasInteractionCallbacks {
  getGraph: () => Graph;
  getTool: () => EditorTool;
  getCamera: () => Camera;
  setCamera: (cam: Camera) => void;
  onGraphMutated: (reason: string) => void;
  onHoverChange: (nodeId: number | null, edgeId: string | null) => void;
  onDraftEdgeChange: (draft: { fromId: number; toX: number; toY: number } | null) => void;
  onRequestEdgeWeightEdit: (edge: GraphEdge) => void;
  onRedraw: () => void;
}

/**
 * Attaches mouse/wheel interactions to a canvas: pan, zoom, drag nodes,
 * click-to-add nodes, drag-to-connect edges, double-click to edit weights,
 * and right-click to delete.
 */
export function attachCanvasController(
  canvas: HTMLCanvasElement,
  cb: CanvasInteractionCallbacks,
): () => void {
  let draggingNodeId: number | null = null;
  let dragMoved = false;
  let panning = false;
  let panStartX = 0;
  let panStartY = 0;
  let panOriginTx = 0;
  let panOriginTy = 0;
  let edgeStartNodeId: number | null = null;

  const getLocalCoords = (ev: MouseEvent) => {
    const rect = canvas.getBoundingClientRect();
    return { sx: ev.clientX - rect.left, sy: ev.clientY - rect.top };
  };

  const onMouseDown = (ev: MouseEvent) => {
    if (ev.button === 2) return; // handled by contextmenu
    const { sx, sy } = getLocalCoords(ev);
    const cam = cb.getCamera();
    const { x: wx, y: wy } = screenToWorld(sx, sy, cam);
    const graph = cb.getGraph();
    const tool = cb.getTool();
    const hitNode = hitTestNode(graph, wx, wy);
    const hitEdge = hitNode ? null : hitTestEdge(graph, wx, wy);

    if (ev.button === 1 || (tool === 'select' && !hitNode && !hitEdge)) {
      panning = true;
      panStartX = sx;
      panStartY = sy;
      panOriginTx = cam.tx;
      panOriginTy = cam.ty;
      canvas.style.cursor = 'grabbing';
      return;
    }

    if (tool === 'select') {
      if (hitNode) {
        draggingNodeId = hitNode.id;
        dragMoved = false;
        canvas.style.cursor = 'grabbing';
      } else if (hitEdge) {
        cb.onRequestEdgeWeightEdit(hitEdge);
      }
      return;
    }

    if (tool === 'add-node') {
      if (!hitNode) {
        const nextId =
          graph.nodes.length === 0 ? 0 : Math.max(...graph.nodes.map((n) => n.id)) + 1;
        graph.nodes.push({
          id: nextId,
          label: String(nextId),
          x: Math.round(wx),
          y: Math.round(wy),
        });
        if (graph.sourceId === null) graph.sourceId = nextId;
        else if (graph.targetId === null && graph.sourceId !== nextId) graph.targetId = nextId;
        cb.onGraphMutated(`Added node ${nextId}`);
      }
      return;
    }

    if (tool === 'add-edge') {
      if (hitNode) {
        edgeStartNodeId = hitNode.id;
        cb.onDraftEdgeChange({ fromId: hitNode.id, toX: wx, toY: wy });
      }
      return;
    }

    if (tool === 'set-source' && hitNode) {
      graph.sourceId = hitNode.id;
      if (graph.targetId === hitNode.id) {
        graph.targetId = graph.nodes.find((n) => n.id !== hitNode.id)?.id ?? null;
      }
      cb.onGraphMutated(`Set source to node ${hitNode.label}`);
      return;
    }

    if (tool === 'set-target' && hitNode) {
      graph.targetId = hitNode.id;
      if (graph.sourceId === hitNode.id) {
        graph.sourceId = graph.nodes.find((n) => n.id !== hitNode.id)?.id ?? null;
      }
      cb.onGraphMutated(`Set target to node ${hitNode.label}`);
      return;
    }

    if (tool === 'erase') {
      if (hitNode) {
        removeNode(graph, hitNode.id);
        cb.onGraphMutated(`Removed node ${hitNode.label}`);
      } else if (hitEdge) {
        graph.edges = graph.edges.filter((e) => e.id !== hitEdge.id);
        cb.onGraphMutated(`Removed edge ${hitEdge.id}`);
      }
    }
  };

  const onMouseMove = (ev: MouseEvent) => {
    const { sx, sy } = getLocalCoords(ev);
    const cam = cb.getCamera();

    if (panning) {
      cb.setCamera({
        ...cam,
        tx: panOriginTx + (sx - panStartX),
        ty: panOriginTy + (sy - panStartY),
      });
      cb.onRedraw();
      return;
    }

    const { x: wx, y: wy } = screenToWorld(sx, sy, cam);
    const graph = cb.getGraph();

    if (draggingNodeId !== null) {
      const node = graph.nodes.find((n) => n.id === draggingNodeId);
      if (node) {
        node.x = Math.round(wx);
        node.y = Math.round(wy);
        dragMoved = true;
        cb.onRedraw();
      }
      return;
    }

    if (edgeStartNodeId !== null) {
      cb.onDraftEdgeChange({ fromId: edgeStartNodeId, toX: wx, toY: wy });
      cb.onRedraw();
      return;
    }

    const hitNode = hitTestNode(graph, wx, wy);
    const hitEdge = hitNode ? null : hitTestEdge(graph, wx, wy);
    cb.onHoverChange(hitNode?.id ?? null, hitEdge?.id ?? null);

    const tool = cb.getTool();
    if (tool === 'select') {
      canvas.style.cursor = hitNode ? 'grab' : hitEdge ? 'pointer' : 'default';
    } else if (tool === 'add-node' || tool === 'add-edge') {
      canvas.style.cursor = 'crosshair';
    } else {
      canvas.style.cursor = hitNode || hitEdge ? 'pointer' : 'default';
    }
  };

  const onMouseUp = (ev: MouseEvent) => {
    const { sx, sy } = getLocalCoords(ev);
    const { x: wx, y: wy } = screenToWorld(sx, sy, cb.getCamera());
    const graph = cb.getGraph();

    if (panning) {
      panning = false;
      canvas.style.cursor = 'default';
    }

    if (draggingNodeId !== null) {
      const moved = dragMoved;
      draggingNodeId = null;
      dragMoved = false;
      canvas.style.cursor = 'default';
      if (moved) {
        cb.onGraphMutated('Moved node');
      }
    }

    if (edgeStartNodeId !== null) {
      const targetNode = hitTestNode(graph, wx, wy);
      const fromId = edgeStartNodeId;
      edgeStartNodeId = null;
      cb.onDraftEdgeChange(null);

      if (targetNode && targetNode.id !== fromId) {
        const fromNode = graph.nodes.find((n) => n.id === fromId);
        if (fromNode) {
          const id = makeEdgeId(fromId, targetNode.id, graph.directed);
          const existing = graph.edges.find((e) => e.id === id);
          if (!existing) {
            graph.edges.push({
              id,
              from: graph.directed ? fromId : Math.min(fromId, targetNode.id),
              to: graph.directed ? targetNode.id : Math.max(fromId, targetNode.id),
              weight: roundedCoordWeight(fromNode, targetNode),
            });
            cb.onGraphMutated(`Connected ${fromNode.label} to ${targetNode.label}`);
          } else {
            cb.onRequestEdgeWeightEdit(existing);
          }
        }
      } else {
        cb.onRedraw();
      }
    }
  };

  const onContextMenu = (ev: MouseEvent) => {
    ev.preventDefault();
    const { sx, sy } = getLocalCoords(ev);
    const { x: wx, y: wy } = screenToWorld(sx, sy, cb.getCamera());
    const graph = cb.getGraph();
    const hitNode = hitTestNode(graph, wx, wy);
    if (hitNode) {
      removeNode(graph, hitNode.id);
      cb.onGraphMutated(`Removed node ${hitNode.label}`);
      return;
    }
    const hitEdge = hitTestEdge(graph, wx, wy);
    if (hitEdge) {
      graph.edges = graph.edges.filter((e) => e.id !== hitEdge.id);
      cb.onGraphMutated(`Removed edge ${hitEdge.id}`);
    }
  };

  const onWheel = (ev: WheelEvent) => {
    ev.preventDefault();
    const { sx, sy } = getLocalCoords(ev);
    const cam = cb.getCamera();
    const zoomFactor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextScale = Math.min(2.6, Math.max(0.28, cam.scale * zoomFactor));
    const ratio = nextScale / cam.scale;
    cb.setCamera({
      scale: nextScale,
      tx: sx - (sx - cam.tx) * ratio,
      ty: sy - (sy - cam.ty) * ratio,
    });
    cb.onRedraw();
  };

  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContextMenu);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return () => {
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', onMouseUp);
    canvas.removeEventListener('contextmenu', onContextMenu);
    canvas.removeEventListener('wheel', onWheel);
  };
}

function removeNode(graph: Graph, nodeId: number): void {
  graph.nodes = graph.nodes.filter((n) => n.id !== nodeId);
  graph.edges = graph.edges.filter((e) => e.from !== nodeId && e.to !== nodeId);
  if (graph.sourceId === nodeId) graph.sourceId = graph.nodes[0]?.id ?? null;
  if (graph.targetId === nodeId) {
    graph.targetId = graph.nodes.find((n) => n.id !== graph.sourceId)?.id ?? null;
  }
}
