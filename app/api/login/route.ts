import { roleForPasscode, setSession } from "@/lib/auth";
import { fail, json } from "@/lib/http";

export async function POST(req: Request) {
  const { passcode } = await req.json().catch(() => ({}));
  const role = roleForPasscode(String(passcode || ""));
  if (!role) {
    await new Promise((r) => setTimeout(r, 600));
    return fail("That passcode is not right.", 401);
  }
  await setSession(role);
  return json({ role });
}
