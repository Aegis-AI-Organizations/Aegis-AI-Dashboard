import React from "react";
import { css, cx } from "styled-system/css";
import { useAuthStore } from "../../store/AuthStore";
import { getAvatarContent } from "../../utils/user";

interface ProfileCircleProps {
  user?: { name: string; avatar_url?: string };
  avatarUrl?: string;
  name?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  showStatus?: boolean;
}

const sizes = {
  sm: css({ w: "8", h: "8", fontSize: "2xs" }),
  md: css({ w: "9", h: "9", fontSize: "xs" }),
  lg: css({ w: "14", h: "14", fontSize: "lg" }),
  xl: css({ w: "20", h: "20", fontSize: "2xl" }),
};

/** Avatar. Falls back to the signed-in user, so it updates with the profile. */
export const ProfileCircle: React.FC<ProfileCircleProps> = ({
  user: propUser,
  avatarUrl,
  name,
  size = "md",
  className,
  showStatus = false,
}) => {
  const authUser = useAuthStore((s) => s.user);
  const user =
    propUser ||
    (avatarUrl || name
      ? { name: name || "", avatar_url: avatarUrl }
      : authUser);
  const { type, value } = getAvatarContent(user || undefined);

  return (
    <div
      className={cx(css({ position: "relative", flexShrink: 0 }), className)}
    >
      <div
        className={cx(
          sizes[size],
          css({
            display: "grid",
            placeItems: "center",
            borderRadius: "50%",
            overflow: "hidden",
            bg: "surface2",
            color: "fg2",
            fontWeight: "600",
            boxShadow: "inset 0 0 0 1px {colors.line2}",
          }),
        )}
      >
        {type === "image" ? (
          <img
            src={value}
            alt={user?.name || "Utilisateur"}
            className={css({ w: "full", h: "full", objectFit: "cover" })}
          />
        ) : (
          <span>{value}</span>
        )}
      </div>
      {showStatus && (
        <div
          data-testid="profile-status-dot"
          className={css({
            position: "absolute",
            bottom: "0",
            right: "0",
            w: "9px",
            h: "9px",
            bg: "success",
            border: "2px solid {colors.bg}",
            borderRadius: "50%",
          })}
        />
      )}
    </div>
  );
};
