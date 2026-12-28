import * as React from "react";
import { cn } from "@/lib/utils";
import { Eye, EyeOff, Lock } from "lucide-react";
import { keepControlled } from "./keep-controlled";

interface InputProps extends React.ComponentProps<"input"> {
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, leftIcon, rightIcon, isPassword, ...props }, ref) => {
    const [showPassword, setShowPassword] = React.useState(false);
    const inputType = isPassword ? (showPassword ? "text" : "password") : type;

    return (
      <div className="relative flex items-center w-full mt-2">
        {isPassword && (
          <Lock className="absolute left-3 h-5 w-5 text-muted-foreground" />
        )}

        {leftIcon && !isPassword && (
          <span className="absolute left-3">{leftIcon}</span>
        )}

        <input
          type={inputType}
          className={cn(
            "flex h-11 w-full rounded-xl border-[1.5px] border-line bg-white px-3 py-2 text-[15px] text-ink transition-[border-color,box-shadow] placeholder:text-ink-4 hover:border-line-strong focus-visible:outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/14 aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-70",
            leftIcon || isPassword ? "pl-10" : "pl-5",
            rightIcon ? "pr-10" : "",
            className,
          )}
          ref={ref}
          {...keepControlled(props)}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 text-muted-foreground focus:outline-hidden"
          >
            {showPassword ? (
              <EyeOff className="h-5 w-5" />
            ) : (
              <Eye className="h-5 w-5" />
            )}
          </button>
        ) : (
          rightIcon && <span className="absolute right-3">{rightIcon}</span>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";

export { Input };
