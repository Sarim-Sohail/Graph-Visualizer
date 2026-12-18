# Graph Visualizer

An interactive graph algorithm visualizer built with TypeScript, Vite, and HTML5 Canvas.

This originally started as a university algorithms assignment that only worked with a specific `NETSIM` text format across a bunch of separate HTML pages and a local Express server. I rebuilt it into a single client-side tool where you can draw and edit graphs directly, scrub through algorithm execution step by step, compare two algorithms side by side on the same topology, and still drop in the original `input*.txt` benchmark files without needing any backend.

![Side-by-side Race Mode comparing Dijkstra and A* on the City Grid preset](docs/preview-race-mode.png)

## What's inside

- **10 algorithms with step-by-step traces**
  - Shortest path: **A\*** (admissible Euclidean heuristic), **Dijkstra** (binary min-heap), **Bellman-Ford** (negative weights + negative cycle detection), **Floyd-Warshall** (all-pairs distance matrix)
  - Traversal: **BFS**, **DFS**
  - Minimum spanning trees: **Kruskal** (Union-Find with path compression & rank), **Prim** (min-heap), **Boruvka** (parallel component rounds)
  - Network analysis: **Local & global clustering coefficient** with triangle highlighting
- **Race Mode**: run any two algorithms side by side on the exact same graph (for example, Dijkstra vs. A\* on a grid with an obstacle, or Kruskal vs. Prim on a weighted mesh) and compare visited nodes, relaxations, comparisons, and final cost live.
- **Time-travel playback**: pause, step forward or back, adjust speed (`0.5x` to `8x`), or drag the timeline scrubber to any point in the trace while inspecting the live heap, queue, stack, distance table, or Floyd-Warshall matrix.
- **Interactive canvas editor**: click to add nodes, drag between nodes to create edges, click any edge to edit its weight (including negative values), drag nodes around live, pan/zoom, toggle directed vs. undirected mode, or right-click to delete.
- **Built-in presets & file import**: includes curated presets (City Grid, Regional Mesh, Negative Weights, Negative Cycle Trap, Clustered Communities), a random planar-ish generator, JSON export/import, simple `u v weight` edge lists, and full browser-side parsing for the original `NETSIM` `.txt` files stored in `public/samples/`.

| Kruskal MST | Clustering Coefficient |
| :---: | :---: |
| ![Kruskal MST on Regional Mesh](docs/preview-kruskal.png) | ![Clustering Coefficient on Clustered Communities](docs/preview-clustering.png) |

## Running locally

```bash
npm install
npm run dev
```

Run the test suite (algorithm correctness + NETSIM / edge-list / JSON parsing):

```bash
npm test
```

Type-check and build a static production bundle:

```bash
npm run build
```

## Project structure

```text
src/
├── algorithms/
│   ├── heap.ts               # Deterministic binary min-heap
│   ├── unionFind.ts          # Disjoint-set union (path compression + union by rank)
│   ├── shortestPath.ts       # A*, Dijkstra, Bellman-Ford, Floyd-Warshall, BFS, DFS
│   ├── mst.ts                # Kruskal, Prim, Boruvka
│   ├── clustering.ts         # Local & global clustering coefficient
│   └── __tests__/            # Vitest suite checking parity & edge cases
├── graph/
│   ├── types.ts              # Graph, step snapshot, and result types
│   ├── netsimParser.ts       # Browser-side NETSIM .txt, edge-list, and JSON parser
│   ├── presets.ts            # Built-in presets and random graph generator
│   └── __tests__/            # Parser unit tests against public/samples/input10.txt
├── canvas/
│   ├── renderer.ts           # HiDPI Canvas renderer with pan/zoom and overlays
│   └── controller.ts         # Mouse/wheel editor interactions
├── main.ts                   # UI state, Race Mode, Inspector, playback controls
└── styles.css                # Material Design 3 light/dark layout styles
public/samples/               # Original input10.txt .. input100.txt NETSIM benchmarks
```

## Keyboard shortcuts

- `Space`: play / pause
- `Left` / `Right`: step backward / forward
- `Home` / `End`: jump to start / end of trace
- `1` to `6`: switch canvas tools (Select, Add Node, Add Edge, Set Source, Set Target, Erase)
- `F`: fit graph to viewport
- `Right-click`: delete hovered node or edge
