import React, { useEffect, useRef } from "react";
import { Button, Dialog } from "./kit";

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirmer",
  cancelText = "Annuler",
}) => {
  const confirmRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isOpen) confirmRef.current?.focus();
  }, [isOpen]);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      title={title}
      description={message}
      closeLabel="Fermer la modale"
      footer={
        <>
          <Button onClick={onClose}>{cancelText}</Button>
          <Button
            ref={confirmRef}
            variant="primary"
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmText}
          </Button>
        </>
      }
    />
  );
};
