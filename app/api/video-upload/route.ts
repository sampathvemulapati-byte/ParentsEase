import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getRole } from "@/lib/auth";
import { fail, json } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const out = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        const role = await getRole();
        if (!role) throw new Error("Please sign in again.");
        if (!/^audits\/[a-z0-9]{6,20}\/video\/[a-zA-Z0-9._-]+$/.test(pathname)) throw new Error("Bad path.");
        return {
          allowedContentTypes: ["video/*"],
          maximumSizeInBytes: 200 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return json(out);
  } catch (e: any) {
    return fail(e?.message || "Upload failed.", 400);
  }
}
