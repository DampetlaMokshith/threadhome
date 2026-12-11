import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { cn } from "@/lib/utils";

export interface ButtonWithIconDemoProps
  extends React.ComponentProps<typeof Button> {
  href?: string;
}

const ButtonWithIconDemo = ({
  className,
  children,
  href,
  ...props
}: ButtonWithIconDemoProps) => {
  const content = (
    <>
      <span className="relative z-10 transition-all duration-500">
        {children ?? "Let's Collaborate"}
      </span>
      <div className="absolute right-1 w-10 h-10 bg-background text-foreground rounded-full flex items-center justify-center transition-all duration-500 group-hover:right-[calc(100%-44px)] group-hover:rotate-45">
        <HugeiconsIcon icon={ArrowUpRight01Icon} size={16} />
      </div>
    </>
  );

  const sharedClassName = cn(
    "relative text-sm font-medium rounded-full h-12 p-1 ps-6 pe-14 group transition-all duration-500 hover:ps-14 hover:pe-6 w-fit overflow-hidden cursor-pointer",
    className
  );

  if (href) {
    return (
      <Button asChild className={sharedClassName} {...props}>
        <Link href={href}>
          {content}
        </Link>
      </Button>
    );
  }

  return (
    <Button className={sharedClassName} {...props}>
      {content}
    </Button>
  );
};

export { ButtonWithIconDemo };
export default ButtonWithIconDemo;
