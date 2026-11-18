import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { sampleProvider } from "../src/lib/jobs/sample";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const SKILLS = ["Linux", "Docker", "Kubernetes", "AWS", "Terraform", "TypeScript", "React", "Next.js", "PostgreSQL", "Python"];

function tagKey(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

async function main() {
  await prisma.profile.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", desiredRoles: ["클라우드/인프라", "프론트엔드"], introduction: "샘플 프로필입니다." },
  });

  const skillRows = new Map<string, { id: string }>();
  for (const name of SKILLS) {
    const skill = await prisma.skill.upsert({
      where: { key: tagKey(name) },
      update: {},
      create: { key: tagKey(name), name },
    });
    skillRows.set(name, skill);
  }

  const jobs = await sampleProvider.fetchPostings();
  for (const job of jobs) {
    await prisma.jobPosting.upsert({
      where: { source_externalId: { source: sampleProvider.source, externalId: job.externalId } },
      update: {},
      create: { ...job, source: sampleProvider.source, fetchedAt: new Date() },
    });
  }

  const hasApps = await prisma.application.count();
  if (hasApps === 0) {
    const now = Date.now();
    const day = 86_400_000;
    const dateOnly = (offsetDays: number) => new Date(new Date(now + offsetDays * day).toISOString().slice(0, 10) + "T00:00:00.000Z");
    const kstDateTime = (offsetDays: number, hhmm: string) => {
      const d = new Date(now + offsetDays * day);
      const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(d);
      return new Date(`${ymd}T${hhmm}:00+09:00`);
    };

    const samples = [
      { companyName: "데모기업 A (샘플)", positionTitle: "클라우드 인프라 운영 인턴", status: "INTERESTED" as const, deadlineAt: dateOnly(5) },
      { companyName: "데모기업 B (샘플)", positionTitle: "프론트엔드 신입", status: "PLANNED" as const, deadlineAt: dateOnly(9) },
      { companyName: "데모기업 C (샘플)", positionTitle: "백엔드 주니어", status: "APPLIED" as const, appliedAt: dateOnly(-3) },
      { companyName: "데모기업 D (샘플)", positionTitle: "DevOps 엔지니어", status: "DOCUMENT_PASSED" as const, appliedAt: dateOnly(-7) },
      { companyName: "데모기업 E (샘플)", positionTitle: "플랫폼 엔지니어", status: "INTERVIEW" as const, appliedAt: dateOnly(-10), interviewAt: kstDateTime(2, "14:00"), interviewLocation: "대전 본사 3층" },
      { companyName: "데모기업 F (샘플)", positionTitle: "웹 개발 신입", status: "OFFER" as const, appliedAt: dateOnly(-20) },
      { companyName: "데모기업 G (샘플)", positionTitle: "데이터 엔지니어 인턴", status: "REJECTED" as const, appliedAt: dateOnly(-30) },
    ];
    for (const s of samples) {
      await prisma.application.create({ data: { ...s, memo: "샘플 지원 기록" } });
    }

    await prisma.applicationQuestion.create({
      data: {
        title: "지원 동기",
        questionText: "본인이 이 직무에 지원한 이유를 서술하시오.",
        maxChars: 500,
        orderIndex: 0,
        application: { connect: { id: (await prisma.application.findFirstOrThrow({ where: { companyName: "데모기업 E (샘플)" } })).id } },
        answer: { create: { content: "샘플 답변입니다. 실제 내용으로 교체하세요." } },
      },
    });
  }

  if ((await prisma.project.count()) === 0) {
    await prisma.project.create({
      data: {
        title: "샘플 프로젝트: 배포 자동화",
        summary: "GitHub Actions와 Docker로 배포 파이프라인 구성",
        role: "백엔드/인프라",
        startedAt: new Date("2025-09-01T00:00:00.000Z"),
        endedAt: new Date("2025-11-30T00:00:00.000Z"),
        skills: { create: [{ skillId: skillRows.get("Docker")!.id }, { skillId: skillRows.get("Linux")!.id }] },
      },
    });
  }

  if ((await prisma.certification.count()) === 0) {
    await prisma.certification.create({
      data: { name: "정보처리기사 (샘플)", issuer: "한국산업인력공단", acquiredAt: new Date("2025-06-01T00:00:00.000Z") },
    });
  }

  console.log("Seed complete: profile, skills, sample job postings, and demo records ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
