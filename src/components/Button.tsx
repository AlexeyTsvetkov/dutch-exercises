import type { ComponentProps } from "react";

type Props = ComponentProps<"button"> & { variant?: "primary" | "secondary" };

export function Button({ variant = "primary", className, ...props }: Props) {
  return <button type="button" className={`button button-${variant} ${className ?? ""}`} {...props} />;
}
