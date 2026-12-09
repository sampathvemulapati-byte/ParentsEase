import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import AuditApp from "@/components/AuditApp";
import { blobAccess, blobEnabled } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AuditPage({ params }: { params: Promise<{ id: string }> }) {
  const role = await getRole();
  if (!role) redirect("/login");
  const { id } = await params;
  return (
    <>
      <TopBar role={role} />
      <AuditApp id={id} role={role} blob={{ enabled: blobEnabled(), access: blobAccess() }} />
    </>
  );
}
