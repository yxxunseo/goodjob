import { describe, expect, it } from "vitest";
import { parsePosting } from "@/lib/posting-parser";

const NOW = new Date("2026-11-19T00:00:00+09:00");

const FULL_POSTING = `[회사소개] 가나테크는 기업용 소프트웨어를 만듭니다.
[모집분야] 백엔드 개발자 (경력 3년 이상)
[고용형태] 정규직
[지원자격]
- Java, Spring 기반 백엔드 개발 경험 3년 이상
- RDBMS 설계 및 운영 경험
[우대사항]
- Kubernetes 운영 경험
- 대용량 트래픽 처리 경험
[제출서류]
- 이력서 (양식 자유)
- 경력기술서
- 포트폴리오 (선택)
[전형절차] 서류 → 면접 → 최종
[접수기간] 2026.11.01(월) ~ 2026.12.05(토) 18:00까지
[유의사항]
- 허위 기재 시 합격이 취소될 수 있습니다.
- 접수 마감 이후 서류 수정은 불가합니다.`;

describe("parsePosting", () => {
  it("완성된 공고에서 섹션, 마감, 분류를 뽑는다", () => {
    const parsed = parsePosting(FULL_POSTING, { now: NOW });

    expect(parsed.category).toBe("개발·IT");
    expect(parsed.employmentType).toBe("정규직");
    expect(parsed.requirements).toEqual([
      "Java, Spring 기반 백엔드 개발 경험 3년 이상",
      "RDBMS 설계 및 운영 경험",
    ]);
    expect(parsed.preferred).toEqual(["Kubernetes 운영 경험", "대용량 트래픽 처리 경험"]);
    expect(parsed.requiredDocs).toEqual(["이력서 (양식 자유)", "경력기술서", "포트폴리오 (선택)"]);
    expect(parsed.cautions).toEqual([
      "허위 기재 시 합격이 취소될 수 있습니다.",
      "접수 마감 이후 서류 수정은 불가합니다.",
    ]);
    expect(parsed.deadlineAt?.toISOString()).toBe("2026-12-05T09:00:00.000Z");
  });

  it("연도 없는 마감일은 기준 날짜의 연도로 보고 시간이 없으면 23:59로 본다", () => {
    const parsed = parsePosting("디자이너 모집\n서류 마감: 12/31까지", { now: NOW });

    expect(parsed.category).toBe("디자인");
    expect(parsed.deadlineAt?.toISOString()).toBe("2026-12-31T14:59:00.000Z");
  });

  it("섹션 제목이 없으면 본문에 언급된 서류 이름을 찾는다", () => {
    const parsed = parsePosting("마케터를 찾습니다. 이력서와 자기소개서를 제출해 주세요.", { now: NOW });

    expect(parsed.requiredDocs).toEqual(["이력서", "자기소개서"]);
    expect(parsed.requirements).toEqual([]);
    expect(parsed.deadlineAt).toBeNull();
  });

  it("분류 키워드가 없으면 기타로 분류한다", () => {
    expect(parsePosting("사무 보조 직원 채용", { now: NOW }).category).toBe("기타");
  });

  it("빈 입력도 오류 없이 빈 결과를 준다", () => {
    const parsed = parsePosting("   ", { now: NOW });

    expect(parsed.requirements).toEqual([]);
    expect(parsed.requiredDocs).toEqual([]);
    expect(parsed.cautions).toEqual([]);
    expect(parsed.deadlineAt).toBeNull();
  });
});
