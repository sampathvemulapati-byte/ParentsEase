import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import CatalogEditor from "@/components/CatalogEditor";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const role = await getRole();
  if (!role) redirect("/login");
  if (role !== "ot") redirect("/");
  return (
    <>
      <TopBar role={role} />
      <CatalogEditor />
    </>
  );
}
