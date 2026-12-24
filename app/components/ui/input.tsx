import { Input as BaseInput } from "@base-ui/react/input";
import type { Ref } from "preact";
import { cn } from "../../cn.ts";
import type { Styled } from "./styled.ts";

const inputClass =
  "surface-input h-control-md w-full min-w-0 px-3 text-sm outline-none placeholder:text-muted-foreground data-disabled:cursor-not-allowed";

export type InputProps = Styled<BaseInput.Props> & {
  ref?: Ref<HTMLInputElement>;
};

export function Input({ className, ref, ...props }: InputProps) {
  return (
    <BaseInput
      data-slot="input"
      ref={ref as Ref<HTMLElement>}
      className={cn(inputClass, className)}
      {...props}
    />
  );
}
