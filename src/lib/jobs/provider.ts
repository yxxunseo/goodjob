import { sampleProvider } from "@/lib/jobs/sample";
import { work24Provider } from "@/lib/jobs/work24";

export type NormalizedJob = {
  externalId: string;
  companyName: string;
  title: string;
  employmentType: string | null;
  location: string | null;
  description: string | null;
  requirements: string | null;
  postedAt: Date | null;
  deadlineAt: Date | null;
  sourceUrl: string;
};

export interface JobProvider {
  source: string;
  displayName: string;
  isSample: boolean;
  fetchPostings(): Promise<NormalizedJob[]>;
}

export class JobProviderError extends Error {
  constructor(
    public readonly code: "NOT_CONFIGURED" | "NOT_IMPLEMENTED" | "UPSTREAM_FAILED" | "INVALID_RESPONSE",
    message: string,
  ) {
    super(message);
  }
}

export function getJobProvider(): JobProvider {
  const name = process.env.JOB_PROVIDER ?? "sample";
  if (name === "sample") return sampleProvider;
  if (name === "work24") return work24Provider;
  throw new JobProviderError("NOT_CONFIGURED", `알 수 없는 JOB_PROVIDER 값입니다: ${name}`);
}
