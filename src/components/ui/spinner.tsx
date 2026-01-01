import { Loader2Icon } from "lucide-react"

import { cn } from "@/lib/utils"

interface SpinnerProps extends Omit<React.ComponentProps<"svg">, "size"> {
  size?: "small" | "medium" | "large";
}

const sizeClasses = {
  small: "size-4",
  medium: "size-6",
  large: "size-8",
};

function Spinner({ className, size = "medium", ...props }: SpinnerProps) {
  return (
    <Loader2Icon
      role="status"
      aria-label="Loading"
      className={cn(sizeClasses[size], "animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
