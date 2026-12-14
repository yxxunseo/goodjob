import { expect, test, type Page } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";

const SHOT_DIR = path.resolve("test-results/screenshots");
mkdirSync(SHOT_DIR, { recursive: true });

async function shot(page: Page, name: string) {
  const project = test.info().project.name;
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: path.join(SHOT_DIR, `${project}-${name}.png`), fullPage: true });
}

async function createApplication(page: Page, company: string, position: string) {
  await page.goto("/applications/new");
  await page.getByLabel("기업명").fill(company);
  await page.getByLabel("직무명").fill(position);
  await page.getByRole("button", { name: "지원 기록 추가" }).click();
  await page.waitForURL(/\/applications\/[^/]+$/);
}

test("프로필 저장 후 새로고침해도 유지된다", async ({ page }) => {
  await page.goto("/profile");
  await page.getByRole("textbox", { name: "이름 또는 닉네임" }).fill("홍길동");
  const roles = page.getByRole("combobox", { name: "희망 직무" });
  await roles.fill("백엔드");
  await roles.press("Enter");
  const skills = page.getByRole("combobox", { name: "보유 기술" });
  await skills.fill("Docker");
  await skills.press("Enter");
  await page.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText("프로필을 저장했습니다.")).toBeVisible();

  await page.reload();
  await expect(page.getByRole("textbox", { name: "이름 또는 닉네임" })).toHaveValue("홍길동");
  await expect(page.getByText("백엔드", { exact: true })).toBeVisible();
  await expect(page.getByText("Docker", { exact: true })).toBeVisible();
  await shot(page, "profile");
});

test("포트폴리오 프로젝트를 추가하고 기술 태그로 검색한다", async ({ page }) => {
  const title = `캡스톤 디자인 프로젝트 ${test.info().project.name}`;
  await page.goto("/portfolio");
  await page.getByRole("button", { name: "프로젝트 추가" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("프로젝트명").fill(title);
  const tags = dialog.getByRole("combobox").last();
  await tags.fill("Kubernetes");
  await tags.press("Enter");
  await dialog.getByRole("button", { name: "저장" }).click();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await expect(dialog).toBeHidden();

  const search = page.getByRole("textbox", { name: "기술 태그 검색" });
  await search.fill("kubernetes");
  await expect(search).toHaveValue("kubernetes");
  await page.getByRole("button", { name: "검색" }).click();
  await expect(page).toHaveURL(/q=kubernetes/);
  await expect(page.getByText(title, { exact: true })).toBeVisible();

  await page.goto("/portfolio?q=nomatch-zzz");
  await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  await shot(page, "portfolio-search");
});

test("지원 기록을 만들고 키보드로 카드를 옮겨 상태를 바꾼다", async ({ page }) => {
  const company = `가나다테크 ${test.info().project.name}`;
  await createApplication(page, company, "백엔드 개발");
  await expect(page.getByRole("heading", { name: company })).toBeVisible();

  await page.goto("/applications");
  const handle = page.getByRole("button", { name: `${company} 카드 옮기기` });
  const appliedColumn = page.locator('section[aria-labelledby="column-APPLIED"]');
  await handle.focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator('section[data-status="APPLIED"]')).toHaveClass(/ring-indigo-300/);
  await page.keyboard.press("Space");
  await expect(page.getByText("상태를 변경했습니다")).toBeVisible();
  await expect(appliedColumn.locator("article").filter({ hasText: company })).toBeVisible();
  await expect(page.getByRole("button", { name: `${company} 카드 옮기기` })).toBeFocused();

  await page.reload();
  await expect(page.locator('section[aria-labelledby="column-APPLIED"] article').filter({ hasText: company })).toBeVisible();
  await shot(page, "applications-kanban");

  await page.goto("/");
  await expect(page.getByText(company).first()).toBeVisible();
  await shot(page, "dashboard");
});

test("지원 카드를 끌어 다른 칸에 놓으면 상태가 바뀐다", async ({ page }, testInfo) => {
  const company = `사차카드랩 ${testInfo.project.name}`;
  await createApplication(page, company, "데이터 엔지니어");

  await page.goto("/applications");
  const source =
    testInfo.project.name === "mobile"
      ? page.getByRole("button", { name: `${company} 카드 옮기기` })
      : page.locator("article").filter({ hasText: company });
  const appliedColumn = page.locator('section[aria-labelledby="column-APPLIED"]');
  await source.dragTo(appliedColumn);
  await expect(page.getByText("상태를 변경했습니다")).toBeVisible();
  await expect(appliedColumn.locator("article").filter({ hasText: company })).toBeVisible();

  await page.reload();
  await expect(page.locator('section[aria-labelledby="column-APPLIED"] article').filter({ hasText: company })).toBeVisible();
  await shot(page, "applications-drag");
});

test("문항을 추가하고 글자 수 제한을 넘기면 저장을 막는다", async ({ page }) => {
  await createApplication(page, "라마바커머스", "프론트엔드");
  await page.getByRole("button", { name: "문항 추가" }).first().click();
  await page.getByLabel("문항 내용").fill("지원 동기를 적어주세요.");
  await page.getByLabel("최대 글자 수").fill("10");
  await page.locator("form").filter({ hasText: "문항 내용" }).getByRole("button", { name: "문항 추가" }).click();
  await expect(page.getByText("지원 동기를 적어주세요.")).toBeVisible();

  const answer = page.getByRole("textbox", { name: "답변" }).first();
  await answer.fill("열두 글자를 넘는 답변입니다요");
  await expect(page.getByText(/넘어 저장할 수 없습니다/).first()).toBeVisible();
  await shot(page, "question-over-limit");
});

test("지원 파일 업로드: 정상 PDF는 성공, 이름만 PDF인 파일과 10MB 초과는 거부", async ({ page }, testInfo) => {
  await createApplication(page, "마바사게임즈", "서버 개발");
  const fixtures = testInfo.outputDir;
  mkdirSync(fixtures, { recursive: true });
  const goodPdf = path.join(fixtures, "resume.pdf");
  writeFileSync(goodPdf, "%PDF-1.4\n% test resume\n");
  const fakePdf = path.join(fixtures, "fake.pdf");
  writeFileSync(fakePdf, "just plain text, not a pdf");
  const bigPdf = path.join(fixtures, "big.pdf");
  writeFileSync(bigPdf, Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(11 * 1024 * 1024, 0x20)]));

  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(bigPdf);
  await page.getByRole("button", { name: "업로드" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /MB|크기/ }).first()).toBeVisible();

  await fileInput.setInputFiles(fakePdf);
  await page.getByRole("button", { name: "업로드" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /파일|형식/ }).first()).toBeVisible();

  await fileInput.setInputFiles(goodPdf);
  await page.getByRole("button", { name: "업로드" }).click();
  await expect(page.getByRole("link", { name: /resume\.pdf 다운로드/ })).toBeVisible();
  await shot(page, "application-files");
});

test("공고를 붙여넣으면 마감, 제출 서류, 유의 사항이 자동으로 정리된다", async ({ page }) => {
  const deadline = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date(Date.now() + 30 * 86_400_000));
  const posting = [
    "[모집분야] 백엔드 개발자 (경력 3년 이상)",
    "[지원자격]",
    "- Java, Spring 기반 백엔드 개발 경험 3년 이상",
    "[우대사항]",
    "- Kubernetes 운영 경험",
    "[제출서류]",
    "- 이력서 (양식 자유)",
    "- 경력기술서",
    `[접수기간] 2026.11.01 ~ ${deadline.replaceAll("-", ".")} 18:00까지`,
    "[유의사항]",
    "- 허위 기재 시 합격이 취소될 수 있습니다.",
  ].join("\n");

  await page.goto("/jobs/new");
  await page.getByLabel("기업명 *").fill("바사아핀테크");
  await page.getByLabel("모집 분야 *").fill("백엔드 개발자");
  await page.getByLabel("공고 내용 *").fill(posting);
  await page.getByRole("button", { name: "정리해서 저장" }).click();

  await expect(page).toHaveURL(/\/jobs\/[^/]+$/);
  await expect(page.getByText("개발·IT").first()).toBeVisible();
  await expect(page.getByText(/마감 .*D-\d+/)).toBeVisible();
  await expect(page.getByText("경력기술서", { exact: true })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "허위 기재 시 합격이 취소될 수 있습니다." })).toBeVisible();
  await shot(page, "job-detail-parsed");

  await page.getByRole("link", { name: "지원 기록 만들기" }).click();
  await expect(page.getByLabel("기업명 *")).toHaveValue("바사아핀테크");
  await expect(page.getByLabel("마감일")).toHaveValue(deadline);
});

test("붙여넣은 공고를 수정하면 다시 정리되고, 삭제하면 목록에서 사라진다", async ({ page }) => {
  const company = `자차카랩스 ${test.info().project.name}`;
  await page.goto("/jobs/new");
  await page.getByLabel("기업명 *").fill(company);
  await page.getByLabel("모집 분야 *").fill("데이터 분석가");
  await page.getByLabel("공고 내용 *").fill(["[제출서류]", "- 이력서", "[유의사항]", "- 중복 지원 불가"].join("\n"));
  await page.getByRole("button", { name: "정리해서 저장" }).click();
  await expect(page).toHaveURL(/\/jobs\/[^/]+$/);

  await page.getByRole("link", { name: "수정" }).click();
  await expect(page.getByLabel("기업명 *")).toHaveValue(company);
  await page.getByLabel("공고 내용 *").fill(["[제출서류]", "- 이력서", "- 포트폴리오", "[유의사항]", "- 중복 지원 불가"].join("\n"));
  await page.getByRole("button", { name: "정리해서 저장" }).click();
  await expect(page).toHaveURL(/\/jobs\/[^/]+$/);
  await expect(page.getByRole("listitem").filter({ hasText: /^포트폴리오$/ })).toBeVisible();

  await page.getByRole("button", { name: "삭제" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("삭제한 공고는 되돌릴 수 없습니다.")).toBeVisible();
  await dialog.getByRole("button", { name: "삭제" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  await expect(page.getByText(company)).toHaveCount(0);
});

test("답변을 저장하지 않고 다른 화면으로 가려 하면 확인을 받는다", async ({ page }) => {
  await createApplication(page, `이탈경고 ${test.info().project.name}`, "백엔드");
  await page.getByRole("button", { name: "문항 추가" }).first().click();
  await page.getByLabel("문항 내용").fill("성장 과정을 적어주세요.");
  await page.locator("form").filter({ hasText: "문항 내용" }).getByRole("button", { name: "문항 추가" }).click();
  await expect(page.getByText("성장 과정을 적어주세요.")).toBeVisible();
  const detailUrl = page.url();

  async function clickNav(name: string) {
    if (test.info().project.name === "mobile") await page.getByRole("button", { name: "메뉴 열기" }).click();
    await page.getByRole("navigation", { name: "주요 메뉴" }).getByRole("link", { name }).locator("visible=true").click();
  }

  const answer = page.getByRole("textbox", { name: "답변" }).first();
  await answer.fill("아직 저장하지 않은 답변");

  const messages: string[] = [];
  page.once("dialog", (dialog) => {
    messages.push(dialog.message());
    void dialog.dismiss();
  });
  await clickNav("대시보드");
  await expect.poll(() => messages).toEqual(["저장하지 않은 내용이 있습니다. 이 화면을 떠날까요?"]);
  await expect(page).toHaveURL(detailUrl);
  await expect(answer).toHaveValue("아직 저장하지 않은 답변");

  const beforeUnload: string[] = [];
  page.once("dialog", (dialog) => {
    beforeUnload.push(dialog.type());
    void dialog.dismiss();
  });
  await page.close({ runBeforeUnload: true });
  await expect.poll(() => beforeUnload).toEqual(["beforeunload"]);
});

test("저장한 뒤에는 경고 없이 다른 화면으로 이동한다", async ({ page }) => {
  await createApplication(page, `저장후이동 ${test.info().project.name}`, "백엔드");
  await page.getByRole("button", { name: "문항 추가" }).first().click();
  await page.getByLabel("문항 내용").fill("입사 후 포부를 적어주세요.");
  await page.locator("form").filter({ hasText: "문항 내용" }).getByRole("button", { name: "문항 추가" }).click();
  await page.getByRole("textbox", { name: "답변" }).first().fill("저장할 답변");
  await page.getByRole("button", { name: "답변 저장" }).click();
  await expect(page.getByText("답변을 저장했습니다.")).toBeVisible();
  await expect(page.getByRole("button", { name: "답변 저장" })).toBeDisabled();

  let dialogs = 0;
  page.on("dialog", (dialog) => {
    dialogs += 1;
    void dialog.dismiss();
  });
  if (test.info().project.name === "mobile") await page.getByRole("button", { name: "메뉴 열기" }).click();
  await page.getByRole("navigation", { name: "주요 메뉴" }).getByRole("link", { name: "대시보드" }).locator("visible=true").click();
  await expect(page).toHaveURL(/\/$/);
  expect(dialogs).toBe(0);
});
