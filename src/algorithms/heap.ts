export interface HeapItem<T> {
  priority: number;
  tieBreaker: number;
  value: T;
}

/**
 * Deterministic binary min-heap with tie-breaker ordering.
 */
export class MinHeap<T> {
  private items: HeapItem<T>[] = [];
  private seq = 0;

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  push(value: T, priority: number): void {
    this.items.push({ priority, tieBreaker: this.seq++, value });
    this.siftUp(this.items.length - 1);
  }

  pop(): HeapItem<T> | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      this.siftDown(0);
    }
    return top;
  }

  peekAllSorted(limit = 8): HeapItem<T>[] {
    return [...this.items].sort((a, b) => this.compare(a, b)).slice(0, limit);
  }

  private compare(a: HeapItem<T>, b: HeapItem<T>): number {
    if (a.priority !== b.priority) return a.priority - b.priority;
    return a.tieBreaker - b.tieBreaker;
  }

  private siftUp(index: number): void {
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(this.items[i], this.items[parent]) >= 0) break;
      [this.items[i], this.items[parent]] = [this.items[parent], this.items[i]];
      i = parent;
    }
  }

  private siftDown(index: number): void {
    let i = index;
    const n = this.items.length;
    while (true) {
      let smallest = i;
      const left = 2 * i + 1;
      const right = 2 * i + 2;
      if (left < n && this.compare(this.items[left], this.items[smallest]) < 0) {
        smallest = left;
      }
      if (right < n && this.compare(this.items[right], this.items[smallest]) < 0) {
        smallest = right;
      }
      if (smallest === i) break;
      [this.items[i], this.items[smallest]] = [this.items[smallest], this.items[i]];
      i = smallest;
    }
  }
}
