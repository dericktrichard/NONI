const KEY = "noni:to-overview";

/** Leave a note that the next home page should open at the start of the rails, as the Overview chip does there */
export function markOverviewScroll(): void {
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    /* storage can be blocked: the page then opens at the top */
  }
}

/** True once, when a note was left. Reading it clears it. */
export function takeOverviewScroll(): boolean {
  try {
    const found = sessionStorage.getItem(KEY) === "1";
    if (found) sessionStorage.removeItem(KEY);
    return found;
  } catch {
    return false;
  }
}
