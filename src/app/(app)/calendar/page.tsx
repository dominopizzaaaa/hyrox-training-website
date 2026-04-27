import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import CalendarClient from "./CalendarClient";

export default async function CalendarPage() {
  const session = await auth();
  const userId = (session?.user as { id: string } | undefined)?.id ?? "";

  const [profile, plans] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.trainingPlan.findMany({
      where: { userId },
      include: {
        workouts: {
          include: { exercises: { orderBy: { order: "asc" } } },
          orderBy: { date: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <CalendarClient
      plans={JSON.parse(JSON.stringify(plans))}
      profile={JSON.parse(JSON.stringify(profile))}
    />
  );
}
