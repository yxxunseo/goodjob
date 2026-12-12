import { test as setup } from "@playwright/test";
import { AUTH_FILE } from "../../playwright.config";

setup("테스트 계정으로 가입한다", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("이름").fill("테스트");
  await page.getByLabel("이메일").fill("e2e@example.com");
  await page.getByLabel("비밀번호").fill("password1234");
  await page.getByRole("button", { name: "가입하기" }).click();
  await page.waitForURL("/");
  await page.context().storageState({ path: AUTH_FILE });
});
