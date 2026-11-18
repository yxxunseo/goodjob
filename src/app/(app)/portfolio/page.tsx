import { PortfolioManager, type PortfolioTab } from "@/components/portfolio-manager";
import { listCertifications, listExperiences, listProjects, listSkills } from "@/lib/queries";


const TABS: PortfolioTab[] = ["projects", "experiences", "certifications"];

export const dynamic = "force-dynamic";

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string }>;
}) {
  const params = await searchParams;
  const tab = TABS.find((t) => t === params.tab) ?? "projects";
  const query = (params.q ?? "").trim().slice(0, 30);

  const [projects, experiences, certifications, skills] = await Promise.all([
    listProjects(query),
    listExperiences(query),
    listCertifications(),
    listSkills(),
  ]);

  return (
    <PortfolioManager
      tab={tab}
      query={query}
      projects={projects}
      experiences={experiences}
      certifications={certifications}
      skillSuggestions={skills.map((s) => s.name)}
    />
  );
}
