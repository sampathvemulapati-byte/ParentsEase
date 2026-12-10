import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import CatalogEditor from "@/components/CatalogEditor";
import LessonsEditor from "@/components/LessonsEditor";
import { canOT } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const role = await getRole();
  if (!role) redirect("/login");
  if (!canOT(role)) redirect("/");
  return (
    <>
      <TopBar role={role} />
      <LessonsEditor />
      <CatalogEditor />
    </>
  );
}
