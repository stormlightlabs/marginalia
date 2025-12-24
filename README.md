# PDFStorm2

## Markdown

### Rendering

- `react-markdown` for safe Markdown → React rendering
- Pipeline plugins:
    - `remark-parse` (Markdown → mdast AST)
    - `remark-gfm` (tables, task lists, strikethrough, autolinks, etc.)
    - `remark-frontmatter` (YAML/TOML frontmatter support)
    - `remark-math` + `rehype-katex` for LaTeX math in notes
- `remark-rehype` (mdast → hast)
- `rehype-react` (hast → React)

### Editing

- `@uiw/react-codemirror`

### Frontmatter parsing

- `remark-frontmatter`

### Extensibility

- `remark-directive`

## Adapters

### Storage

Web: OPFS / FS Access / IndexedDB implementations

Desktop: Markdown vault, OPFS, fs, tauri commands

## Parking Lot

### PDF Viewer

- Add error boundaries around PDF rendering components
- Individual page loading spinners

---

- Cache page dimensions per page instead of estimating from first page
- Calculate zoom presets based on actual container dimensions (currently hardcoded to 1.2 and 1.0)
- Implement disposal policy for page resources to prevent leaks in long sessions
- Handle varying page sizes within the same document
- Add debouncing/throttling for better scroll performance

### PDF.js Integration

- Replace custom text rendering with PDF.js's built-in TextLayer class
- Replace custom annotation rendering with PDF.js's built-in AnnotationLayer utilities
- Bundle PDF.js worker locally instead of using CDN

### Library

- Wire up existing OPFS storage adapter
- Use IndexedDB for document metadata and recent files
- Display and navigate recent documents
- Copy file handles into OPFS-backed library store
- Store and restore file handles between sessions

### UI Features

- Generate and display page thumbnails
- UI for searching text across the document
- Navigate to internal destinations (PDF link targets)

### Testing

- Tests for layers (TextLayer, AnnotationLayer, CanvasLayer) and viewer components
- Roundtrip tests for viewport ↔ PDF coordinate conversions
- Rotation/scale invariants
- Memory usage and page rendering behavior

### Utilities

- Wire up `renderPageToImage`, `exportPageAsImage` functions to UI
- Use render utilities for thumbnail preview generation
