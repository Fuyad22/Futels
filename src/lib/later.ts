import type { CSSProperties } from "react";

/**
 * Marks a part of a page that is below the first screen, so that a slow phone shows the top first ("the top first" in marketing.css):
 * <section {...later(1280, 640)}>. The numbers are the part's height without its padding, on a phone (390 px wide) and on a computer
 * (1280 px wide). While the part waits, the page keeps about its real length, so the scroll bar and a restored place on the page don't
 * jump. They needn't be exact.
 */
export const later = (phone: number, computer: number) =>
  ({ "data-later": "", style: { "--phone": `${phone}px`, "--computer": `${computer}px` } as CSSProperties });
