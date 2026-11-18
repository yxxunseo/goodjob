import { JobProviderError, type JobProvider } from "@/lib/jobs/provider";

// 고용24 공식 채용정보 API 어댑터 자리.
// 엔드포인트·파라미터·응답 스키마는 공식 문서와 발급받은 인증키로 확인한 뒤에만 구현한다.
// 확인 전까지는 임의 URL을 호출하지 않고 명확한 상태 오류만 반환한다.
export const work24Provider: JobProvider = {
  source: "work24",
  displayName: "고용24 (공식 API)",
  isSample: false,
  async fetchPostings() {
    if (process.env.JOB_SYNC_ENABLED !== "true" || !process.env.JOB_API_KEY) {
      throw new JobProviderError(
        "NOT_CONFIGURED",
        "고용24 API 키가 설정되지 않았습니다. README의 '외부 공고 API 설정' 항목을 확인하세요.",
      );
    }
    throw new JobProviderError(
      "NOT_IMPLEMENTED",
      "고용24 API 어댑터가 아직 구현되지 않았습니다. 공식 명세 확인 후 연결이 필요합니다.",
    );
  },
};
