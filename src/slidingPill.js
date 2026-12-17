// Sliding highlights for button groups (menu, switchers): a light grey pill
// follows the pointer from option to option and slides back under the selected
// one on leave; the dark pill of the selected option slides when the selection
// changes. Look and spring: styles/_sliding-pill.scss.

import { useEffect, useRef } from "react";

const OPTION = ":scope > [data-pill-option]";
const SELECTED = ':scope > :is([aria-pressed="true"], [aria-current])[data-pill-option]';

// Hands an option's box to CSS (--hover-x/-y/-w/-h or --selected-…). Without
// a target the pill fades out; when it comes back it shows up in place
// instead of flying in.
function placePill(group, name, target, animate) {
  const wasOn = group.getAttribute(`data-${name}`) === "on";
  group.setAttribute(`data-${name}`, target ? "on" : "off");
  if (!target) return;
  const still = !animate || !wasOn;
  group.toggleAttribute(`data-${name}-still`, still);
  group.style.setProperty(`--${name}-x`, `${target.offsetLeft}px`);
  group.style.setProperty(`--${name}-y`, `${target.offsetTop}px`);
  group.style.setProperty(`--${name}-w`, `${target.offsetWidth}px`);
  group.style.setProperty(`--${name}-h`, `${target.offsetHeight}px`);
  if (still) {
    void group.offsetWidth; // commit the position before transitions return
    group.removeAttribute(`data-${name}-still`);
  }
}

// Returns a ref for the group element. "selected" is the current value: the
// pills move whenever it changes. Without JS the static highlight stays.
export function useSlidingPill(selected) {
  const groupRef = useRef(null);
  const hoveredRef = useRef(null);
  const updateRef = useRef(null);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return undefined;

    const update = (animate = true) => {
      const current = group.querySelector(SELECTED);
      placePill(group, "selected", current, animate);
      placePill(group, "hover", hoveredRef.current ?? current, animate);
    };
    updateRef.current = update;

    const onOver = (event) => {
      if (event.pointerType === "touch" || event.target === group) return; // gaps keep the pill
      const option = event.target.closest("[data-pill-option]");
      if (option === hoveredRef.current) return;
      hoveredRef.current = option;
      update();
    };
    const onLeave = () => {
      if (!hoveredRef.current) return;
      hoveredRef.current = null;
      update();
    };
    // Fonts, language and window size change the option widths
    const observer = new ResizeObserver(() => update(false));
    group.querySelectorAll(OPTION).forEach((option) => observer.observe(option));

    group.addEventListener("pointerover", onOver);
    group.addEventListener("pointerleave", onLeave);
    return () => {
      observer.disconnect();
      group.removeEventListener("pointerover", onOver);
      group.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  useEffect(() => {
    updateRef.current?.();
  }, [selected]);

  return groupRef;
}
