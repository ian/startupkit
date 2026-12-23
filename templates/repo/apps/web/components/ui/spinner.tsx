import { IconLoader2 as Loader2 } from "@tabler/icons-react";
import type { IconProps } from "@tabler/icons-react";

import { cn } from "@/lib/utils";

function Spinner({ className, ...props }: IconProps) {
  return (
    <Loader2
      data-slot="spinner"
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}

export { Spinner };
