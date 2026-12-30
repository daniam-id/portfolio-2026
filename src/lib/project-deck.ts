import { useLayoutEffect, type RefObject } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const clamp = gsap.utils.clamp(0, 1);
const smooth = gsap.parseEase("power2.inOut");
/** Progress of part `i` out of `n`, when parts start one after another and overlap. */
const part = (p: number, i: number, n: number, overlap = 0.6) => {
  const start = (i / n) * overlap;
  return smooth(clamp((p - start) / (1 - overlap + overlap / n)));
};
const pct = (n: number) => `${n.toFixed(2)}%`;

/** Horizontal bands that each grow from the right edge. `edges` are band boundaries, 0 to 100. */
function bands(p: number, edges: number[], rank: number[]) {
  const points: string[] = ["100% 0%"];
  rank.forEach((r, i) => {
    const x = 100 - 100 * part(p, r, rank.length);
    points.push(`${pct(x)} ${pct(edges[i])}`, `${pct(x)} ${pct(edges[i + 1])}`);
  });
  return `polygon(${[...points, "100% 100%"].join(",")})`;
}

/** Vertical photo frames, the rightmost first, each opening from its right side. */
function frames(p: number, n: number) {
  const points: string[] = ["100% 100%"];
  for (let i = 0; i < n; i++) {
    const right = 100 - (100 / n) * i;
    const left = right - (100 / n) * part(p, i, n);
    points.push(`${pct(right)} 100%`, `${pct(right)} 0%`, `${pct(left)} 0%`, `${pct(left)} 100%`);
  }
  return `polygon(${points.join(",")})`;
}

/** A chat bubble that pops up on the right, then grows over the screen. */
function bubble(p: number) {
  const grow = smooth(clamp((p - 0.25) / 0.75));
  const left = 100 - 40 * smooth(clamp(p / 0.35)) - 60 * grow;
  const rest = 1 - grow;
  return `inset(${pct(36 * rest)} ${pct(4 * rest)} ${pct(44 * rest)} ${pct(left)} round ${40 * rest}px ${40 * rest}px ${6 * rest}px ${40 * rest}px)`;
}

const shapes: Record<string, (p: number) => string> = {
  venture: (p) => bands(p, [0, 30, 72, 100], [1, 0, 2]),
  nusakas: bubble,
  photobooth: (p) => frames(p, 4),
  "rt-billing": (p) => bands(p, Array.from({ length: 10 }, (_, i) => (i / 9) * 100), [0, 1, 2, 3, 4, 5, 6, 7, 8]),
  // The courier line runs first, then the panel opens from the drop-off point.
  pandu: (p) => `circle(${pct(130 * smooth(clamp((p - 0.45) / 0.55)))} at 18% 62%)`,
  riskala: (p) => { const x = 130 - 160 * smooth(p); return `polygon(${pct(x + 30)} 0%, 101% 0%, 101% 100%, ${pct(x)} 100%)`; },
  next: (p) => `inset(0% 0% 0% ${pct(100 - 100 * smooth(p))})`,
};

const MOVE = 2;
const HOLD = 1.1;

/** The incoming panel sweeps in from the right through a shape taken from its own product. */
function build(root: HTMLElement) {
  const draws: (() => void)[] = [];
  const timeline = gsap.timeline({ defaults: { ease: "none" } });
  timeline.to({}, { duration: 0.35 });
  gsap.utils.toArray<HTMLElement>("[data-panel]", root).forEach((panel) => {
    const id = panel.dataset.panel!;
    const lead = root.querySelector<HTMLElement>(`[data-lead="${id}"]`)!;
    // Pandu's lead is a courier line, uncovered from right to left before its panel opens.
    const leadShape = id === "pandu" ? (p: number) => `inset(0% 0% 0% ${pct(100 - 100 * clamp(p / 0.5))})` : shapes[id];
    const state = { p: 0 };
    const draw = () => {
      panel.style.clipPath = shapes[id](clamp((state.p - 0.14) / 0.86));
      lead.style.clipPath = leadShape(clamp(state.p / 0.86));
    };
    draw();
    draws.push(draw);
    const at = timeline.duration();
    timeline.to(state, { p: 1, duration: MOVE }, at);
    timeline.from(panel.querySelectorAll(".project-copy, .project-visual, .project-body--next"), { x: (i) => 140 + i * 120, duration: MOVE * 0.5, ease: "power2.out" }, at + MOVE * 0.5);
    timeline.addLabel(`at-${id}`, at + MOVE + 0.1);
    timeline.to({}, { duration: HOLD }, at + MOVE);
  });
  return { timeline, draw: () => draws.forEach((draw) => draw()) };
}

const PINNED = "(min-width: 1024px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)";
const STACKED = "(max-width: 1023px) and (prefers-reduced-motion: no-preference), (max-height: 699px) and (prefers-reduced-motion: no-preference)";

/**
 * Pins the project panels and scrubs them with the page scroll. The timeline carries one label per
 * panel, `at-<id>`, at the moment that panel is fully readable. Without a match (phones, reduced motion, no
 * JavaScript) the panels stay a plain vertical stack.
 */
export function useProjectDeck(ref: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current!;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add(PINNED, () => {
      root.classList.add("is-pinned");
      const { timeline, draw } = build(root);
      const trigger = ScrollTrigger.create({
        trigger: root, start: "top top", end: "bottom bottom", scrub: true, animation: timeline, invalidateOnRefresh: true,
        // A refresh restores the timeline with its own callbacks muted, so draw from the trigger instead.
        onUpdate: draw, onRefresh: draw,
      });

      const goTo = (id: string, behavior: ScrollBehavior) => {
        const at = timeline.labels[`at-${id}`];
        if (at === undefined) return false;
        window.scrollTo({ top: Math.ceil(trigger.start + (at / timeline.duration()) * (trigger.end - trigger.start)), behavior });
        return true;
      };
      const idFrom = (hash: string) => (hash.startsWith("#project-") ? hash.slice(9) : "");

      // Panels share one screen, so native anchors and Tab cannot find them: map both to a scroll position.
      const onClick = (event: MouseEvent) => {
        const link = (event.target as Element).closest?.('a[href^="#project-"]');
        const id = idFrom(link?.getAttribute("href") ?? "");
        if (!id || event.metaKey || event.ctrlKey || !goTo(id, "smooth")) return;
        event.preventDefault();
        history.pushState(null, "", `#project-${id}`);
        document.getElementById(`project-${id}`)?.focus({ preventScroll: true });
      };
      const onFocus = (event: FocusEvent) => {
        const target = event.target as HTMLElement;
        const id = target.closest<HTMLElement>("[data-panel]")?.dataset.panel;
        if (id && target.matches(":focus-visible") && target.tagName === "A") goTo(id, "instant");
      };
      document.addEventListener("click", onClick);
      root.addEventListener("focusin", onFocus);
      const goToHash = () => { goTo(idFrom(location.hash), "instant"); };
      // One frame later, so this lands after the browser's own jump to the anchor.
      const onHash = () => requestAnimationFrame(goToHash);
      // Fonts and images move the deck while the page loads, so aim once it is done.
      const settle = () => requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        goToHash();
      });
      window.addEventListener("hashchange", onHash);
      if (document.readyState === "complete") settle();
      else window.addEventListener("load", settle, { once: true });

      return () => {
        document.removeEventListener("click", onClick);
        window.removeEventListener("hashchange", onHash);
        window.removeEventListener("load", settle);
        root.removeEventListener("focusin", onFocus);
        root.classList.remove("is-pinned");
        // Written by hand in `draw`, so GSAP does not restore it.
        root.querySelectorAll<HTMLElement>("[data-panel], [data-lead]").forEach((el) => el.style.removeProperty("clip-path"));
      };
    });

    mm.add(STACKED, () => {
      root.querySelectorAll<HTMLElement>("[data-panel]").forEach((panel) => {
        gsap.from(panel.querySelectorAll(".project-copy, .project-visual, .project-body--next"), {
          x: 48, duration: 0.7, stagger: 0.08, ease: "power3.out", scrollTrigger: { trigger: panel, start: "top 80%", once: true },
        });
      });
    });

    return () => mm.revert();
  }, [ref]);
}
