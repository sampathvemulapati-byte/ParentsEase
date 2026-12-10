import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth";
import TopBar from "@/components/TopBar";
import ReviewApp from "@/components/ReviewApp";
import { canOT } from "@/lib/roles";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const role = await getRole();
  if (!role) redirect("/login");
  if (!canOT(role)) redirect("/");
  const { id } = await params;
  return (
    <>
      <TopBar role={role} />
      <ReviewApp id={id} />
    </>
  );
}
