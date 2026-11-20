import { ManualPostingForm } from "@/components/manual-posting-form";
import { PageHeader } from "@/components/ui";

export default function NewJobPage() {
  return (
    <>
      <PageHeader
        title="공고 붙여넣기"
        description="채용 사이트에서 공고 내용을 복사해 붙여넣으면 자격 요건, 제출 서류, 마감일, 유의 사항을 자동으로 정리합니다."
      />
      <ManualPostingForm />
    </>
  );
}
