import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import Dashboard from "@/components/Dashboard";
import { aiEnabled } from "@/lib/ai";
import { blobEnabled } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const role = await getRole();
  if (!role) redirect("/login");
  if (role === "sales") redirect("/console");
  return (
    <>
      <TopBar role={role} />
      <Dashboard role={role} setup={{ ai: aiEnabled(), storage: blobEnabled() }} />
    </>
  );
}
