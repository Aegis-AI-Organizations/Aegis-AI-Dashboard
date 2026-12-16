import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChevronRight, LogOut, Menu, Search } from "lucide-react";
import { css } from "styled-system/css";
import { NAV_ITEMS } from "../../constants/navigation";
import { useAuthStore } from "../../store/AuthStore";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { Button } from "../ui/kit";
import { CommandPalette } from "./CommandPalette";
import { MobileNav } from "./MobileNav";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

export const Topbar: React.FC = () => {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const page =
    NAV_ITEMS.find((item) => item.path === pathname)?.label ??
    "Tableau de bord";

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header
      className={css({
        h: "52px",
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        gap: "3",
        px: { base: "4", md: "6" },
        borderBottom: "1px solid {colors.line}",
      })}
    >
      <Button
        variant="ghost"
        icon
        aria-label="Ouvrir le menu"
        className={css({ md: { display: "none" } })}
        onClick={() => setMenuOpen(true)}
      >
        <Menu />
      </Button>
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "2",
          fontSize: "sm",
          color: "muted",
          minW: 0,
          mr: "auto",
          whiteSpace: "nowrap",
        })}
      >
        <span className={css({ hideBelow: "md" })}>Aegis AI</span>
        <ChevronRight
          size={14}
          className={css({ hideBelow: "md", color: "faint" })}
        />
        <span
          className={css({ color: "fg", fontWeight: "500", truncate: true })}
          aria-hidden="true"
        >
          {page}
        </span>
      </div>

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        aria-label="Aller à une page"
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "2",
          h: "30px",
          w: { base: "34px", md: "240px" },
          justifyContent: { base: "center", md: "flex-start" },
          px: { base: "0", md: "11px" },
          borderRadius: "sm",
          bg: "tint",
          border: "1px solid {colors.line2}",
          color: "muted",
          fontSize: "12.5px",
          _hover: { bg: "tint2" },
        })}
      >
        <Search size={14} />
        <span className={css({ hideBelow: "md" })}>Aller à une page…</span>
        <kbd
          className={css({
            hideBelow: "md",
            ml: "auto",
            fontFamily: "mono",
            fontSize: "10.5px",
            border: "1px solid {colors.line2}",
            borderRadius: "4px",
            px: "5px",
          })}
        >
          ⌘K
        </kbd>
      </button>
      <WorkspaceSwitcher />
      <Button
        variant="ghost"
        size="sm"
        icon
        title="Déconnexion"
        onClick={() => setLogoutOpen(true)}
      >
        <LogOut />
      </Button>

      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
      <ConfirmationModal
        isOpen={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={() => {
          clearAuth();
          navigate("/login");
        }}
        title="Déconnexion"
        message="Êtes-vous sûr de vouloir vous déconnecter ? Votre session sera terminée."
        confirmText="Se déconnecter"
        cancelText="Annuler"
      />
    </header>
  );
};
