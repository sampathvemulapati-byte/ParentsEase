import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import TeamEditor from "@/components/TeamEditor";

export const dynamic = "force-dynamic";

export default async function Team() {
  const role = await getRole();
  if (!role) redirect("/login");
  if (role !== "admin") redirect("/");
  return (<><TopBar role={role} /><TeamEditor /></>);
}
