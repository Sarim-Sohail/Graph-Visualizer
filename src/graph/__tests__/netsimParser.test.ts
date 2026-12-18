import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseGraphText, serializeGraphJson } from '../netsimParser';

describe('parseGraphText', () => {
  it('parses the legacy NETSIM input10.txt dataset accurately', () => {
    const raw = readFileSync(resolve(process.cwd(), 'samples/input10.txt'), 'utf-8');
    const result = parseGraphText(raw);

    expect(result.format).toBe('netsim');
    expect(result.graph.nodes).toHaveLength(10);
    expect(result.graph.sourceId).toBe(1);
    expect(result.graph.directed).toBe(false);
    // All 10 nodes have symmetric undirected edges; 40 directed half-edges => 20 unique undirected edges
    expect(result.graph.edges).toHaveLength(20);

    // Spot check edge 0-7: raw cost 54000000 / 1e7 = 5.4
    const edge07 = result.graph.edges.find((e) => e.id === '0-7');
    expect(edge07).toBeDefined();
    expect(edge07?.weight).toBeCloseTo(5.4, 2);

    // Coordinates should be normalized into the canvas viewport bounds
    for (const node of result.graph.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(60);
      expect(node.x).toBeLessThanOrEqual(860);
      expect(node.y).toBeGreaterThanOrEqual(45);
      expect(node.y).toBeLessThanOrEqual(515);
    }
  });

  it('parses plain edge-list text with optional weights and comments', () => {
    const text = `
      # Simple weighted edge list
      A B 4.5
      B C 2
      A C 10
    `;
    const result = parseGraphText(text);
    expect(result.format).toBe('edge-list');
    expect(result.graph.nodes).toHaveLength(3);
    expect(result.graph.edges).toHaveLength(3);
    expect(result.graph.edges[0].weight).toBe(4.5);
  });

  it('round-trips JSON graph exports cleanly', () => {
    const raw = readFileSync(resolve(process.cwd(), 'samples/input10.txt'), 'utf-8');
    const original = parseGraphText(raw).graph;
    const json = serializeGraphJson(original);
    const reparsed = parseGraphText(json);

    expect(reparsed.format).toBe('json');
    expect(reparsed.graph.nodes).toHaveLength(original.nodes.length);
    expect(reparsed.graph.edges).toHaveLength(original.edges.length);
    expect(reparsed.graph.sourceId).toBe(original.sourceId);
  });

  it('parses all 10 legacy NETSIM benchmark files (input10..input100) without error', () => {
    for (const size of [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]) {
      const raw = readFileSync(resolve(process.cwd(), `samples/input${size}.txt`), 'utf-8');
      const result = parseGraphText(raw);
      expect(result.format).toBe('netsim');
      expect(result.graph.nodes).toHaveLength(size);
      expect(result.graph.edges.length).toBeGreaterThan(0);
    }
  });

  it('throws on empty input', () => {
    expect(() => parseGraphText('   ')).toThrow(/empty/i);
  });
});
