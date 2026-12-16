import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { computeKpis, countByStatus, upcomingDeadlines, upcomingInterviews, type Status } from "@/lib/dashboard";
import { tagKey } from "@/lib/tags";

export async function getProfile(userId: string) {
  const profile = await db.profile.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: { skills: { include: { skill: true }, orderBy: { skill: { name: "asc" } } } },
  });
  return {
    displayName: profile.displayName,
    introduction: profile.introduction,
    desiredRoles: profile.desiredRoles,
    skills: profile.skills.map((s) => s.skill.name),
    updatedAt: profile.updatedAt,
  };
}

export async function listSkills(userId: string) {
  return db.skill.findMany({ where: { userId }, orderBy: { name: "asc" }, select: { id: true, name: true, key: true } });
}

export function flattenSkills<T extends { skills: { skill: { name: string } }[] }>(row: T) {
  const { skills, ...rest } = row;
  return { ...rest, skills: skills.map((s) => s.skill.name) };
}

function skillFilter(q: string | undefined) {
  const key = q ? tagKey(q) : "";
  if (!key) return undefined;
  return { skills: { some: { skill: { key: { contains: key } } } } } satisfies Prisma.ProjectWhereInput;
}

const withSkills = { skills: { include: { skill: { select: { name: true } } }, orderBy: { skill: { name: "asc" as const } } } };

export async function listProjects(userId: string, q?: string) {
  const rows = await db.project.findMany({
    where: { userId, ...skillFilter(q) },
    include: withSkills,
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(flattenSkills);
}

export async function listExperiences(userId: string, q?: string) {
  const rows = await db.experience.findMany({
    where: { userId, ...(skillFilter(q) as Prisma.ExperienceWhereInput | undefined) },
    include: withSkills,
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(flattenSkills);
}

export async function getProjectById(userId: string, id: string) {
  const row = await db.project.findUnique({ where: { id, userId }, include: withSkills });
  return row ? flattenSkills(row) : null;
}

export async function getExperienceById(userId: string, id: string) {
  const row = await db.experience.findUnique({ where: { id, userId }, include: withSkills });
  return row ? flattenSkills(row) : null;
}

export async function listCertifications(userId: string) {
  return db.certification.findMany({ where: { userId }, orderBy: [{ acquiredAt: "desc" }, { updatedAt: "desc" }] });
}

export async function listApplications(userId: string) {
  return db.application.findMany({
    where: { userId },
    include: { jobPosting: { select: { id: true, sourceUrl: true, source: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getApplication(userId: string, id: string) {
  return db.application.findUnique({
    where: { id, userId },
    include: {
      jobPosting: { select: { id: true, title: true, companyName: true, sourceUrl: true, source: true } },
      questions: {
        orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
        include: { answer: { select: { content: true } } },
      },
      files: { orderBy: { uploadedAt: "desc" } },
    },
  });
}

export async function listQuestions(userId: string, applicationId?: string) {
  return db.applicationQuestion.findMany({
    where: applicationId ? { userId, applicationId } : { userId },
    orderBy: [{ updatedAt: "desc" }],
    include: {
      answer: { select: { content: true, updatedAt: true } },
      application: { select: { id: true, companyName: true, positionTitle: true } },
    },
  });
}

export async function listJobs(userId: string) {
  return db.jobPosting.findMany({
    where: { userId },
    orderBy: [{ postedAt: { sort: "desc", nulls: "last" } }, { fetchedAt: "desc" }],
  });
}

export async function getLastSync(userId: string) {
  return db.jobPosting.findFirst({ where: { userId }, orderBy: { fetchedAt: "desc" }, select: { fetchedAt: true, source: true } });
}

export async function getDashboard(userId: string, now: Date = new Date()) {
  const apps = await db.application.findMany({
    where: { userId },
    select: {
      id: true,
      companyName: true,
      positionTitle: true,
      status: true,
      deadlineAt: true,
      interviewAt: true,
      updatedAt: true,
    },
  });
  const typed = apps.map((a) => ({ ...a, status: a.status as Status }));
  const recent = [...typed].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 5);
  return {
    kpis: computeKpis(typed),
    statusCounts: countByStatus(typed),
    deadlines: upcomingDeadlines(typed, now),
    interviews: upcomingInterviews(typed, now),
    recent,
  };
}

export async function getJob(userId: string, id: string) {
  return db.jobPosting.findUnique({ where: { id, userId }, include: { _count: { select: { applications: true } } } });
}
