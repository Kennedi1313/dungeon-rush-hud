"use client";

import { useLayoutEffect } from "react";
import { preferences } from "../src/features/battle/immersion";

export default function RouteTemplate({ children }: { children: React.ReactNode }) {
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-still", !preferences().motion);
  }, []);
  return <div className="route-enter">{children}</div>;
}
