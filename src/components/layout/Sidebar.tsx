import React from "react";
import { NavLink } from "react-router-dom";
import { css } from "styled-system/css";
import { navItemsFor } from "../../constants/navigation";
import { useAuthStore } from "../../store/AuthStore";
import { getRoleLabel } from "../../utils/roleLabels";
import { Logo } from "../ui/kit";
import { ProfileCircle } from "../ui/ProfileCircle";

/** Navigation, shared by the desktop sidebar and the mobile menu. */
export const SidebarContent: React.FC<{ onNavigate?: () => void }> = ({
  onNavigate,
}) => {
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
      <nav
        aria-label="Navigation principale"
        className={css({ display: "grid", gap: "2px" })}
      >
        {navItemsFor(user?.role).map((item) => (
          <NavLink
            key={item.path}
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
      {user?.name && (
        <div
          className={css({
            mt: "auto",
            pt: "3",
            px: "2",
            display: "flex",
            alignItems: "center",
            gap: "2.5",
          })}
        >
          <ProfileCircle size="sm" />
          <div className={css({ minW: 0 })}>
            <p
              className={css({
                fontSize: "12.5px",
                fontWeight: "500",
                truncate: true,
              })}
            >
              {user.name}
            </p>
            <p
              className={css({
                fontSize: "2xs",
                color: "muted",
                truncate: true,
              })}
            >
              {getRoleLabel(user.role)}
            </p>
          </div>
        </div>
      )}
    </>
  );
};

export const Sidebar: React.FC = () => (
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
    <SidebarContent />
  </aside>
);
