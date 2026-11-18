"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { TagInput } from "@/components/tag-input";
import { FieldError, btnPrimary, cardCls, inputCls, labelCls } from "@/components/ui";
import { ApiError, api, errorMessage } from "@/lib/client-api";
import { useToast } from "@/components/toast";

type Props = {
  initial: {
    displayName: string | null;
    introduction: string | null;
    desiredRoles: string[];
    skills: string[];
  };
  skillSuggestions: string[];
};

export function ProfileForm({ initial, skillSuggestions }: Props) {
  const router = useRouter();
  const toast = useToast();
  const [displayName, setDisplayName] = useState(initial.displayName ?? "");
  const [introduction, setIntroduction] = useState(initial.introduction ?? "");
  const [desiredRoles, setDesiredRoles] = useState(initial.desiredRoles);
  const [skills, setSkills] = useState(initial.skills);
  const [busy, setBusy] = useState(false);
  const [fields, setFields] = useState<Record<string, string[]>>({});

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setFields({});
    try {
      await api("/api/profile", {
        method: "PATCH",
        body: { displayName, introduction, desiredRoles, skills },
      });
      toast("프로필을 저장했습니다.");
      router.refresh();
    } catch (error) {
      if (error instanceof ApiError && error.fields) setFields(error.fields);
      toast(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={`${cardCls} space-y-5 p-4 sm:p-6`} noValidate>
      <div>
        <label htmlFor="displayName" className={labelCls}>
          이름 또는 닉네임
        </label>
        <input
          id="displayName"
          className={inputCls}
          value={displayName}
          maxLength={50}
          onChange={(e) => setDisplayName(e.target.value)}
        />
        <FieldError messages={fields.displayName} />
      </div>

      <div>
        <label htmlFor="introduction" className={labelCls}>
          한 줄 소개
        </label>
        <textarea
          id="introduction"
          rows={4}
          className={inputCls}
          value={introduction}
          maxLength={1000}
          onChange={(e) => setIntroduction(e.target.value)}
        />
        <p className="mt-1 text-xs text-slate-500">{introduction.length}/1000자</p>
        <FieldError messages={fields.introduction} />
      </div>

      <div>
        <TagInput
          id="desiredRoles"
          label="희망 직무"
          value={desiredRoles}
          onChange={setDesiredRoles}
          placeholder="예: 백엔드 개발자"
          max={10}
        />
        <FieldError messages={fields.desiredRoles} />
      </div>

      <div>
        <TagInput
          id="skills"
          label="보유 기술"
          value={skills}
          onChange={setSkills}
          suggestions={skillSuggestions}
          placeholder="예: TypeScript"
        />
        <FieldError messages={fields.skills} />
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "저장 중..." : "저장"}
        </button>
      </div>
    </form>
  );
}
