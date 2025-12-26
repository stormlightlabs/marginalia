import type { RecentEntry } from "marginalia-core";

type RecentListProps = {
  entries: RecentEntry[];
  onSelect: (entry: RecentEntry) => void;
  onRemove: (docId: string) => void;
};

export function RecentList({ entries, onSelect, onRemove }: RecentListProps) {
  if (entries.length === 0) {
    return (
      <div className="text-center py-8 text-text-2">
        <p>No recent documents</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {entries.map((entry) => (
        <div
          key={entry.docId}
          className="flex items-center justify-between p-4 bg-surface-1 border border-border rounded-lg hover:bg-surface-2 transition-colors group">
          <button onClick={() => onSelect(entry)} className="flex-1 text-left">
            <div className="font-medium text-text-1">{entry.metadata.title}</div>
            {entry.metadata.authors.length > 0 && (
              <div className="text-sm text-text-2">{entry.metadata.authors.join(", ")}</div>
            )}
            <div className="text-xs text-muted mt-1">
              Last opened: {new Date(entry.metadata.lastOpenedAt).toLocaleDateString()}
            </div>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(entry.docId);
            }}
            className="ml-4 p-2 text-text-2 hover:text-danger opacity-0 group-hover:opacity-100 transition-opacity"
            title="Remove from recent">
            <i className="i-bi-trash" />
          </button>
        </div>
      ))}
    </div>
  );
}
