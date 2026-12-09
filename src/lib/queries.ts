import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { computeKpis, countByStatus, upcomingDeadlines, upcomingInterviews, type Status } from "@/lib/dashboard";
import { tagKey } from "@/lib/tags";

const PROFILE_ID = "singleton";

export async function getProfile() {
  const profile = await db.profile.upsert({
    where: { id: PROFILE_ID },
    update: {},
    create: { id: PROFILE_ID },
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

export async function listSkills() {
  return db.skill.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, key: true } });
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

export async function listProjects(q?: string) {
  const rows = await db.project.findMany({
    where: skillFilter(q),
    include: withSkills,
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(flattenSkills);
}

export async function listExperiences(q?: string) {
  const rows = await db.experience.findMany({
    where: skillFilter(q) as Prisma.ExperienceWhereInput | undefined,
    include: withSkills,
    orderBy: { updatedAt: "desc" },
  });
  return rows.map(flattenSkills);
}

export async function getProjectById(id: string) {
  const row = await db.project.findUnique({ where: { id }, include: withSkills });
  return row ? flattenSkills(row) : null;
}

export async function getExperienceById(id: string) {
  const row = await db.experience.findUnique({ where: { id }, include: withSkills });
  return row ? flattenSkills(row) : null;
}

export async function listCertifications() {
  return db.certification.findMany({ orderBy: [{ acquiredAt: "desc" }, { updatedAt: "desc" }] });
}

export async function listApplications() {
  return db.application.findMany({
    include: { jobPosting: { select: { id: true, sourceUrl: true, source: true } } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getApplication(id: string) {
  return db.application.findUnique({
    where: { id },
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

export async function listQuestions(applicationId?: string) {
  return db.applicationQuestion.findMany({
    where: applicationId ? { applicationId } : undefined,
    orderBy: [{ updatedAt: "desc" }],
    include: {
      answer: { select: { content: true, updatedAt: true } },
      application: { select: { id: true, companyName: true, positionTitle: true } },
    },
  });
}

export async function listJobs() {
  return db.jobPosting.findMany({
    orderBy: [{ postedAt: { sort: "desc", nulls: "last" } }, { fetchedAt: "desc" }],
  });
}

export async function getLastSync() {
  return db.jobPosting.findFirst({ orderBy: { fetchedAt: "desc" }, select: { fetchedAt: true, source: true } });
}

export async function getDashboard(now: Date = new Date()) {
  const apps = await db.application.findMany({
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

export async function getJob(id: string) {
  return db.jobPosting.findUnique({ where: { id }, include: { _count: { select: { applications: true } } } });
}
