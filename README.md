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
