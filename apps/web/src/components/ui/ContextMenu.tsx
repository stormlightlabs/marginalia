import { useEffect, useRef } from "react";

export type ContextMenuItem = {
  label: string;
  icon?: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  separator?: never;
} | { separator: true; label?: never; icon?: never; onClick?: never; danger?: never; disabled?: never };

type ContextMenuProps = { x: number; y: number; items: ContextMenuItem[]; onClose: () => void };

export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  useEffect(() => {
    if (!menuRef.current) return;

    const menu = menuRef.current;
    const rect = menu.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let adjustedX = x;
    let adjustedY = y;

    if (x + rect.width > viewportWidth) {
      adjustedX = viewportWidth - rect.width - 8;
    }

    if (y + rect.height > viewportHeight) {
      adjustedY = viewportHeight - rect.height - 8;
    }

    menu.style.left = `${adjustedX}px`;
    menu.style.top = `${adjustedY}px`;
  }, [x, y]);

  return (
    <div
      ref={menuRef}
      className="fixed z-50 min-w-45 bg-surface-1 border border-border rounded shadow-lg py-1"
      style={{ left: x, top: y }}>
      {items.map((item, index) => {
        if (item.separator) {
          return <div key={index} className="my-1 border-t border-border" />;
        }

        return (
          <button
            key={index}
            onClick={() => {
              if (!item.disabled) {
                item.onClick();
                onClose();
              }
            }}
            disabled={item.disabled}
            className={`w-full px-3 py-2 text-left text-sm flex items-center gap-2 transition-colors ${
              item.disabled
                ? "text-text-3 cursor-not-allowed"
                : item.danger
                ? "text-danger hover:bg-danger/10"
                : "text-text-1 hover:bg-surface-2"
            }`}>
            {item.icon && <i className={`${item.icon} w-4 h-4`} />}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
