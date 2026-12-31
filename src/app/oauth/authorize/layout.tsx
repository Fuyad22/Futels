import type { ReactNode } from "react";
import "../../workspace.css";

export default function Layout({ children }: { children: ReactNode }) {
  return <div className="min-h-screen bg-paper">{children}</div>;
}
