import { expect, test } from "@playwright/test";

// 공용 로그인 상태를 쓰지 않는다. 로그아웃하면 공용 세션이 끊기기 때문.
test.use({ storageState: { cookies: [], origins: [] } });

test("로그인하지 않으면 로그인 화면으로 보내고 API는 401을 준다", async ({ page, request }) => {
  await page.goto("/applications");
  await expect(page).toHaveURL(/\/login\?next=%2Fapplications$/);
  await expect(page.getByRole("heading", { name: "로그인" })).toBeVisible();

  const res = await request.get("/api/applications");
  expect(res.status()).toBe(401);
});

test("가입, 로그아웃, 로그인 후 원래 가려던 화면으로 돌아간다", async ({ page }) => {
  const email = `flow-${test.info().project.name}@example.com`;
  await page.goto("/signup");
  await page.getByLabel("이름").fill("김지원");
  await page.getByLabel("이메일").fill(email);
  await page.getByLabel("비밀번호").fill("password1234");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(page).toHaveURL(/\/$/);

  if (test.info().project.name === "mobile") await page.getByRole("button", { name: "메뉴 열기" }).click();
  await expect(page.getByText(email).locator("visible=true")).toBeVisible();
  await page.getByRole("button", { name: "로그아웃" }).locator("visible=true").click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/documents");
  await expect(page).toHaveURL(/\/login\?next=%2Fdocuments$/);
  await page.getByLabel("이메일").fill(email);
  await page.getByLabel("비밀번호").fill("wrong-password");
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText("이메일 또는 비밀번호가 맞지 않습니다.")).toBeVisible();

  await page.getByLabel("비밀번호").fill("password1234");
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).toHaveURL(/\/documents$/);
});

test("이미 가입한 이메일로는 다시 가입할 수 없다", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("이름").fill("중복");
  await page.getByLabel("이메일").fill("e2e@example.com");
  await page.getByLabel("비밀번호").fill("password1234");
  await page.getByRole("button", { name: "가입하기" }).click();
  await expect(page.getByText("이미 가입한 이메일입니다. 로그인해주세요.")).toBeVisible();
});
