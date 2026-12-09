import gsap from "gsap";

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function openDialog(dialog: HTMLDialogElement) {
  dialog.showModal();
  if (prefersReducedMotion()) return;
  gsap.fromTo(
    dialog,
    { opacity: 0, y: 16, scale: 0.97 },
    { opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "power3.out", clearProps: "opacity,transform" },
  );
}
