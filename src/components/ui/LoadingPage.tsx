import React from "react";
import { css } from "styled-system/css";
import { Logo, Spinner } from "./kit";

export const LoadingPage: React.FC<{ message?: string }> = ({
  message = "Initialisation du système",
}) => (
  <div
    className={css({
      minH: "100dvh",
      display: "grid",
      placeContent: "center",
      justifyItems: "center",
      gap: "5",
      bg: "bg",
    })}
  >
    <Logo size={56} />
    <div
      className={css({
        display: "flex",
        alignItems: "center",
        gap: "2.5",
        fontSize: "sm",
        color: "muted",
      })}
    >
      <Spinner />
      <span>{message}</span>
    </div>
  </div>
);
