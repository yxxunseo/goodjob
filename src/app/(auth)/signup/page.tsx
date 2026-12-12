import { AuthForm } from "@/components/auth-form";
import { enabledSocialProviders } from "@/lib/auth";

export default function SignupPage() {
  return <AuthForm mode="signup" socialProviders={enabledSocialProviders} />;
}
