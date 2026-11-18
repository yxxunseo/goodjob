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

test("지원 기록을 만들고 칸반에서 상태를 바꾼다", async ({ page }) => {
  await createApplication(page, "가나다테크", "백엔드 개발");
  await expect(page.getByRole("heading", { name: "가나다테크" })).toBeVisible();

  await page.goto("/applications");
  const card = page.locator("article, li, div").filter({ hasText: "가나다테크" }).filter({ hasText: "백엔드 개발" }).last();
  await card.getByRole("combobox").selectOption("APPLIED");
  await expect(page.getByText("상태를 변경했습니다")).toBeVisible();
  await page.reload();
  await expect(card.getByRole("combobox")).toHaveValue("APPLIED");
  await shot(page, "applications-kanban");

  await page.goto("/");
  await expect(page.getByText("가나다테크").first()).toBeVisible();
  await shot(page, "dashboard");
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

test("채용공고 샘플 동기화 후 지원 기록 추가로 기업명이 채워진다", async ({ page }) => {
  await page.goto("/jobs");
  await page.getByRole("button", { name: "공고 동기화" }).click();
  await expect(page.getByText("(샘플)").first()).toBeVisible();
  await page.getByText("(샘플)").first().click();
  await page.getByRole("link", { name: "지원 기록 추가" }).first().click();
  await expect(page).toHaveURL(/\/applications\/new\?jobId=/);
  await expect(page.getByLabel("기업명")).toHaveValue(/샘플|\(샘플\)/);
  await shot(page, "jobs-prefill");
});
