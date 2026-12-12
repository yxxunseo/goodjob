import { expect, test } from "@playwright/test";

test("다른 계정의 데이터는 목록에 보이지 않고, 직접 접근하면 404를 준다", async ({ page, browser }) => {
  const project = test.info().project;
  const company = `격리확인 ${project.name}`;

  // 공용 테스트 계정(A)으로 지원 기록과 공고를 만든다.
  const created = await page.request.post("/api/applications", { data: { companyName: company, positionTitle: "백엔드" } });
  expect(created.status()).toBe(201);
  const { data: app } = await created.json();
  const job = await page.request.post("/api/jobs/manual", {
    data: { companyName: company, title: "격리 공고", sourceText: "[자격요건]\n- 관련 전공자 또는 그에 준하는 경험이 있는 분" },
  });
  expect(job.status()).toBe(201);
  const { data: posting } = await job.json();

  // 다른 계정(B)으로 가입한다.
  const context = await browser.newContext({ baseURL: project.use.baseURL, storageState: { cookies: [], origins: [] } });
  const other = await context.newPage();
  await other.goto("/signup");
  await other.getByLabel("이름").fill("다른 사람");
  await other.getByLabel("이메일").fill(`other-${project.name}@example.com`);
  await other.getByLabel("비밀번호").fill("password1234");
  await other.getByRole("button", { name: "가입하기" }).click();
  await expect(other).toHaveURL(/\/$/);

  await other.goto("/applications");
  await expect(other.getByText(company)).toHaveCount(0);
  await other.goto("/jobs");
  await expect(other.getByText("격리 공고")).toHaveCount(0);
  await other.goto(`/applications/${app.id}`);
  await expect(other.getByRole("heading", { name: "페이지를 찾을 수 없습니다." })).toBeVisible();

  expect((await other.request.get(`/api/applications/${app.id}`)).status()).toBe(404);
  expect((await other.request.patch(`/api/applications/${app.id}`, { data: { memo: "침범" } })).status()).toBe(404);
  expect((await other.request.delete(`/api/applications/${app.id}`)).status()).toBe(404);
  expect((await other.request.delete(`/api/jobs/${posting.id}`)).status()).toBe(404);

  // 남의 지원 기록이나 공고에 연결하는 것도 막는다.
  expect((await other.request.post("/api/questions", { data: { questionText: "문항", applicationId: app.id } })).status()).toBe(400);
  expect((await other.request.post("/api/applications", { data: { companyName: "B", positionTitle: "B", jobPostingId: posting.id } })).status()).toBe(400);
  await context.close();

  // A의 데이터는 그대로다.
  const mine = await page.request.get(`/api/applications/${app.id}`);
  expect(mine.status()).toBe(200);
  expect((await mine.json()).data.memo).toBeNull();
});
