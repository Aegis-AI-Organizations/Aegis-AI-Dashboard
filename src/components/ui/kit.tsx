import React, { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { Eye, EyeOff, Info, X } from "lucide-react";
import { css, cx } from "styled-system/css";
import {
  badge,
  button,
  card,
  input,
  table,
  type BadgeVariantProps,
  type ButtonVariantProps,
} from "styled-system/recipes";

/*
 * Aegis UI kit: the single set of components every screen is built from.
 * Colors, radii and recipes come from theme/. Do not restyle these per page.
 */

/* ---------- Text ---------- */
export const text = {
  page: css({
    fontFamily: "display",
    fontSize: "2xl",
    fontWeight: "500",
    lineHeight: "1.2",
    letterSpacing: "-0.022em",
    color: "fg",
  }),
  card: css({
    fontFamily: "display",
    fontSize: "lg",
    fontWeight: "500",
    lineHeight: "1.3",
    letterSpacing: "-0.012em",
    color: "fg",
  }),
  kpi: css({
    fontFamily: "display",
    fontSize: "3xl",
    fontWeight: "500",
    lineHeight: "1",
    letterSpacing: "-0.03em",
    fontVariantNumeric: "tabular-nums",
    color: "fg",
  }),
  muted: css({ fontSize: "sm", color: "muted" }),
  help: css({ fontSize: "xs", color: "muted" }),
  mono: css({ fontFamily: "mono", fontSize: "xs", letterSpacing: "0" }),
};

/* ---------- Page ---------- */
export const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    className={css({
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr)",
      gap: "5",
      alignContent: "start",
      maxW: "1320px",
      w: "full",
    })}
  >
    {children}
  </div>
);

export const PageHeader: React.FC<{
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ title, description, actions }) => (
  <div
    className={css({
      display: "flex",
      alignItems: "flex-end",
      flexWrap: "wrap",
      gap: "3",
    })}
  >
    <div className={css({ display: "grid", gap: "1.5", mr: "auto", minW: 0 })}>
      <h1 className={text.page}>{title}</h1>
      {description && (
        <p
          className={css({ color: "muted", fontSize: "13.5px", maxW: "70ch" })}
        >
          {description}
        </p>
      )}
    </div>
    {actions && (
      <div className={css({ display: "flex", gap: "2", flexWrap: "wrap" })}>
        {actions}
      </div>
    )}
  </div>
);

/* ---------- Button ---------- */
type ButtonProps = React.ComponentProps<"button"> &
  ButtonVariantProps & { loading?: boolean };

export const Button: React.FC<ButtonProps> = ({
  variant,
  size,
  icon,
  block,
  loading,
  disabled,
  className,
  children,
  type = "button",
  ...props
}) => (
  <button
    type={type}
    disabled={disabled || loading}
    className={cx(button({ variant, size, icon, block }), className)}
    {...props}
  >
    {loading && <Spinner />}
    {children}
  </button>
);

export const Spinner: React.FC<{ className?: string }> = ({ className }) => (
  <span
    role="status"
    aria-label="Chargement"
    data-testid="loading-spinner"
    className={cx(
      css({
        display: "inline-block",
        w: "14px",
        h: "14px",
        borderRadius: "50%",
        border: "1.75px solid currentColor",
        borderRightColor: "transparent",
        animation: "spin",
        flexShrink: 0,
      }),
      className,
    )}
  />
);

/* ---------- Badge ---------- */
export type BadgeTone = NonNullable<BadgeVariantProps["tone"]>;

export const Badge: React.FC<
  React.ComponentProps<"span"> & BadgeVariantProps
> = ({ tone, dot, live, className, ...props }) => (
  <span className={cx(badge({ tone, dot, live }), className)} {...props} />
);

/** Small round state indicator. */
export const Dot: React.FC<{
  tone?: "success" | "warn" | "danger" | "off";
  live?: boolean;
}> = ({ tone = "success", live }) => (
  <span
    aria-hidden="true"
    className={cx(
      css({ w: "7px", h: "7px", borderRadius: "50%", flexShrink: 0 }),
      tone === "success" && css({ bg: "success" }),
      tone === "warn" && css({ bg: "warn" }),
      tone === "danger" && css({ bg: "danger" }),
      tone === "off" && css({ bg: "faint" }),
      live && css({ animation: "live" }),
    )}
  />
);

/* ---------- Card ---------- */
export const Card: React.FC<React.ComponentProps<"section">> = ({
  className,
  ...props
}) => <section className={cx(card(), className)} {...props} />;

export const CardHeader: React.FC<{
  title: React.ReactNode;
  sub?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ title, sub, children }) => (
  <div
    className={css({
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "2.5",
      minH: "52px",
      px: "4",
      py: "2.5",
    })}
  >
    <div className={css({ mr: "auto", minW: 0 })}>
      <h2 className={text.card}>{title}</h2>
      {sub && <p className={text.help}>{sub}</p>}
    </div>
    {children}
  </div>
);

export const CardBody: React.FC<React.ComponentProps<"div">> = ({
  className,
  ...props
}) => <div className={cx(css({ p: "4" }), className)} {...props} />;

export const CardFooter: React.FC<React.ComponentProps<"div">> = ({
  className,
  ...props
}) => (
  <div
    className={cx(
      css({
        display: "flex",
        alignItems: "center",
        gap: "2",
        px: "4",
        py: "2.5",
        fontSize: "12.5px",
        color: "muted",
      }),
      className,
    )}
    {...props}
  />
);

/** A figure with its label, alone in a card. */
export const Kpi: React.FC<{
  label: React.ReactNode;
  value: React.ReactNode;
  hint?: React.ReactNode;
}> = ({ label, value, hint }) => (
  <Card
    className={css({
      p: "4",
      display: "grid",
      gap: "2.5",
      alignContent: "start",
    })}
  >
    <span className={text.muted}>{label}</span>
    <span className={text.kpi}>{value}</span>
    {hint && <span className={text.help}>{hint}</span>}
  </Card>
);

/* ---------- Table ---------- */
export const Table: React.FC<React.ComponentProps<"table">> = ({
  className,
  ...props
}) => (
  <div className={css({ overflowX: "auto" })}>
    <table className={cx(table(), className)} {...props} />
  </div>
);

/* ---------- Fields ---------- */
export const Field: React.FC<{
  label: React.ReactNode;
  htmlFor?: string;
  help?: React.ReactNode;
  error?: React.ReactNode;
  children: React.ReactNode;
}> = ({ label, htmlFor, help, error, children }) => (
  <div
    className={css({
      display: "grid",
      gap: "1.5",
      alignContent: "start",
      minW: 0,
    })}
  >
    <label
      htmlFor={htmlFor}
      className={css({ fontSize: "sm", fontWeight: "500", color: "fg2" })}
    >
      {label}
    </label>
    {children}
    {error ? (
      <p role="alert" className={css({ fontSize: "xs", color: "dangerInk" })}>
        {error}
      </p>
    ) : (
      help && <p className={text.help}>{help}</p>
    )}
  </div>
);

export const Input: React.FC<React.ComponentProps<"input">> = ({
  className,
  ...props
}) => <input className={cx(input(), className)} {...props} />;

export const Select: React.FC<React.ComponentProps<"select">> = ({
  className,
  ...props
}) => <select className={cx(input(), className)} {...props} />;

export const Textarea: React.FC<React.ComponentProps<"textarea">> = ({
  className,
  ...props
}) => <textarea className={cx(input(), className)} {...props} />;

/** Password field with its show/hide button. */
export const PasswordInput: React.FC<
  React.ComponentProps<"input"> & {
    show: boolean;
    onToggleShow: () => void;
  }
> = ({ show, onToggleShow, className, ...props }) => (
  <div className={css({ position: "relative" })}>
    <Input
      type={show ? "text" : "password"}
      className={cx(css({ pr: "40px" }), className)}
      {...props}
    />
    <button
      type="button"
      onClick={onToggleShow}
      aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
      className={css({
        position: "absolute",
        right: "0",
        top: "0",
        h: "full",
        px: "11px",
        color: "faint",
        _hover: { color: "fg" },
      })}
    >
      {show ? <EyeOff size={15} /> : <Eye size={15} />}
    </button>
  </div>
);

/** Input with an icon on the left (search fields). */
export const IconInput: React.FC<
  React.ComponentProps<"input"> & {
    icon: React.ComponentType<{ size?: number }>;
    wrapperClassName?: string;
  }
> = ({ icon: Icon, className, wrapperClassName, ...props }) => (
  <div className={cx(css({ position: "relative" }), wrapperClassName)}>
    <span
      className={css({
        position: "absolute",
        left: "11px",
        top: "0",
        h: "full",
        display: "flex",
        alignItems: "center",
        color: "faint",
        pointerEvents: "none",
      })}
    >
      <Icon size={15} />
    </span>
    <Input className={cx(css({ pl: "34px" }), className)} {...props} />
  </div>
);

/* ---------- Tabs ---------- */
export interface TabItem<T extends string> {
  id: T;
  label: React.ReactNode;
  count?: number;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className={css({
        display: "flex",
        gap: "5",
        borderBottom: "1px solid {colors.line}",
        overflowX: "auto",
        scrollbarWidth: "none",
      })}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === value}
          onClick={() => onChange(item.id)}
          className={css({
            display: "inline-flex",
            alignItems: "center",
            gap: "7px",
            h: "40px",
            fontSize: "13.5px",
            fontWeight: "500",
            whiteSpace: "nowrap",
            color: "muted",
            borderBottom: "2px solid transparent",
            _hover: { color: "fg2" },
            _selected: { color: "fg", borderBottomColor: "fg" },
          })}
        >
          {item.label}
          {item.count !== undefined && <Count>{item.count}</Count>}
        </button>
      ))}
    </div>
  );
}

export const Count: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <span
    className={css({
      display: "inline-grid",
      placeItems: "center",
      minW: "20px",
      h: "18px",
      px: "5px",
      borderRadius: "5px",
      fontFamily: "mono",
      fontSize: "2xs",
      color: "muted",
      bg: "tint2",
    })}
  >
    {children}
  </span>
);

/* ---------- States ---------- */
export const EmptyState: React.FC<{
  icon: React.ComponentType<{ size?: number }>;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
}> = ({ icon: Icon, title, children, actions }) => {
  const plate = css({
    position: "absolute",
    inset: "0",
    borderRadius: "10px",
    bg: "surface",
    boxShadow: "inset 0 0 0 1px {colors.line2}",
  });
  return (
    <div
      className={css({
        display: "grid",
        justifyItems: "center",
        gap: "1.5",
        textAlign: "center",
        px: "6",
        py: "12",
      })}
    >
      <div
        aria-hidden="true"
        className={css({ position: "relative", w: "40px", h: "40px", mb: "3" })}
      >
        <i
          className={cx(
            plate,
            css({ transform: "translateX(-7px) rotate(-10deg) scale(0.84)" }),
          )}
        />
        <i
          className={cx(
            plate,
            css({ transform: "translateX(7px) rotate(10deg) scale(0.84)" }),
          )}
        />
        <span
          className={cx(
            plate,
            css({
              display: "grid",
              placeItems: "center",
              bg: "surface2!",
              color: "fg2",
            }),
          )}
        >
          <Icon size={17} />
        </span>
      </div>
      <h3 className={text.card}>{title}</h3>
      {children && (
        <div
          className={css({ color: "muted", fontSize: "13.5px", maxW: "44ch" })}
        >
          {children}
        </div>
      )}
      {actions && (
        <div
          className={css({
            display: "flex",
            gap: "2",
            mt: "3",
            flexWrap: "wrap",
            justifyContent: "center",
          })}
        >
          {actions}
        </div>
      )}
    </div>
  );
};

/** Placeholder lines while a card loads. The label is read by screen readers. */
export const SkeletonRows: React.FC<{ rows?: number; label?: string }> = ({
  rows = 4,
  label = "Chargement...",
}) => (
  <div role="status" className={css({ display: "grid", gap: "4", p: "4" })}>
    <span className={css({ srOnly: true })}>{label}</span>
    {Array.from({ length: rows }, (_, i) => (
      <span
        key={i}
        aria-hidden="true"
        style={{ width: `${92 - ((i * 17) % 45)}%` }}
        className={css({
          display: "block",
          h: "12px",
          borderRadius: "6px",
          bgImage:
            "linear-gradient(90deg, {colors.surface} 0%, {colors.surface2} 40%, {colors.surface} 80%)",
          bgSize: "300% 100%",
          animation: "shimmer",
        })}
      />
    ))}
  </div>
);

/** Inline message: never a solid color block. */
export const Note: React.FC<{
  tone?: "info" | "warn" | "danger" | "success";
  icon?: React.ComponentType<{ size?: number }>;
  children: React.ReactNode;
}> = ({ tone = "info", icon: Icon = Info, children }) => (
  <div
    role={tone === "danger" ? "alert" : undefined}
    className={css({
      display: "flex",
      gap: "2.5",
      alignItems: "flex-start",
      px: "3.5",
      py: "3",
      borderRadius: "sm",
      bg: "tint",
      border: "1px solid {colors.line2}",
      fontSize: "sm",
      color: "fg2",
    })}
  >
    <span
      className={cx(
        css({ mt: "2px", flexShrink: 0 }),
        tone === "info" && css({ color: "muted" }),
        tone === "warn" && css({ color: "warn" }),
        tone === "danger" && css({ color: "dangerInk" }),
        tone === "success" && css({ color: "successInk" }),
      )}
    >
      <Icon size={16} />
    </span>
    <div className={css({ minW: 0, flex: 1 })}>{children}</div>
  </div>
);

/* ---------- Dialog and drawer ---------- */
const FOCUSABLE =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

const noop = () => {};

const useOverlay = (
  open: boolean,
  onClose: () => void,
  ref: React.RefObject<HTMLDivElement | null>,
) => {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const panel = ref.current;
    if (panel && !panel.contains(document.activeElement)) {
      (panel.querySelector<HTMLElement>("[data-autofocus]") ?? panel).focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      // Only the topmost overlay reacts.
      const overlays = document.querySelectorAll("[data-overlay]");
      if (overlays[overlays.length - 1] !== panel) return;
      if (event.key === "Escape") close.current();
      if (event.key !== "Tab" || !panel) return;
      const items = panel.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previous?.focus?.();
    };
  }, [open, ref]);
};

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  /** Dialog: sm 460px, md 600px, lg 820px, full 100vw/100dvh. Drawer: sm/md 580px, lg 760px. */
  size?: "sm" | "md" | "lg" | "full";
  closeLabel?: string;
  /** size:"full" only: suppress the built-in floating close button, for callers that render their own close action inline in a custom layout instead. */
  hideCloseButton?: boolean;
  /** false: a click outside does not close it and Escape is ignored (one-time secrets). */
  dismissible?: boolean;
}

const Overlay: React.FC<OverlayProps & { kind: "dialog" | "drawer" }> = ({
  kind,
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "sm",
  closeLabel = "Fermer",
  hideCloseButton = false,
  dismissible = true,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useOverlay(open, dismissible ? onClose : noop, ref);
  if (!open) return null;

  return createPortal(
    <div
      onClick={dismissible ? onClose : undefined}
      className={cx(
        css({
          position: "fixed",
          inset: "0",
          zIndex: "100",
          display: "flex",
          bg: "scrim",
          // size:"full" panels are already fully opaque and cover the
          // viewport, so fading this backdrop in just lets the page behind
          // flash through for a moment as it (and the panel's own popIn)
          // animate from transparent — skip it for a seamless takeover.
          animation: kind === "dialog" && size === "full" ? "none" : "fadeIn",
        }),
        kind === "dialog"
          ? css({
              alignItems: "center",
              justifyContent: "center",
              p: size === "full" ? "0" : "4",
            })
          : css({ justifyContent: "flex-end", p: "2" }),
      )}
    >
      <div
        ref={ref}
        data-overlay=""
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-desc` : undefined}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={cx(
          css({
            display: "flex",
            flexDirection: "column",
            w: "full",
            bg: "panel",
            border: "1px solid {colors.line2}",
            borderRadius: "lg",
            boxShadow: "0 40px 100px -20px oklch(0% 0 0 / 0.85)",
            overflow: "hidden",
            outline: "none",
            color: "fg",
          }),
          kind === "dialog"
            ? css({
                maxH: "calc(100dvh - 32px)",
                animation: size === "full" ? "none" : "popIn",
              })
            : css({ h: "full", animation: "drawerIn" }),
          kind === "dialog" && size === "sm" && css({ maxW: "460px" }),
          kind === "dialog" && size === "md" && css({ maxW: "600px" }),
          kind === "dialog" && size === "lg" && css({ maxW: "820px" }),
          kind === "dialog" &&
            size === "full" &&
            css({
              w: "100vw",
              h: "100dvh",
              maxW: "100vw",
              maxH: "100dvh",
              borderRadius: "0",
              border: "none",
            }),
          kind === "drawer" && size !== "lg" && css({ maxW: "580px" }),
          kind === "drawer" && size === "lg" && css({ maxW: "760px" }),
          kind === "dialog" && size === "full" && css({ position: "relative" }),
        )}
      >
        {kind === "dialog" && size === "full" ? (
          <>
            <h2 id={`${id}-title`} className={css({ srOnly: true })}>
              {title}
            </h2>
            {!hideCloseButton && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onClose}
                className={css({
                  position: "absolute",
                  top: "4",
                  right: "4",
                  zIndex: "1",
                  bg: "oklch(0% 0 0 / 0.5)",
                  backdropFilter: "blur(8px)",
                  borderColor: "oklch(100% 0 0 / 0.2)",
                })}
              >
                {closeLabel}
              </Button>
            )}
          </>
        ) : (
          <div
            className={css({
              display: "flex",
              alignItems: "flex-start",
              gap: "3",
              px: "5",
              pt: "4",
              pb: "3",
            })}
          >
            <div
              className={css({
                display: "grid",
                gap: "1",
                mr: "auto",
                minW: 0,
              })}
            >
              <h2 id={`${id}-title`} className={text.card}>
                {title}
              </h2>
              {description && (
                <div id={`${id}-desc`} className={text.muted}>
                  {description}
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              icon
              aria-label={closeLabel}
              onClick={onClose}
            >
              <X />
            </Button>
          </div>
        )}
        {children && (
          <div
            className={
              kind === "dialog" && size === "full"
                ? css({ flex: "1", minH: "0" })
                : css({
                    flex: "1",
                    minH: "0",
                    overflowY: "auto",
                    px: "5",
                    pt: "1",
                    pb: "5",
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr)",
                    alignContent: "start",
                    gap: "4",
                  })
            }
          >
            {children}
          </div>
        )}
        {footer && (
          <div
            className={css({
              display: "flex",
              justifyContent: "flex-end",
              flexWrap: "wrap",
              gap: "2",
              px: "5",
              py: "3",
              borderTop: "1px solid {colors.line}",
            })}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};

export const Dialog: React.FC<OverlayProps> = (props) => (
  <Overlay kind="dialog" {...props} />
);

export const Drawer: React.FC<OverlayProps> = (props) => (
  <Overlay kind="drawer" {...props} />
);

/* ---------- Misc ---------- */
/** Label / value pairs. */
export const Meta: React.FC<{
  items: { label: React.ReactNode; value: React.ReactNode }[];
}> = ({ items }) => (
  <dl
    className={css({
      display: "grid",
      gridTemplateColumns: "max-content minmax(0, 1fr)",
      gap: "8px 18px",
      fontSize: "sm",
    })}
  >
    {items.map((item, i) => (
      <React.Fragment key={i}>
        <dt className={css({ color: "muted" })}>{item.label}</dt>
        <dd className={css({ color: "fg2", overflowWrap: "anywhere" })}>
          {item.value}
        </dd>
      </React.Fragment>
    ))}
  </dl>
);

/** Read-only code, command or token. */
export const CodeBlock: React.FC<React.ComponentProps<"pre">> = ({
  className,
  ...props
}) => (
  <pre
    className={cx(
      css({
        m: "0",
        px: "3.5",
        py: "3",
        borderRadius: "sm",
        bg: "bg",
        border: "1px solid {colors.line2}",
        fontFamily: "mono",
        fontSize: "12.5px",
        lineHeight: "1.6",
        color: "fg2",
        overflowX: "auto",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
      }),
      className,
    )}
    {...props}
  />
);

/** Progress bar, 0 to 100. */
export const Progress: React.FC<{
  value: number;
  tone?: "accent" | "success" | "danger";
  label?: string;
}> = ({ value, tone = "accent", label }) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuenow={value}
    aria-valuemin={0}
    aria-valuemax={100}
    className={css({
      h: "6px",
      borderRadius: "99px",
      bg: "tint2",
      overflow: "hidden",
    })}
  >
    <span
      style={{ width: `${value}%` }}
      className={cx(
        css({
          display: "block",
          h: "full",
          borderRadius: "inherit",
          transition: "width 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
        }),
        tone === "accent" && css({ bg: "accentInk" }),
        tone === "success" && css({ bg: "success" }),
        tone === "danger" && css({ bg: "danger" }),
      )}
    />
  </div>
);

/** Aegis mark. */
export const Logo: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <img
    src="/logo.svg"
    alt="Aegis AI Logo"
    width={size}
    height={size}
    className={css({ objectFit: "contain", flexShrink: 0 })}
    onError={(event) => {
      event.currentTarget.src = "/logo.png";
    }}
  />
);
