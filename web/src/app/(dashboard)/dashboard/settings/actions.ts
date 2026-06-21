"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getSession, generateApiToken } from "@/lib/auth";

export async function rotateToken(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  await db
    .update(users)
    .set({ apiToken: generateApiToken() })
    .where(eq(users.id, session.userId));
  revalidatePath("/dashboard/settings");
}
