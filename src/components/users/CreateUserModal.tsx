import React, { useEffect, useId, useState } from "react";
import { UserPlus } from "lucide-react";
import { css } from "styled-system/css";
import { api } from "../../api/Axios";
import { Button, Dialog, Field, Input, Note, Select } from "../ui/kit";
import type { Company } from "./types";

export const CreateUserModal: React.FC<{
  onClose: () => void;
  onSuccess: (data: any) => void;
  currentUser: any;
  companies: Company[];
}> = ({ onClose, onSuccess, currentUser, companies }) => {
  const id = useId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "viewer",
    company_id: currentUser?.role === "owner" ? currentUser?.company_id : "",
  });

  const selectedCompany = companies.find((c) => c.id === formData.company_id);
  const isSelectingAegis = selectedCompany?.name === "Aegis AI";

  useEffect(() => {
    const internalRoles = ["admin", "superadmin", "technicien"];
    if (!isSelectingAegis && internalRoles.includes(formData.role)) {
      setFormData((prev) => ({ ...prev, role: "viewer" }));
    }
  }, [isSelectingAegis, formData.role]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const isTenantOwner = currentUser?.role === "owner";
      const payload = isTenantOwner
        ? {
            name: formData.name,
            email: formData.email,
            role: formData.role,
          }
        : formData;
      let data;
      try {
        const response = await api.post(
          isTenantOwner ? "/users/invitations" : "/admin/users",
          payload,
        );
        data = response.data;
      } catch (err: any) {
        if (!isTenantOwner || err.response?.status !== 404) {
          throw err;
        }

        const fallbackResponse = await api.post("/admin/users", formData);
        data = fallbackResponse.data;
      }
      onSuccess({
        type: "user_invitation",
        ...data,
        user_name: formData.name,
        user_email: formData.email,
        company_name: selectedCompany?.name,
      });
    } catch (err: any) {
      setError(err.response?.data?.error || "Erreur lors de la création");
    } finally {
      setLoading(false);
    }
  };

  const isAegisUser = ["superadmin", "admin"].includes(currentUser?.role || "");

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={false}
      size="md"
      title="Nouveau collaborateur"
      description="Envoyez une invitation d'activation à un nouvel utilisateur."
      footer={
        <>
          <Button onClick={onClose}>Annuler</Button>
          <Button
            type="submit"
            form={`${id}-form`}
            variant="primary"
            loading={loading}
          >
            {!loading && <UserPlus />}
            {loading ? "Envoi..." : "Envoyer l'invitation"}
          </Button>
        </>
      }
    >
      <form
        id={`${id}-form`}
        onSubmit={handleSubmit}
        className={css({ display: "grid", gap: "4" })}
      >
        <Field
          label="Entreprise"
          htmlFor={`${id}-company`}
          help={
            currentUser?.role === "owner" &&
            "Le choix est restreint à votre entreprise actuelle."
          }
        >
          <Select
            id={`${id}-company`}
            value={formData.company_id}
            onChange={(e) =>
              setFormData({ ...formData, company_id: e.target.value })
            }
            disabled={!isAegisUser}
          >
            <option value="">Sélectionnez une entreprise...</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>

        <div
          className={css({
            display: "grid",
            gridTemplateColumns: {
              base: "minmax(0, 1fr)",
              md: "repeat(2, minmax(0, 1fr))",
            },
            gap: "4",
          })}
        >
          <Field label="Nom complet" htmlFor={`${id}-name`}>
            <Input
              id={`${id}-name`}
              data-autofocus=""
              required
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="Prénom Nom"
            />
          </Field>
          <Field label="Rôle" htmlFor={`${id}-role`}>
            <Select
              id={`${id}-role`}
              value={formData.role}
              onChange={(e) =>
                setFormData({ ...formData, role: e.target.value })
              }
            >
              <option value="viewer">Lecteur (Viewer)</option>
              <option value="operateur">Opérateur</option>
              <option value="owner">Propriétaire (Owner)</option>
              {isSelectingAegis && (
                <>
                  <option value="technicien">Technicien</option>
                  {isAegisUser && <option value="admin">Administrateur</option>}
                  {currentUser?.role === "superadmin" && (
                    <option value="superadmin">SuperAdmin</option>
                  )}
                </>
              )}
            </Select>
          </Field>
        </div>

        <Field label="Email" htmlFor={`${id}-email`}>
          <Input
            id={`${id}-email`}
            required
            type="email"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            placeholder="user@domain.com"
          />
        </Field>

        {error && <Note tone="danger">{error}</Note>}
      </form>
    </Dialog>
  );
};
