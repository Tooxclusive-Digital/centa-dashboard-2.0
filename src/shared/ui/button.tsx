import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const buttonVariants = cva(
  "inline-flex items-center cursor-pointer justify-center gap-2 whitespace-nowrap rounded-xl text-[14.5px] font-semibold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary/35 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-white shadow-[0_6px_16px_rgba(0,98,111,0.18)] hover:bg-primary-hover",
        destructive:
          "bg-danger text-white hover:bg-[#A82034]",
        outline:
          "border-[1.5px] border-line bg-white text-ink hover:bg-[#F3F5F7]",
        secondary:
          "border-[1.5px] border-line-soft bg-surface text-ink hover:bg-[#EDF0F3]",
        ghost: "text-ink-2 hover:bg-[#EEF1F4] hover:text-ink",
        link: "text-primary text-sm underline-offset-4 hover:text-primary-hover hover:underline",
        clean: "border border-line-soft bg-transparent text-ink hover:bg-[#F3F5F7]",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 rounded-[10px] px-3 text-[13px]",
        lg: "h-12 px-7 text-[15px]",
        icon: "size-10 rounded-[10px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      isLoading = false,
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";

    return (
      <Comp
        className={cn(
          buttonVariants({ variant, size, className }),
          isLoading && "cursor-not-allowed opacity-75",
        )}
        ref={ref}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {/* Slot (asChild) needs exactly one child, so the spinner is only
            rendered for real <button>s. */}
        {asChild ? (
          children
        ) : (
          <>
            {isLoading && <Loader2 className="animate-spin h-5 w-5" />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
