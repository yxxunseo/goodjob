import { useEffect } from "react";

export const LEAVE_MESSAGE = "저장하지 않은 내용이 있습니다. 이 화면을 떠날까요?";

// 저장하지 않은 내용이 있는 컴포넌트 목록. 하나라도 있으면 경고하고, 여러 개여도 확인은 한 번만 묻는다.
const dirtySources = new Set<symbol>();

function onBeforeUnload(e: BeforeUnloadEvent) {
  e.preventDefault();
  e.returnValue = "";
}

// 앱 안의 링크 이동(Next.js Link)은 beforeunload가 발생하지 않으므로 클릭을 먼저 가로챈다.
function onClickCapture(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
  const url = new URL(link.href);
  // 다른 사이트로 가는 링크는 페이지가 바뀌므로 beforeunload가 처리한다.
  if (url.origin !== location.origin) return;
  if (url.pathname === location.pathname && url.search === location.search) return;
  if (window.confirm(LEAVE_MESSAGE)) return;
  e.preventDefault();
  e.stopPropagation();
}

export function useUnsavedChangesWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const id = Symbol();
    if (dirtySources.size === 0) {
      window.addEventListener("beforeunload", onBeforeUnload);
      window.addEventListener("click", onClickCapture, true);
    }
    dirtySources.add(id);
    return () => {
      dirtySources.delete(id);
      if (dirtySources.size === 0) {
        window.removeEventListener("beforeunload", onBeforeUnload);
        window.removeEventListener("click", onClickCapture, true);
      }
    };
  }, [dirty]);
}
