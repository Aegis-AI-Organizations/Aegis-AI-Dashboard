import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2,
  BookOpen,
  Compass,
  LogOut,
  MoreHorizontal,
  Sparkles,
  User,
} from "lucide-react";
import { css, cx } from "styled-system/css";
import { flex } from "styled-system/patterns";
import { config } from "../../config";
import { useAuthStore } from "../../store/AuthStore";
import { useOnboardingStore } from "../../store/OnboardingStore";
import { startOnboardingTour } from "../../lib/onboardingTour";
import { getRoleLabel } from "../../utils/roleLabels";
import { ProfileCircle } from "../ui/ProfileCircle";
import { ConfirmationModal } from "../ui/ConfirmationModal";

const itemClass = css({
  display: "flex",
  alignItems: "center",
  gap: "2.5",
  w: "full",
  px: "4",
  py: "2.5",
  fontSize: "sm",
  color: "fg2",
  textAlign: "left",
  _hover: { bg: "tint", color: "fg" },
});

const iconClass = css({ w: "4", h: "4", color: "muted", flexShrink: 0 });

/** Profile card pinned to the bottom of the sidebar, opening a menu above it. */
export const UserMenu: React.FC<{ onNavigate?: () => void }> = ({
  onNavigate,
}) => {
  const user = useAuthStore((s) => s.user);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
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

  if (!user?.name) return null;

  const go = (path: string) => {
    setIsOpen(false);
    navigate(path);
    onNavigate?.();
  };

  return (
    <div
      ref={containerRef}
      className={css({ position: "relative", mt: "auto", pt: "3" })}
    >
      {isOpen && (
        <div
          role="menu"
          className={css({
            position: "absolute",
            bottom: "calc(100% + 8px)",
            left: "0",
            right: "0",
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
            className={css({
              px: "4",
              py: "3",
              borderBottom: "1px solid {colors.line}",
            })}
          >
            <p
              className={css({
                fontSize: "sm",
                fontWeight: "500",
                color: "fg",
                truncate: true,
              })}
            >
              {user.name}
            </p>
          </div>

          <div className={css({ py: "1.5" })}>
            <button
              type="button"
              role="menuitem"
              onClick={() => go("/settings")}
              className={itemClass}
            >
              <User className={iconClass} />
              Paramètres du compte
            </button>
            {user.role === "owner" && (
              <button
                type="button"
                role="menuitem"
                onClick={() => go("/company-settings")}
                className={itemClass}
              >
                <Building2 className={iconClass} />
                Entreprise
              </button>
            )}
            <a
              role="menuitem"
              href={config.docsBaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className={itemClass}
            >
              <BookOpen className={iconClass} />
              Documentation
            </a>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                useOnboardingStore
                  .getState()
                  .openTrailer(() => useOnboardingStore.getState().openIntro());
              }}
              className={itemClass}
            >
              <Sparkles className={iconClass} />
              Revoir l&apos;introduction
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                startOnboardingTour(user.role);
              }}
              className={itemClass}
            >
              <Compass className={iconClass} />
              Visite guidée
            </button>
          </div>

          <div
            className={css({
              borderTop: "1px solid {colors.line}",
              py: "1.5",
            })}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                setLogoutOpen(true);
              }}
              className={itemClass}
            >
              <LogOut className={iconClass} />
              Déconnexion
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        data-tour="user-menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((v) => !v)}
        className={cx(
          flex({
            w: "full",
            align: "center",
            gap: "2.5",
          }),
          css({
            px: "2",
            py: "2",
            borderRadius: "sm",
            _hover: { bg: "tint" },
            textAlign: "left",
          }),
        )}
      >
        <ProfileCircle size="sm" />
        <div className={css({ minW: 0, flex: 1 })}>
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
            className={css({ fontSize: "2xs", color: "muted", truncate: true })}
          >
            {getRoleLabel(user.role)}
          </p>
        </div>
        <MoreHorizontal
          className={css({ w: "4", h: "4", color: "muted", flexShrink: 0 })}
        />
      </button>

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
    </div>
  );
};
