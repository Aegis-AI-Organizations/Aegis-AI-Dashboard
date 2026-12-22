import React, { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import { css } from "styled-system/css";
import { Button, Logo } from "../ui/kit";
import { OnboardingIntro } from "../onboarding/OnboardingIntro";
import { OnboardingTrailer } from "../onboarding/OnboardingTrailer";
import { CommandPalette } from "./CommandPalette";
import { MobileNav } from "./MobileNav";
import { Sidebar } from "./Sidebar";

export const AdminLayout: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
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
        <header
          className={css({
            display: { base: "flex", md: "none" },
            alignItems: "center",
            gap: "2.5",
            h: "52px",
            flexShrink: 0,
            px: "4",
            borderBottom: "1px solid {colors.line}",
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
        </header>
        <main
          className={css({
            flex: "1",
            minH: "0",
            overflowX: "hidden",
            overflowY: "auto",
            px: { base: "4", md: "6" },
            pt: { base: "5", md: "7" },
            pb: "12",
          })}
        >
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
