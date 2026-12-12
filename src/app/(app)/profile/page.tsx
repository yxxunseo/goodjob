import { PageHeader } from "@/components/ui";
import { ProfileForm } from "@/components/profile-form";
import { getProfile, listSkills } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser();
  const [profile, skills] = await Promise.all([getProfile(user.id), listSkills(user.id)]);

  return (
    <>
      <PageHeader title="내 프로필" description="희망 직무와 보유 기술을 입력하면 포트폴리오 검색에 활용됩니다." />
      <div className="max-w-2xl">
        <ProfileForm
          initial={{
            displayName: profile.displayName,
            introduction: profile.introduction,
            desiredRoles: profile.desiredRoles,
            skills: profile.skills,
          }}
          skillSuggestions={skills.map((s) => s.name)}
        />
      </div>
    </>
  );
}
