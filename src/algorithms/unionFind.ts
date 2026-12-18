/**
 * Disjoint-Set Union (Union-Find) with path compression and union by rank.
 */
export class UnionFind {
  private parent = new Map<number, number>();
  private rank = new Map<number, number>();
  private count = 0;

  constructor(nodeIds: number[]) {
    for (const id of nodeIds) {
      this.parent.set(id, id);
      this.rank.set(id, 0);
      this.count++;
    }
  }

  get componentCount(): number {
    return this.count;
  }

  find(x: number): number {
    const p = this.parent.get(x);
    if (p === undefined) {
      this.parent.set(x, x);
      this.rank.set(x, 0);
      this.count++;
      return x;
    }
    if (p === x) return x;
    const root = this.find(p);
    this.parent.set(x, root);
    return root;
  }

  union(a: number, b: number): boolean {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return false;

    const rankA = this.rank.get(rootA) ?? 0;
    const rankB = this.rank.get(rootB) ?? 0;
    if (rankA < rankB) {
      this.parent.set(rootA, rootB);
    } else if (rankA > rankB) {
      this.parent.set(rootB, rootA);
    } else {
      this.parent.set(rootB, rootA);
      this.rank.set(rootA, rankA + 1);
    }
    this.count--;
    return true;
  }

  connected(a: number, b: number): boolean {
    return this.find(a) === this.find(b);
  }

  snapshot(): Record<number, number> {
    const map: Record<number, number> = {};
    for (const id of this.parent.keys()) {
      map[id] = this.find(id);
    }
    return map;
  }
}
