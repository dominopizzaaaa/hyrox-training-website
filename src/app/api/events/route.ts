import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type SessionLike = { user?: { id?: string } } | null;

function getUserId(session: SessionLike) {
  return session?.user?.id ?? "";
}

export async function GET() {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const saved = await prisma.savedEvent.findMany({
    where: { userId },
  });

  return NextResponse.json(saved);
}

export async function POST(req: Request) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { eventId, going } = await req.json();

  const saved = await prisma.savedEvent.upsert({
    where: { userId_eventId: { userId, eventId } },
    update: { going },
    create: { userId, eventId, going },
  });

  return NextResponse.json(saved);
}

export async function DELETE(req: Request) {
  const session = await auth();
  const userId = getUserId(session);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { eventId } = await req.json();

  await prisma.savedEvent.deleteMany({
    where: { userId, eventId },
  });

  return NextResponse.json({ ok: true });
}
