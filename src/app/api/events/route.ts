import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const saved = await prisma.savedEvent.findMany({
    where: { userId: session.user.id },
  });

  return NextResponse.json(saved);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { eventId, going } = await req.json();

  const saved = await prisma.savedEvent.upsert({
    where: { userId_eventId: { userId: session.user.id, eventId } },
    update: { going },
    create: { userId: session.user.id, eventId, going },
  });

  return NextResponse.json(saved);
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { eventId } = await req.json();

  await prisma.savedEvent.deleteMany({
    where: { userId: session.user.id, eventId },
  });

  return NextResponse.json({ ok: true });
}
