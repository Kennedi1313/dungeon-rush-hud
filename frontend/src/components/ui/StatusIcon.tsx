import type { StatusName } from "../../domain/types";
import { HudIcon } from "./HudIcon";

const icons = {
  Atordoado: "stunned",
  Restrito: "restrained",
  Vantagem: "advantage",
  Desvantagem: "disadvantage",
} as const;

export function StatusIcon({ status }: { status: StatusName }) {
  return <HudIcon name={icons[status]} />;
}
