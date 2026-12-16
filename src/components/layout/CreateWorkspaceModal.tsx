import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Loader2, X } from "lucide-react";
import { css } from "styled-system/css";
import { flex } from "styled-system/patterns";
import type { WorkspaceVisibility } from "../../types/auth";

interface CreateWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (name: string, visibility: WorkspaceVisibility) => Promise<unknown>;
}

export const CreateWorkspaceModal: React.FC<CreateWorkspaceModalProps> = ({
  isOpen,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState("");
  const [visibility, setVisibility] = useState<WorkspaceVisibility>("private");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onCreate(name.trim(), visibility);
      setName("");
      setVisibility("private");
      onClose();
    } catch {
      setError("Impossible de créer l'espace pour le moment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div
      className={css({
        position: "fixed",
        inset: "0",
        zIndex: "9999",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: "4",
        bg: "black/60",
        backdropBlur: "sm",
        animation: "fadeIn 0.2s ease-out",
      })}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-workspace-title"
        className={css({
          bg: "bg.card",
          border: "1px solid",
          borderColor: "whiteAlpha.100",
          borderRadius: "xl",
          boxShadow: "2xl",
          maxW: "md",
          w: "full",
          overflow: "hidden",
          animation: "zoomIn 0.2s ease-out",
        })}
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className={css({ p: "6" })}>
          <div className={flex({ align: "center", gap: "4", mb: "4" })}>
            <h3
              id="create-workspace-title"
              className={css({
                fontSize: "lg",
                fontWeight: "semibold",
                color: "white",
              })}
            >
              Nouvel espace
            </h3>
            <button
              type="button"
              onClick={onClose}
              className={css({
                ml: "auto",
                p: "1.5",
                color: "gray.500",
                _hover: { color: "white", bg: "whiteAlpha.100" },
                borderRadius: "lg",
              })}
              aria-label="Fermer la modale"
            >
              <X className={css({ w: "5", h: "5" })} />
            </button>
          </div>

          {error && (
            <p className={css({ fontSize: "sm", color: "red.400", mb: "4" })}>
              {error}
            </p>
          )}

          <div className={css({ "& > * + *": { mt: "1.5" }, mb: "4" })}>
            <label
              htmlFor="workspace-name"
              className={css({
                fontSize: "xs",
                fontWeight: "semibold",
                color: "gray.400",
                textTransform: "uppercase",
              })}
            >
              Nom de l'espace
            </label>
            <input
              id="workspace-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={css({
                w: "full",
                bg: "#13151A",
                border: "1px solid",
                borderColor: "gray.800",
                color: "white",
                fontSize: "sm",
                borderRadius: "lg",
                px: "3",
                py: "2.5",
                _focus: { outline: "none", borderColor: "cyan.500" },
              })}
              placeholder="Équipe Produit"
            />
          </div>

          <div className={css({ "& > * + *": { mt: "1.5" }, mb: "6" })}>
            <label
              htmlFor="workspace-visibility"
              className={css({
                fontSize: "xs",
                fontWeight: "semibold",
                color: "gray.400",
                textTransform: "uppercase",
              })}
            >
              Visibilité
            </label>
            <select
              id="workspace-visibility"
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as WorkspaceVisibility)
              }
              className={css({
                w: "full",
                bg: "#13151A",
                border: "1px solid",
                borderColor: "gray.800",
                color: "white",
                fontSize: "sm",
                borderRadius: "lg",
                px: "3",
                py: "2.5",
                _focus: { outline: "none", borderColor: "cyan.500" },
              })}
            >
              <option value="private">Privé</option>
              <option value="shared">Partagé</option>
            </select>
          </div>

          <div className={flex({ align: "center", gap: "3" })}>
            <button
              type="button"
              onClick={onClose}
              className={css({
                flex: "1",
                px: "4",
                py: "2",
                bg: "whiteAlpha.100",
                _hover: { bg: "whiteAlpha.200" },
                color: "white",
                fontSize: "sm",
                fontWeight: "medium",
                borderRadius: "lg",
              })}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim()}
              className={flex({
                flex: "1",
                align: "center",
                justify: "center",
                gap: "2",
                px: "4",
                py: "2",
                bg: "cyan.600",
                _hover: { bg: "cyan.500" },
                _disabled: { opacity: "0.5", cursor: "not-allowed" },
                color: "white",
                fontSize: "sm",
                fontWeight: "medium",
                borderRadius: "lg",
              })}
            >
              {isSubmitting && (
                <Loader2
                  className={css({
                    w: "4",
                    h: "4",
                    animation: "spin 1s linear infinite",
                  })}
                />
              )}
              Créer
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
