import React, { useState } from "react";
import { AlertCircle } from "lucide-react";
import { css } from "styled-system/css";
import { Button, Dialog, Field, Input, Note, Select } from "../ui/kit";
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

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title="Nouvel espace"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            type="submit"
            form="create-workspace-form"
            variant="primary"
            loading={isSubmitting}
            disabled={isSubmitting || !name.trim()}
          >
            Créer
          </Button>
        </>
      }
    >
      <form
        id="create-workspace-form"
        onSubmit={handleSubmit}
        className={css({ display: "grid", gap: "4" })}
      >
        {error && (
          <Note tone="danger" icon={AlertCircle}>
            {error}
          </Note>
        )}
        <Field label="Nom de l'espace" htmlFor="workspace-name">
          <Input
            id="workspace-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Équipe Produit"
          />
        </Field>
        <Field label="Visibilité" htmlFor="workspace-visibility">
          <Select
            id="workspace-visibility"
            value={visibility}
            onChange={(e) =>
              setVisibility(e.target.value as WorkspaceVisibility)
            }
          >
            <option value="private">Privé</option>
            <option value="shared">Partagé</option>
          </Select>
        </Field>
      </form>
    </Dialog>
  );
};
