import { redirect } from "next/navigation";
import { adminIsSeparate, getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import ScheduleApp from "@/components/ScheduleApp";
import AdminNote from "@/components/AdminNote";

export const dynamic = "force-dynamic";

export default async function Console() {
  const role = await getRole();
  if (!role) redirect("/login");
  if (role !== "admin" && role !== "sales") redirect("/");
  return (
    <>
      <TopBar role={role} />
      {role === "admin" && !adminIsSeparate() && <AdminNote />}
      <ScheduleApp role={role} />
    </>
  );
}
