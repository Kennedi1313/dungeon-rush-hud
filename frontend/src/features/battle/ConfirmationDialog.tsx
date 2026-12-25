"use client";

import { HudIcon } from "../../components/ui/HudIcon";
import { HudDialog, HudDialogButton } from "./HudDialog";

type Props = {
  title: string;
  message: string;
  cancelText?: string;
  confirmText?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmationDialog({
  title,
  message,
  cancelText,
  confirmText,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <HudDialog
      title={title}
      tone="warning"
      eyebrow="Confirmar ação"
      icon={<HudIcon name="warning" />}
      onDismiss={onCancel}
      actions={
        <>
          <HudDialogButton onClick={onCancel}>{cancelText ?? "Cancelar"}</HudDialogButton>
          <HudDialogButton primary onClick={onConfirm}>
            {confirmText ?? "Confirmar"}
          </HudDialogButton>
        </>
      }
    >
      <div className="hud-dialog-detail">
        <p>{message}</p>
      </div>
    </HudDialog>
  );
}
