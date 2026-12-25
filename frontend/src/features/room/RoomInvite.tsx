"use client";

import { online } from "./room-client";

import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { HudIcon } from "../../components/ui/HudIcon";
import { HudDialog } from "../battle/HudDialog";

export function RoomInvite({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const url = new URL(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/room/`, window.location.origin);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const lan = process.env.NEXT_PUBLIC_DUNGEON_LAN;
  if (local && lan) url.hostname = lan;
  url.searchParams.set("invite", code);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setCopied(false);
          setOpen(true);
        }}
      >
        Convidar
      </button>
      {open && (
        <HudDialog
          title={`Sala ${code}`}
          eyebrow={online ? "Multiplayer online" : "Multiplayer local"}
          icon={<HudIcon name="users" />}
          showClose
          onDismiss={() => setOpen(false)}
        >
          <div className="room-invite">
            {local && !lan ? (
              <p>
                Abra o endereço de rede do servidor no outro aparelho e digite o código da sala.
              </p>
            ) : (
              <>
                <QRCodeSVG
                  value={url.href}
                  size={216}
                  marginSize={4}
                  level="M"
                  title="Convite para a sala"
                />
                <input
                  aria-label="Link de convite"
                  readOnly
                  value={url.href}
                  onFocus={(e) => e.currentTarget.select()}
                />
                {navigator.clipboard && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(url.href);
                        setCopied(true);
                      } catch {
                        document.querySelector<HTMLInputElement>(".room-invite input")?.select();
                      }
                    }}
                  >
                    {copied ? "Link copiado" : "Copiar link"}
                  </button>
                )}
              </>
            )}
          </div>
        </HudDialog>
      )}
    </>
  );
}
