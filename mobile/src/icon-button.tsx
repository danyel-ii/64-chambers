import React, { useEffect, useRef, useState } from "react";

type Props = Omit<React.ComponentPropsWithoutRef<"button">, "aria-label"> & {
  label: string;
};

export function IconButton({
  label,
  className = "",
  onClick,
  children,
  ...props
}: Props) {
  const [showHelp, setShowHelp] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hide = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const origin = useRef<{ x: number; y: number } | undefined>(undefined);
  const held = useRef(false);

  function cancelHold() {
    clearTimeout(hold.current);
    origin.current = undefined;
  }

  useEffect(
    () => () => {
      clearTimeout(hold.current);
      clearTimeout(hide.current);
    },
    [],
  );

  return (
    <button
      type="button"
      {...props}
      className={"iconButton " + className}
      aria-label={label}
      onPointerDown={(event) => {
        cancelHold();
        clearTimeout(hide.current);
        held.current = false;
        setShowHelp(false);
        if (
          !event.isPrimary ||
          (event.pointerType !== "touch" && event.pointerType !== "pen")
        )
          return;
        origin.current = { x: event.clientX, y: event.clientY };
        hold.current = setTimeout(() => {
          held.current = true;
          setShowHelp(true);
          hide.current = setTimeout(() => setShowHelp(false), 2400);
        }, 500);
      }}
      onPointerMove={(event) => {
        const start = origin.current;
        if (
          start &&
          Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10
        )
          cancelHold();
      }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onPointerLeave={cancelHold}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        if (held.current && event.detail !== 0) {
          held.current = false;
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {children}
      <span className={"iconHelpText" + (showHelp ? " shown" : "")} aria-hidden>
        {label}
      </span>
    </button>
  );
}
