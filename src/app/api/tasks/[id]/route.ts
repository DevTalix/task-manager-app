import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

async function getOwnedTask(id: string, userId: string) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task || task.userId !== userId) return null;
  return task;
}

function nextDate(base: Date, recurring: string) {
  const d = new Date(base);
  if (recurring === "DAILY") d.setDate(d.getDate() + 1);
  if (recurring === "WEEKLY") d.setDate(d.getDate() + 7);
  if (recurring === "MONTHLY") d.setMonth(d.getMonth() + 1);
  return d;
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await getOwnedTask(id, session.user.id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json();

  // Time tracking actions
  if (body.action === "startTimer") {
    const task = await prisma.task.update({
      where: { id },
      data: { timerStart: new Date() },
    });
    return NextResponse.json(task);
  }
  if (body.action === "stopTimer") {
    const now = new Date();
    const elapsed = existing.timerStart
      ? Math.max(0, Math.floor((now.getTime() - existing.timerStart.getTime()) / 1000))
      : 0;
    const task = await prisma.task.update({
      where: { id },
      data: {
        timerStart: null,
        timeSpent: existing.timeSpent + elapsed,
      },
    });
    return NextResponse.json(task);
  }

  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.description !== undefined) data.description = body.description;
  if (body.priority !== undefined) data.priority = body.priority;
  if (body.status !== undefined) data.status = body.status;
  if (body.recurring !== undefined) data.recurring = body.recurring;
  if (body.dueDate !== undefined) {
    data.dueDate = body.dueDate ? new Date(body.dueDate) : null;
  }

  const task = await prisma.task.update({ where: { id }, data });

  // Spawn next recurring task when marked completed
  if (
    body.status === "COMPLETED" &&
    existing.status !== "COMPLETED" &&
    existing.recurring
  ) {
    const base = existing.dueDate ?? new Date();
    await prisma.task.create({
      data: {
        title: existing.title,
        description: existing.description,
        priority: existing.priority,
        recurring: existing.recurring,
        dueDate: nextDate(base, existing.recurring),
        userId: existing.userId,
      },
    });
  }

  return NextResponse.json(task);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const existing = await getOwnedTask(id, session.user.id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}