import React, { useState } from "react";
import { css } from "styled-system/css";
import { Button, Dialog, Field, Input, Note, Textarea, text } from "../ui/kit";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (amount: number, reason: string) => Promise<void>;
  companyName: string;
}

export const BillingTokenAdjustmentModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSubmit,
  companyName,
}) => {
  const [amount, setAmount] = useState<string>("0");
  const [reason, setReason] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const numAmount = parseInt(amount, 10);
      if (isNaN(numAmount)) throw new Error("Montant invalide");
      if (reason.trim().length < 5)
        throw new Error("Veuillez fournir un motif plus détaillé");

      await onSubmit(numAmount, reason);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open onClose={onClose} title="Ajustement de jetons">
      <form
        onSubmit={handleFormSubmit}
        className={css({ display: "grid", gap: "4" })}
      >
        <p className={text.muted}>
          Vous allez modifier le solde de{" "}
          <span className={css({ color: "fg", fontWeight: "500" })}>
            {companyName}
          </span>
          .
        </p>
        <Field label="Montant (positif ou négatif)" htmlFor="adjust-amount">
          <Input
            id="adjust-amount"
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Ex: 50 ou -20"
            required
          />
        </Field>
        <Field label="Motif" htmlFor="adjust-reason">
          <Textarea
            id="adjust-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Ex: Ajustement manuel ou remboursement scan #123"
            required
          />
        </Field>
        {error && <Note tone="danger">{error}</Note>}
        <div
          className={css({
            display: "flex",
            justifyContent: "flex-end",
            gap: "2",
          })}
        >
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="primary" loading={isLoading}>
            {isLoading ? "Application..." : "Confirmer"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};
