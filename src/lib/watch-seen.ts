/** Starts an element's ink animations again from the beginning. */
export function replayInk(el: Element) {
  for (const animation of el.getAnimations({ subtree: true })) {
    if (animation instanceof CSSAnimation) animation.currentTime = 0;
  }
}

let observer: IntersectionObserver | null = null;

/**
 * Ref for anything whose animation should wait until it is scrolled to. Off-screen elements get
 * data-seen="no", which pauses them in globals.css. Without JavaScript they simply play at load.
 */
export function watchSeen(el: HTMLElement | null) {
  if (!el) return;
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const { dataset } = target as HTMLElement;
        if (!isIntersecting) {
          dataset.seen = "no";
          continue;
        }
        observer?.unobserve(target);
        if (dataset.seen !== "no") continue;
        dataset.seen = "yes";
        replayInk(target);
      }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  observer.observe(el);
  return () => observer?.unobserve(el);
}
