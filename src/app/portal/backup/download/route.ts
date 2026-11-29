import fs from "node:fs";
import path from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/server/db";
import { requireUser } from "@/server/auth";
import { backupDir, SAFE_NAME } from "@/server/backup";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await requireUser({ roles: ["admin"] });
  const name = req.nextUrl.searchParams.get("f") ?? "";
  const file = path.join(backupDir(), name);
  if (!SAFE_NAME.test(name) || !fs.existsSync(file)) return new NextResponse("Not found", { status: 404 });
  audit(user, "backup.downloaded", "backup", name);
  return new NextResponse(fs.readFileSync(file), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
