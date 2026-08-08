import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminToken, jsonError } from "@/lib/apiHelpers";

type Params = { params: Promise<{ slug: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { slug } = await params;
  const session = await prisma.session.findUnique({ where: { slug } });
  if (!session) return jsonError("Session not found", 404);
  if (getAdminToken(request) !== session.adminToken) {
    return jsonError("Invalid admin token", 403);
  }

  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status;
  if (status !== "OPEN" && status !== "CLOSED") {
    return jsonError('status must be "OPEN" or "CLOSED"', 400);
  }

  await prisma.session.update({ where: { slug }, data: { status } });
  return NextResponse.json({ ok: true });
}
