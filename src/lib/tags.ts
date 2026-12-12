import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

export function tagKey(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

// 같은 키(대소문자·앞뒤 공백 무시)는 하나로 합치고, 처음 입력된 표기를 표시명으로 쓴다.
export function dedupeTags(names: string[]) {
  const seen = new Map<string, string>();
  for (const raw of names) {
    const display = raw.trim().replace(/\s+/g, " ");
    if (!display) continue;
    const key = tagKey(display);
    if (!seen.has(key)) seen.set(key, display);
  }
  return [...seen.entries()].map(([key, name]) => ({ key, name }));
}

export async function upsertSkills(userId: string, names: string[], tx: Prisma.TransactionClient | typeof db = db) {
  const tags = dedupeTags(names);
  const skills = [];
  for (const tag of tags) {
    skills.push(
      await tx.skill.upsert({
        where: { userId_key: { userId, key: tag.key } },
        update: {},
        create: { userId, key: tag.key, name: tag.name },
      }),
    );
  }
  return skills;
}
