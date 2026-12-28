// Whether the side menu is open, saved per browser. A cookie, so the server
// draws the menu the right size from the start. Unset follows the screen width.
export const SIDE_MENU_COOKIE = "side_menu";

export type SideMenuState = "open" | "closed" | "auto";

export function parseSideMenu(value: string | undefined): SideMenuState {
  return value === "open" || value === "closed" ? value : "auto";
}

export function saveSideMenu(state: SideMenuState) {
  document.cookie = `${SIDE_MENU_COOKIE}=${state}; path=/; max-age=31536000; samesite=lax`;
}
