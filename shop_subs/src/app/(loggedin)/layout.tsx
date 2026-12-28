// src/app/(loggedin)/layout.tsx
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isAdminCookieValid } from "@/lib/admin-cookie";
import { parseSideMenu, SIDE_MENU_COOKIE } from "@/lib/side-menu";
import MobileNav from "../mobile-nav";
import { QuickSearchProvider } from "../quick-search";
import SearchButton from "../search-button";
import SideMenu from "../side-menu";
import DarkModeComponent from "./ui/dark-mode";

export default async function LoggedInLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cookieStore = await cookies();
  const username = cookieStore.get("username")?.value;
  const isAdmin = isAdminCookieValid(
    cookieStore.get("access_token")?.value,
    cookieStore.get(ADMIN_COOKIE)?.value,
  );

  return (
    <QuickSearchProvider>
      <div className='flex flex-1 flex-col md:flex-row'>
        {/* Phones get a top bar with a slide-out menu instead of the side menu. */}
        <header className='sticky top-0 z-40 flex items-center gap-2 border-b bg-card px-4 py-2 text-card-foreground sm:px-6 md:hidden print:hidden'>
          <MobileNav isAdmin={isAdmin} username={username} />
          <span className='flex-1 font-medium'>Chuck&apos;s Car Care</span>
          <SearchButton />
          <DarkModeComponent />
        </header>
        <SideMenu
          isAdmin={isAdmin}
          username={username}
          initialState={parseSideMenu(cookieStore.get(SIDE_MENU_COOKIE)?.value)}
        />
        <div className='min-w-0 flex-1'>
          <main className='mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8'>
            {children}
          </main>
        </div>
      </div>
    </QuickSearchProvider>
  );
}
