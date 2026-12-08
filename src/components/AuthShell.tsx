import React from "react";
import { css } from "styled-system/css";
import { Card, Logo, text } from "./ui/kit";

/** Centered frame shared by the sign-in and account activation pages. */
export const AuthShell: React.FC<{
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}> = ({ title, description, children, footer }) => (
  <div
    className={css({
      minH: "100dvh",
      display: "grid",
      placeItems: "center",
      bg: "bg",
      color: "fg",
      px: "4",
      py: "10",
    })}
  >
    <div
      className={css({ w: "full", maxW: "400px", display: "grid", gap: "6" })}
    >
      <div
        className={css({
          display: "grid",
          justifyItems: "center",
          gap: "2",
          textAlign: "center",
        })}
      >
        <Logo size={48} />
        <h1 className={`${text.page} ${css({ mt: "2" })}`}>{title}</h1>
        <p className={text.muted}>{description}</p>
      </div>
      <Card className={css({ p: "6" })}>{children}</Card>
      {footer && (
        <div
          className={css({
            textAlign: "center",
            fontSize: "xs",
            color: "muted",
          })}
        >
          {footer}
        </div>
      )}
    </div>
  </div>
);
