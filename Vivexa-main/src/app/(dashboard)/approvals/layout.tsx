import { ModuleGuard } from "@/components/auth/module-guard";

export default function ModuleLayout({ children }: { children: React.ReactNode }) {
  return <ModuleGuard module="approvals">{children}</ModuleGuard>;
}
