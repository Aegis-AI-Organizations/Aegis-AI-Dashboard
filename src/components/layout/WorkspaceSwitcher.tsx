import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  Check,
  ChevronDown,
  Globe,
  Lock,
  Search,
} from "lucide-react";
import { css } from "styled-system/css";
import { flex } from "styled-system/patterns";
import { useAuthStore } from "../../store/AuthStore";
import { useWorkspaces } from "../../hooks/useWorkspaces";

export const WorkspaceSwitcher: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const { workspaces, switchWorkspace } = useWorkspaces();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFilter("");
    filterRef.current?.focus();
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const activeName =
    workspaces.find((w) => w.active)?.name || user?.company_name || "Espace";
  const visibleWorkspaces = workspaces.filter((w) =>
    w.name.toLowerCase().includes(filter.toLowerCase()),
  );

  return (
    <div
      ref={containerRef}
      data-tour="workspace-switcher"
      className={css({ position: "relative" })}
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={flex({
          w: "full",
          align: "center",
          justify: "space-between",
          gap: "2",
          h: "32px",
          px: "2.5",
          borderRadius: "sm",
          color: "fg",
          fontSize: "sm",
          fontWeight: "500",
          _hover: { bg: "tint" },
          transition: "colors",
        })}
      >
        <span className={css({ truncate: true })}>{activeName}</span>
        <ChevronDown
          className={css({ w: "4", h: "4", color: "muted", flexShrink: 0 })}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className={css({
            position: "absolute",
            top: "calc(100% + 6px)",
            left: "0",
            w: "full",
            bg: "panel",
            border: "1px solid {colors.line2}",
            borderRadius: "lg",
            boxShadow: "0 40px 100px -20px oklch(0% 0 0 / 0.85)",
            overflow: "hidden",
            zIndex: "50",
            animation: "fadeIn 0.15s ease-out",
          })}
        >
          <div
            className={flex({
              align: "center",
              gap: "2",
              px: "3.5",
              borderBottom: "1px solid {colors.line}",
            })}
          >
            <Search
              className={css({
                w: "3.5",
                h: "3.5",
                color: "faint",
                flexShrink: 0,
              })}
            />
            <input
              ref={filterRef}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Rechercher un espace…"
              aria-label="Rechercher un espace"
              className={css({
                flex: 1,
                minW: "0",
                bg: "transparent",
                py: "2.5",
                fontSize: "sm",
                color: "fg",
                outline: "none",
                _placeholder: { color: "faint" },
              })}
            />
          </div>
          <div className={css({ maxH: "64", overflowY: "auto" })}>
            {visibleWorkspaces.length === 0 && (
              <p
                className={css({
                  px: "4",
                  py: "4",
                  fontSize: "sm",
                  color: "faint",
                  textAlign: "center",
                })}
              >
                Aucun espace ne correspond à « {filter} ».
              </p>
            )}
            {visibleWorkspaces.map((workspace) => (
              <button
                key={workspace.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setIsOpen(false);
                  if (!workspace.active) {
                    switchWorkspace(workspace.id);
                  }
                }}
                className={flex({
                  w: "full",
                  align: "center",
                  justify: "space-between",
                  gap: "3",
                  px: "4",
                  py: "2.5",
                  bg: workspace.active ? "surface2" : "transparent",
                  _hover: { bg: "tint" },
                  textAlign: "left",
                })}
              >
                <span
                  className={flex({
                    align: "center",
                    gap: "2",
                    minW: "0",
                    color: "fg",
                    fontSize: "sm",
                    fontWeight: "500",
                  })}
                >
                  {workspace.visibility === "private" ? (
                    <Lock
                      className={css({
                        w: "3.5",
                        h: "3.5",
                        color: "muted",
                        flexShrink: 0,
                      })}
                    />
                  ) : (
                    <Globe
                      className={css({
                        w: "3.5",
                        h: "3.5",
                        color: "muted",
                        flexShrink: 0,
                      })}
                    />
                  )}
                  <span className={css({ truncate: true, minW: "0" })}>
                    {workspace.name}
                  </span>
                </span>
                {workspace.active && (
                  <Check
                    role="img"
                    aria-label="Espace actif"
                    className={css({
                      w: "4",
                      h: "4",
                      color: "accentInk",
                      flexShrink: 0,
                    })}
                  />
                )}
              </button>
            ))}
          </div>

          {user?.role === "owner" && (
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate("/company-settings");
              }}
              className={flex({
                w: "full",
                align: "center",
                gap: "2",
                px: "4",
                py: "3",
                borderTop: "1px solid {colors.line}",
                color: "accentInk",
                fontSize: "sm",
                fontWeight: "500",
                _hover: { bg: "tint" },
              })}
            >
              <Building2 className={css({ w: "4", h: "4" })} />
              Gérer les espaces
            </button>
          )}
        </div>
      )}
    </div>
  );
};
