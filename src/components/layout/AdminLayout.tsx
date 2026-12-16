import React from "react";
import { Outlet } from "react-router-dom";
import { css } from "styled-system/css";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export const AdminLayout: React.FC = () => (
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
    <Sidebar />
    <div
      className={css({
        flex: "1",
        display: "flex",
        flexDirection: "column",
        minW: "0",
        h: "full",
      })}
    >
      <Topbar />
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
  </div>
);
