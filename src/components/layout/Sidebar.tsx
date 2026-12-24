import React from "react";
import { NavLink } from "react-router-dom";
import { Search } from "lucide-react";
import { css } from "styled-system/css";
import { flex } from "styled-system/patterns";
import { navItemsFor } from "../../constants/navigation";
import { useAuthStore } from "../../store/AuthStore";
import { Logo } from "../ui/kit";
import { UserMenu } from "./UserMenu";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";

/** Navigation, shared by the desktop sidebar and the mobile menu. */
export const SidebarContent: React.FC<{
  onNavigate?: () => void;
  onOpenSearch?: () => void;
}> = ({ onNavigate, onOpenSearch }) => {
  const user = useAuthStore((s) => s.user);
  return (
    <>
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "2.5",
          h: "40px",
          px: "2",
          mb: "2",
          flexShrink: 0,
        })}
      >
        <Logo />
        <span
          className={css({
            fontFamily: "display",
            fontWeight: "600",
            fontSize: "sm",
            letterSpacing: "0.06em",
          })}
        >
          AEGIS AI
        </span>
      </div>
      <div className={css({ mb: "2" })}>
        <WorkspaceSwitcher />
      </div>
      <button
        type="button"
        data-tour="search"
        onClick={onOpenSearch}
        className={flex({
          align: "center",
          gap: "2",
          w: "full",
          h: "32px",
          px: "2.5",
          mb: "3",
          borderRadius: "sm",
          bg: "tint",
          border: "1px solid {colors.line2}",
          color: "muted",
          fontSize: "12.5px",
          _hover: { bg: "tint2" },
          flexShrink: 0,
        })}
      >
        <Search size={14} />
        <span className={css({ flex: 1, textAlign: "left" })}>
          Recherche rapide…
        </span>
        <kbd
          className={css({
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
      <nav
        aria-label="Navigation principale"
        className={css({ display: "grid", gap: "2px" })}
      >
        {navItemsFor(user?.role)
          .filter((item) => !item.hideFromSidebar)
          .map((item) => (
            <NavLink
              key={item.path}
              {...(item.path === "/agents"
                ? { "data-tour": "nav-agents" }
                : {})}
              to={item.path}
              end={item.path === "/"}
              onClick={onNavigate}
              className={css({
                display: "flex",
                alignItems: "center",
                gap: "2.5",
                h: "34px",
                px: "2.5",
                borderRadius: "sm",
                color: "muted",
                fontSize: "sm",
                fontWeight: "500",
                transition: "color 0.2s, background 0.2s",
                _hover: { color: "fg2", bg: "tint" },
                "&[aria-current=page]": {
                  color: "fg",
                  bg: "surface2",
                  boxShadow: "inset 0 1px 0 oklch(100% 0 0 / 0.05)",
                },
              })}
            >
              <item.icon
                className={css({ w: "16px", h: "16px", strokeWidth: 1.75 })}
              />
              {item.label}
            </NavLink>
          ))}
      </nav>
      <UserMenu onNavigate={onNavigate} />
    </>
  );
};

export const Sidebar: React.FC<{ onOpenSearch?: () => void }> = ({
  onOpenSearch,
}) => (
  <aside
    className={css({
      display: { base: "none", md: "flex" },
      flexDirection: "column",
      w: "236px",
      flexShrink: 0,
      h: "full",
      overflowY: "auto",
      px: "2.5",
      py: "3",
      bg: "bg",
      borderRight: "1px solid {colors.line}",
    })}
  >
    <SidebarContent onOpenSearch={onOpenSearch} />
  </aside>
);
