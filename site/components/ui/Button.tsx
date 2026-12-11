import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

interface SharedButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  onDisabledClick?: () => void;
  className?: string;
  children: ReactNode;
}

type ActionButtonProps = SharedButtonProps
  & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled">
  & { href?: undefined };

type LinkButtonProps = SharedButtonProps
  & AnchorHTMLAttributes<HTMLAnchorElement>
  & { href: string };

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ActionButtonProps | LinkButtonProps>(
  function Button(props, ref) {
    const {
      variant = "secondary",
      size = "sm",
      disabled = false,
      onDisabledClick,
      className,
      children,
      ...rest
    } = props;
    const classes = className ? `ui-button ${className}` : "ui-button";

    if ("href" in rest && typeof rest.href === "string") {
      const { href, onClick, onKeyDown, role, tabIndex, ...anchorProps } = rest;
      return (
        <a
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={disabled ? undefined : href}
          role={disabled ? (role ?? "link") : role}
          tabIndex={disabled ? (tabIndex ?? 0) : tabIndex}
          className={classes}
          data-variant={variant}
          data-size={size}
          aria-disabled={disabled || undefined}
          onClick={(event) => {
            if (disabled) {
              event.preventDefault();
              onDisabledClick?.();
              return;
            }
            onClick?.(event);
          }}
          onKeyDown={(event) => {
            if (disabled && (event.key === "Enter" || event.key === " ")) {
              event.preventDefault();
              onDisabledClick?.();
              return;
            }
            onKeyDown?.(event);
          }}
          {...anchorProps}
        >
          {children}
        </a>
      );
    }

    const { type = "button", onClick, onKeyDown, ...buttonProps } = rest as ActionButtonProps;
    return (
      <button
        ref={ref as React.Ref<HTMLButtonElement>}
        type={type}
        className={classes}
        data-variant={variant}
        data-size={size}
        aria-disabled={disabled || undefined}
        onClick={(event: MouseEvent<HTMLButtonElement>) => {
          if (disabled) {
            event.preventDefault();
            onDisabledClick?.();
            return;
          }
          onClick?.(event);
        }}
        onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
          if (disabled && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            onDisabledClick?.();
            return;
          }
          onKeyDown?.(event);
        }}
        {...buttonProps}
      >
        {children}
      </button>
    );
  },
);

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "disabled"> {
  label: string;
  variant?: ButtonVariant;
  size?: Extract<ButtonSize, "xs" | "sm" | "md">;
  disabled?: boolean;
  onDisabledClick?: () => void;
  children: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    label,
    variant = "ghost",
    size = "xs",
    disabled = false,
    onDisabledClick,
    className,
    title,
    onClick,
    onKeyDown,
    children,
    type = "button",
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={className ? `ui-icon-button ${className}` : "ui-icon-button"}
      data-variant={variant}
      data-size={size}
      aria-label={label}
      title={title ?? label}
      aria-disabled={disabled || undefined}
      onClick={(event) => {
        if (disabled) {
          event.preventDefault();
          onDisabledClick?.();
          return;
        }
        onClick?.(event);
      }}
      onKeyDown={(event) => {
        if (disabled && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onDisabledClick?.();
          return;
        }
        onKeyDown?.(event);
      }}
      {...rest}
    >
      {children}
    </button>
  );
});
