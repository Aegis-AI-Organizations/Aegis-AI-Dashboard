import React, { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import { css } from "styled-system/css";
import { Button, Logo } from "../ui/kit";
import { OnboardingIntro } from "../onboarding/OnboardingIntro";
import { OnboardingTrailer } from "../onboarding/OnboardingTrailer";
import { CommandPalette } from "./CommandPalette";
import { MobileNav } from "./MobileNav";
import { NotificationBell } from "./NotificationBell";
import { Sidebar } from "./Sidebar";
import { RecoveryCodesBanner } from "../security/RecoveryCodesBanner";

export const AdminLayout: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { pathname } = useLocation();
  const openSearch = () => setPaletteOpen(true);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      className={css({
        display: "flex",
        h: "100dvh",
        w: "full",
        overflow: "hidden",
        bg: "bg",
        color: "fg",
      })}
    >
      <Sidebar onOpenSearch={openSearch} />
      <div
        className={css({
          flex: "1",
          display: "flex",
          flexDirection: "column",
          minW: "0",
          h: "full",
        })}
      >
        {/* One header for both breakpoints so a single bell (and a single
            notification poller) is mounted: full mobile bar below md, a slim
            right-aligned strip holding only the bell from md up. */}
        <header
          className={css({
            display: "flex",
            alignItems: "center",
            gap: "2.5",
            h: { base: "52px", md: "40px" },
            flexShrink: 0,
            px: { base: "4", md: "6" },
            borderBottom: { base: "1px solid {colors.line}", md: "none" },
          })}
        >
          <div
            className={css({
              display: { base: "flex", md: "none" },
              alignItems: "center",
              gap: "2.5",
            })}
          >
            <Button
              variant="ghost"
              icon
              aria-label="Ouvrir le menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu />
            </Button>
            <Logo />
            <span
              className={css({
                fontFamily: "display",
                fontWeight: "600",
                fontSize: "sm",
                letterSpacing: "0.06em",
              })}
            >
              AEGIS AI
            </span>
          </div>
          <div className={css({ ml: "auto" })}>
            <NotificationBell />
          </div>
        </header>
        <main
          className={css({
            flex: "1",
            minH: "0",
            overflowX: "hidden",
            overflowY: "auto",
            px: { base: "4", md: "6" },
            pt: { base: "5", md: "3" },
            pb: "12",
          })}
        >
          {pathname !== "/settings" && <RecoveryCodesBanner />}
          <Outlet />
        </main>
      </div>

      <MobileNav
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpenSearch={openSearch}
      />
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
      <OnboardingTrailer />
      <OnboardingIntro />
    </div>
  );
};
