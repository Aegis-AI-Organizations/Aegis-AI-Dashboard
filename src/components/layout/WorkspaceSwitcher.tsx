import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Globe, Lock, Plus } from "lucide-react";
import { css, cx } from "styled-system/css";
import { flex } from "styled-system/patterns";
import { useAuthStore } from "../../store/AuthStore";
import { useWorkspaces } from "../../hooks/useWorkspaces";
import { CreateWorkspaceModal } from "./CreateWorkspaceModal";

export const WorkspaceSwitcher: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const { workspaces, createWorkspace, switchWorkspace } = useWorkspaces();
  const [isOpen, setIsOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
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

  return (
    <div
      ref={containerRef}
      className={css({ position: "relative" })}
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className={flex({
          align: "center",
          gap: "2",
          px: "3",
          py: "1.5",
          borderRadius: "lg",
          bg: "whiteAlpha.50",
          border: "1px solid",
          borderColor: "whiteAlpha.100",
          color: "white",
          fontSize: "sm",
          fontWeight: "medium",
          _hover: { bg: "whiteAlpha.100" },
          transition: "colors",
          maxW: "48",
        })}
      >
        <span className={css({ truncate: true })}>{activeName}</span>
        <ChevronDown className={css({ w: "4", h: "4", color: "gray.400" })} />
      </button>

      {isOpen && (
        <div
          role="menu"
          className={css({
            position: "absolute",
            top: "calc(100% + 8px)",
            right: "0",
            w: "64",
            bg: "bg.card",
            border: "1px solid",
            borderColor: "whiteAlpha.100",
            borderRadius: "xl",
            boxShadow: "2xl",
            overflow: "hidden",
            zIndex: "50",
            animation: "fadeIn 0.15s ease-out",
          })}
        >
          <div className={css({ maxH: "64", overflowY: "auto" })}>
            {workspaces.map((workspace) => (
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
                  py: "3",
                  bg: workspace.active ? "cyan.500/10" : "transparent",
                  _hover: { bg: "whiteAlpha.50" },
                  textAlign: "left",
                })}
              >
                <span
                  className={flex({
                    align: "center",
                    gap: "2",
                    color: "white",
                    fontSize: "sm",
                    fontWeight: "medium",
                    truncate: true,
                  })}
                >
                  {workspace.visibility === "private" ? (
                    <Lock
                      className={css({ w: "3.5", h: "3.5", color: "gray.400" })}
                    />
                  ) : (
                    <Globe
                      className={css({ w: "3.5", h: "3.5", color: "gray.400" })}
                    />
                  )}
                  {workspace.name}
                </span>
                <span
                  className={cx(
                    css({
                      fontSize: "10px",
                      fontWeight: "bold",
                      px: "2",
                      py: "0.5",
                      borderRadius: "md",
                      flexShrink: "0",
                    }),
                    workspace.visibility === "private"
                      ? css({ bg: "gray.500/10", color: "gray.400" })
                      : css({ bg: "emerald.500/10", color: "emerald.400" }),
                  )}
                >
                  {workspace.visibility === "private" ? "Privé" : "Partagé"}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setIsCreateOpen(true);
            }}
            className={flex({
              w: "full",
              align: "center",
              gap: "2",
              px: "4",
              py: "3",
              borderTop: "1px solid",
              borderColor: "whiteAlpha.100",
              color: "cyan.400",
              fontSize: "sm",
              fontWeight: "medium",
              _hover: { bg: "whiteAlpha.50" },
            })}
          >
            <Plus className={css({ w: "4", h: "4" })} />
            Nouvel espace
          </button>
        </div>
      )}

      <CreateWorkspaceModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreate={createWorkspace}
      />
    </div>
  );
};
