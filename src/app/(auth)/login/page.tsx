import { AuthForm } from "@/components/auth-form";
import { enabledSocialProviders } from "@/lib/auth";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <AuthForm mode="login" socialProviders={enabledSocialProviders} next={next} />;
}
