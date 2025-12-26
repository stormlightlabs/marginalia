import { useState } from "react";
import { ContextMenu, type ContextMenuItem } from "../components/ui/ContextMenu";

export function useContextMenu() {
  const [menuState, setMenuState] = useState<{ x: number; y: number; items: ContextMenuItem[] } | null>(null);

  const showContextMenu = (e: React.MouseEvent, items: ContextMenuItem[]) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuState({ x: e.clientX, y: e.clientY, items });
  };

  const closeContextMenu = () => {
    setMenuState(null);
  };

  const ContextMenuComponent = menuState
    ? <ContextMenu x={menuState.x} y={menuState.y} items={menuState.items} onClose={closeContextMenu} />
    : null;

  return { showContextMenu, closeContextMenu, ContextMenuComponent };
}
