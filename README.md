# Marginalia

Marginalia is a PDF/EPUB reader and annotator application

## Adapters

### Storage

Web: OPFS / FS Access / IndexedDB implementations

Desktop: Markdown vault, OPFS, fs, tauri commands

## Parking Lot

### PDF Viewer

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
