export type ParsedPosting = {
  category: string;
  employmentType: string | null;
  deadlineAt: Date | null;
  requirements: string[];
  preferred: string[];
  requiredDocs: string[];
  cautions: string[];
};

type Section = "requirements" | "preferred" | "requiredDocs" | "cautions";

const SECTION_HEADERS: Record<Section, string[]> = {
  requirements: ["지원자격", "지원 자격", "자격요건", "자격 요건", "지원요건", "지원 요건", "필수 요건", "필수 자격", "모집요건"],
  preferred: ["우대사항", "우대 사항", "우대조건", "우대 조건", "우대"],
  requiredDocs: ["제출서류", "제출 서류", "지원서류", "지원 서류", "접수서류", "접수 서류", "구비서류", "구비 서류", "전형서류"],
  cautions: ["유의사항", "유의 사항", "주의사항", "주의 사항", "참고사항", "안내사항", "지원 시 유의", "지원시 유의"],
};

const OTHER_HEADERS = ["모집분야", "모집 분야", "고용형태", "고용 형태", "전형절차", "전형 절차", "접수기간", "접수 기간", "근무조건", "근무 조건", "복리후생", "회사소개", "모집요강", "모집 요강", "근무지"];

const DOCUMENT_NAMES = ["이력서", "자기소개서", "경력기술서", "포트폴리오", "성적증명서", "졸업증명서", "경력증명서", "자격증 사본", "추천서"];

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "개발·IT": ["개발", "엔지니어", "백엔드", "프론트엔드", "서버", "데이터", "소프트웨어", "DevOps", "인공지능", "AI"],
  디자인: ["디자인", "디자이너", "UI", "UX", "그래픽"],
  "마케팅·영업": ["마케팅", "마케터", "영업", "세일즈", "광고", "콘텐츠"],
  "경영·지원": ["인사", "총무", "회계", "재무", "경영지원", "기획"],
  연구: ["연구원", "R&D", "연구개발"],
};

const EMPLOYMENT_TYPES = ["정규직", "계약직", "인턴", "파견", "아르바이트"];

const KST_OFFSET_HOURS = 9;

function stripMarker(line: string) {
  return line.replace(/^[\s\-*•·▶■□●▪►※#>]+/, "").trim();
}

function matchSectionHeader(line: string): Section | "other" | null {
  const trimmed = line.trim();
  const bracketed = /^[[【]/.test(trimmed);
  const bare = stripMarker(trimmed).replace(/^[[【]\s*/, "");
  const candidates: [Section | "other", string[]][] = [
    ...(Object.entries(SECTION_HEADERS) as [Section, string[]][]),
    ["other", OTHER_HEADERS],
  ];
  for (const [section, headers] of candidates) {
    for (const header of headers) {
      if (!bare.startsWith(header)) continue;
      const rest = bare.slice(header.length);
      const isHeader = bracketed || rest.trim() === "" || /^\s*[\]】:：]/.test(rest);
      if (isHeader) return section;
    }
  }
  return null;
}

function sectionInlineContent(line: string) {
  const match = line.match(/[:：]\s*(.+)$/);
  return match ? match[1].trim() : "";
}

function kstDate(year: number, month: number, day: number, hour = 23, minute = 59) {
  return new Date(Date.UTC(year, month - 1, day, hour - KST_OFFSET_HOURS, minute));
}

function kstYear(date: Date) {
  return new Date(date.getTime() + KST_OFFSET_HOURS * 60 * 60 * 1000).getUTCFullYear();
}

function findDeadline(lines: string[], now: Date): Date | null {
  const deadlineLines = lines.filter((line) => /마감|접수|까지|기간/.test(line));
  const fullDate = /(20\d{2})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})/g;
  const shortDate = /(\d{1,2})\s*월\s*(\d{1,2})\s*일|(\d{1,2})\/(\d{1,2})/g;
  const time = /(\d{1,2}):(\d{2})/;

  for (const line of deadlineLines) {
    const fulls = [...line.matchAll(fullDate)];
    if (fulls.length > 0) {
      const last = fulls[fulls.length - 1];
      const rest = line.slice((last.index ?? 0) + last[0].length);
      const t = rest.match(time);
      return kstDate(Number(last[1]), Number(last[2]), Number(last[3]), t ? Number(t[1]) : 23, t ? Number(t[2]) : 59);
    }
    if (/까지|마감/.test(line)) {
      const shorts = [...line.matchAll(shortDate)];
      if (shorts.length > 0) {
        const last = shorts[shorts.length - 1];
        const month = Number(last[1] ?? last[3]);
        const day = Number(last[2] ?? last[4]);
        const rest = line.slice((last.index ?? 0) + last[0].length);
        const t = rest.match(time);
        return kstDate(kstYear(now), month, day, t ? Number(t[1]) : 23, t ? Number(t[2]) : 59);
      }
    }
  }
  return null;
}

function classify(text: string) {
  let best = "기타";
  let bestScore = 0;
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    const score = keywords.reduce((sum, keyword) => sum + (text.includes(keyword) ? 1 : 0), 0);
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }
  return best;
}

export function postingFields(raw: string) {
  const parsed = parsePosting(raw);
  return {
    description: raw,
    category: parsed.category,
    employmentType: parsed.employmentType,
    requirements: parsed.requirements.join("\n") || null,
    preferred: parsed.preferred.join("\n") || null,
    requiredDocs: parsed.requiredDocs.join("\n") || null,
    cautions: parsed.cautions.join("\n") || null,
    deadlineAt: parsed.deadlineAt,
  };
}

export function parsePosting(raw: string, options: { now?: Date } = {}): ParsedPosting {
  const now = options.now ?? new Date();
  const lines = raw.split(/\r?\n/).map((l) => l.trimEnd());
  const sections: Record<Section, string[]> = { requirements: [], preferred: [], requiredDocs: [], cautions: [] };

  let current: Section | null = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    const header = matchSectionHeader(line);
    if (header !== null) {
      current = header === "other" ? null : header;
      const inline = sectionInlineContent(line);
      if (current && inline) sections[current].push(inline);
      continue;
    }
    if (current) {
      const item = stripMarker(line);
      if (item) sections[current].push(item);
    }
  }

  const employmentType = EMPLOYMENT_TYPES.find((type) => raw.includes(type)) ?? null;
  const requiredDocs =
    sections.requiredDocs.length > 0
      ? sections.requiredDocs
      : DOCUMENT_NAMES.filter((name) => raw.includes(name));

  return {
    category: classify(raw),
    employmentType,
    deadlineAt: findDeadline(lines, now),
    requirements: sections.requirements,
    preferred: sections.preferred,
    requiredDocs,
    cautions: sections.cautions,
  };
}
