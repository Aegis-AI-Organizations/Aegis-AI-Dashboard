import React, { useEffect, useId, useState } from "react";
import { Button, Dialog, Field, PasswordInput } from "./kit";

interface PasswordPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (password: string) => void;
  title: string;
  message: string;
  submitText?: string;
  cancelText?: string;
}

export const PasswordPromptModal: React.FC<PasswordPromptModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  message,
  submitText = "Valider",
  cancelText = "Annuler",
}) => {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const id = useId();

  useEffect(() => {
    if (isOpen) {
      setPassword("");
      setShow(false);
    }
  }, [isOpen]);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={title}
      description={message}
      footer={
        <>
          <Button onClick={onClose}>{cancelText}</Button>
          <Button
            type="submit"
            form={`${id}-form`}
            variant="primary"
            disabled={!password}
          >
            {submitText}
          </Button>
        </>
      }
    >
      <form
        id={`${id}-form`}
        onSubmit={(event) => {
          event.preventDefault();
          if (password) onSubmit(password);
        }}
      >
        <Field label="Mot de passe" htmlFor={`${id}-password`}>
          <PasswordInput
            id={`${id}-password`}
            data-autofocus=""
            placeholder="Votre mot de passe actuel"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            show={show}
            onToggleShow={() => setShow((value) => !value)}
          />
        </Field>
      </form>
    </Dialog>
  );
};
