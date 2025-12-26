# Marginalia

Marginalia is a PDF/EPUB reader and annotator application with rich annotation capabilities and markdown-linked notes.

## Features

### Document Library

- Recent documents with metadata and smart deduplication using PDF fingerprints
- OPFS storage for offline access
- Drag and drop file opening with File System Access API support

### PDF Viewer

- Basic viewer with...
    - multi-page navigation & a thumbnail sidebar
    - Zoom controls with preset levels and custom percentages
    - Page rotation and responsive layout

### Annotations

- **Text Highlights**: Select and highlight text in 5 colors (keyboard shortcut: S)
- **Area/Post-It Notes**: Create rectangular annotations over any region (keyboard shortcut: A)
- **Markdown Notes**: Attach markdown-formatted notes to any annotation

### Export & Persistence

- Export annotations and notes as ZIP files

## Parking Lot

### PDF Viewer

- OCR via [Tesseract.js](https://tesseract.projectnaptha.com/)
- Cache page dimensions per page instead of estimating from first page
- Calculate zoom presets based on actual container dimensions (currently hardcoded to 1.2 and 1.0)
- Implement disposal policy for page resources to prevent leaks in long sessions
- Handle varying page sizes within the same document
- Add debouncing/throttling for better scroll performance

### PDF.js Integration

- Replace custom text rendering with PDF.js's built-in TextLayer class
- Replace custom annotation rendering with PDF.js's built-in AnnotationLayer utilities
- Bundle PDF.js worker locally instead of using CDN

### UI Features

- UI for searching text across the document
- Navigate to internal destinations (PDF link targets)

### Testing

- Tests for layers (TextLayer, AnnotationLayer, CanvasLayer) and viewer components
- Roundtrip tests for viewport ↔ PDF coordinate conversions
- Rotation/scale invariants
- Memory usage and page rendering behavior
