import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import "./cursor.css";

const ENABLED = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)";
const SIZE = 34;
const PAD = 6;

/**
 * Replaces the system cursor with a dot that marks the click point and a ring that trails it and closes
 * around links and buttons. Touch, reduced motion, and forced colours keep the system cursor.
 */
export function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dot = dotRef.current!;
    const ring = ringRef.current!;
    const root = document.documentElement;
    const mm = gsap.matchMedia();
    mm.add(ENABLED, () => {
      let x = 0, y = 0, frame = 0, shown = false;
      let control: HTMLElement | null = null;

      const fit = (duration: number) => {
        const r = control?.getBoundingClientRect();
        const radius = control ? parseFloat(getComputedStyle(control).borderTopLeftRadius) || 4 : 0;
        const box = r
          ? { x: r.left - PAD, y: r.top - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2, borderRadius: Math.min(radius, r.height / 2) + PAD }
          : { x: x - SIZE / 2, y: y - SIZE / 2, width: SIZE, height: SIZE, borderRadius: SIZE / 2 };
        gsap.to(ring, { ...box, duration, ease: "power3.out", overwrite: "auto" });
      };
      /** Returns true when the pointer moved onto or off a control. */
      const look = () => {
        const next = document.elementFromPoint(x, y)?.closest<HTMLElement>("a[href], button") ?? null;
        if (next === control) return false;
        control = next;
        return true;
      };
      const onMove = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        x = event.clientX;
        y = event.clientY;
        gsap.set(dot, { x, y });
        if (look() || !control) fit(shown ? 0.32 : 0);
        shown = true;
        root.classList.add("cursor-on");
      };
      // The page also moves under a still pointer.
      const onScroll = () => {
        if (!shown || frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          if (look()) fit(0.32);
          else if (control) fit(0.1);
        });
      };
      const hide = () => { shown = false; control = null; root.classList.remove("cursor-on"); };
      const press = () => ring.setAttribute("data-down", "");
      const release = () => ring.removeAttribute("data-down");

      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pointerdown", press);
      window.addEventListener("pointerup", release);
      window.addEventListener("pointercancel", release);
      window.addEventListener("blur", hide);
      root.addEventListener("pointerleave", hide);
      return () => {
        cancelAnimationFrame(frame);
        hide();
        release();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("pointerdown", press);
        window.removeEventListener("pointerup", release);
        window.removeEventListener("pointercancel", release);
        window.removeEventListener("blur", hide);
        root.removeEventListener("pointerleave", hide);
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <>
      <div ref={ringRef} className="cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="cursor-dot" aria-hidden="true" />
    </>
  );
}
