import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { css } from "styled-system/css";
import { SidebarContent } from "./Sidebar";

/** Same navigation as the sidebar, in a panel sliding over the page. */
export const MobileNav: React.FC<{
  open: boolean;
  onClose: () => void;
  onOpenSearch?: () => void;
}> = ({ open, onClose, onOpenSearch }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      onClick={onClose}
      className={css({
        position: "fixed",
        inset: "0",
        zIndex: "90",
        bg: "scrim",
        md: { display: "none" },
        animation: "fadeIn",
      })}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        onClick={(event) => event.stopPropagation()}
        className={css({
          display: "flex",
          flexDirection: "column",
          w: "264px",
          h: "full",
          px: "2.5",
          py: "3",
          overflowY: "auto",
          bg: "bg",
          borderRight: "1px solid {colors.line2}",
        })}
      >
        <SidebarContent
          onNavigate={onClose}
          onOpenSearch={() => {
            onClose();
            onOpenSearch?.();
          }}
        />
      </div>
    </div>,
    document.body,
  );
};
