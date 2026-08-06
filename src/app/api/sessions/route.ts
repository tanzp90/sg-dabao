import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSlug, createToken } from "@/lib/ids";
import { jsonError } from "@/lib/apiHelpers";

type CreateSessionBody = {
  title?: string;
  stallName?: string;
  organizerName?: string;
  paymentInfo?: string;
  closesAt?: string;
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as CreateSessionBody | null;
  if (!body) return jsonError("Invalid JSON body", 400);

  const title = body.title?.trim();
  const stallName = body.stallName?.trim();
  const organizerName = body.organizerName?.trim();

  if (!title) return jsonError("title is required", 400);
  if (!stallName) return jsonError("stallName is required", 400);
  if (!organizerName) return jsonError("organizerName is required", 400);

  const closesAt = body.closesAt ? new Date(body.closesAt) : null;
  if (closesAt && Number.isNaN(closesAt.getTime())) {
    return jsonError("closesAt is not a valid date", 400);
  }

  // Slugs are short (6 chars from a 33-char alphabet); retry on the rare collision.
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = createSlug();
    try {
      const session = await prisma.session.create({
        data: {
          slug,
          adminToken: createToken(),
          title,
          stallName,
          organizerName,
          paymentInfo: body.paymentInfo?.trim() || null,
          closesAt,
        },
      });
      return NextResponse.json(
        { slug: session.slug, adminToken: session.adminToken },
        { status: 201 }
      );
    } catch (err: unknown) {
      const isUniqueConflict =
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code?: string }).code === "P2002";
      if (!isUniqueConflict) throw err;
    }
  }

  return jsonError("Could not allocate a session code, please retry", 500);
}
