import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { buildSessionDetail } from "@/lib/sessionDetail";
import { getAdminToken, jsonError } from "@/lib/apiHelpers";

type Params = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: Params) {
  const { slug } = await params;
  const session = await prisma.session.findUnique({ where: { slug } });
  if (!session) return jsonError("Session not found", 404);

  const isAdmin = getAdminToken(request) === session.adminToken;
  const detail = await buildSessionDetail(slug, isAdmin);
  return NextResponse.json(detail);
}
