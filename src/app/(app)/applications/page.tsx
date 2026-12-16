import Link from "next/link";
import { KanbanBoard } from "@/components/kanban-board";
import { EmptyState, PageHeader, btnPrimary } from "@/components/ui";
import { formatDateOnly, formatDateTimeKst } from "@/lib/dates";
import { listApplications } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  const user = await requireUser();
  const rows = await listApplications(user.id);
  const items = rows.map((row) => ({
    id: row.id,
    companyName: row.companyName,
    positionTitle: row.positionTitle,
    status: row.status,
    deadlineLabel: formatDateOnly(row.deadlineAt),
    interviewLabel: formatDateTimeKst(row.interviewAt),
  }));

  return (
    <>
      <PageHeader
        title="지원 관리"
        description="상태별 칸으로 지원 현황을 한눈에 보고, 카드를 다른 칸으로 옮겨 상태를 바꿀 수 있습니다."
        actions={
          <Link href="/applications/new" className={btnPrimary}>
            지원 추가
          </Link>
        }
      />
      {items.length === 0 ? (
        <EmptyState
          title="아직 등록된 지원 기록이 없습니다."
          description="관심 있는 기업이나 지원 예정인 회사를 추가해보세요."
          action={
            <Link href="/applications/new" className={btnPrimary}>
              지원 추가
            </Link>
          }
        />
      ) : (
        <KanbanBoard items={items} />
      )}
    </>
  );
}
