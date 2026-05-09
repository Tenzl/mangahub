import { createBrowserRouter, Outlet } from "react-router";
import { SidebarNav } from "./components/SidebarNav";
import { MangaHub } from "./components/MangaHub";
import { MangaDetailPage } from "./pages/MangaDetailPage";
import { MangaReaderPage } from "./pages/MangaReaderPage";

function RootLayout() {
  return (
    <div
      className="flex"
      style={{ height: "100vh", backgroundColor: "var(--canvas-dark)" }}
    >
      <SidebarNav />
      <main
        className="flex-1 overflow-y-auto"
        style={{ backgroundColor: "var(--canvas-dark)" }}
      >
        <Outlet />
      </main>
    </div>
  );
}

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: MangaHub },
      { path: "manga/:id", Component: MangaDetailPage },
    ],
  },
  {
    path: "/read/:chapterId",
    Component: MangaReaderPage,
  },
]);
