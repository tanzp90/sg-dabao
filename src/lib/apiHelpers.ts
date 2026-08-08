import { NextResponse } from "next/server";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function getAdminToken(request: Request) {
  return request.headers.get("x-admin-token");
}

export function getEditToken(request: Request) {
  return request.headers.get("x-edit-token");
}
