"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAnimate } from "framer-motion";
import { Button, buttonVariants } from "@/components/ui/button";
import { HighlighterItem, HighlightGroup, Particles } from "@/components/ui/highlighter";
import { HugeiconsIcon } from "@hugeicons/react";
import { Mail01Icon, BubbleChatIcon } from "@hugeicons/core-free-icons";

export function Connect() {
  const [scope, animate] = useAnimate();

  React.useEffect(() => {
    animate(
      [
        ["#pointer", { left: 200, top: 60 }, { duration: 0 }],
        ["#label-1", { opacity: 1 }, { duration: 0.3 }],
        [
          "#pointer",
          { left: 50, top: 102 },
          { at: "+0.5", duration: 0.5, ease: "easeInOut" },
        ],
        ["#label-1", { opacity: 0.4 }, { at: "-0.3", duration: 0.1 }],
        ["#label-2", { opacity: 1 }, { duration: 0.3 }],
        [
          "#pointer",
          { left: 224, top: 170 },
          { at: "+0.5", duration: 0.5, ease: "easeInOut" },
        ],
        ["#label-2", { opacity: 0.4 }, { at: "-0.3", duration: 0.1 }],
        ["#label-3", { opacity: 1 }, { duration: 0.3 }],
        [
          "#pointer",
          { left: 88, top: 198 },
          { at: "+0.5", duration: 0.5, ease: "easeInOut" },
        ],
        ["#label-3", { opacity: 0.4 }, { at: "-0.3", duration: 0.1 }],
        ["#label-4", { opacity: 1 }, { duration: 0.3 }],
        [
          "#pointer",
          { left: 200, top: 60 },
          { at: "+0.5", duration: 0.5, ease: "easeInOut" },
        ],
        ["#label-4", { opacity: 0.5 }, { at: "-0.3", duration: 0.1 }],
      ],
      {
        repeat: Number.POSITIVE_INFINITY,
      },
    );
  }, [animate]);

  return (
    <HighlightGroup className="group h-full">
      <div className="group/item h-full">
        <HighlighterItem className="rounded-2xl p-6">
          <div className="relative z-20 h-full overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-black">
            <Particles
              className="absolute inset-0 -z-10 opacity-10 transition-opacity duration-1000 ease-in-out group-hover/item:opacity-100"
              quantity={200}
              color={"#555555"}
              vy={-0.2}
            />
            <div className="flex justify-center">
              <div className="flex h-full flex-col justify-center gap-10 p-4 md:h-[300px] md:flex-row">
                <div
                  className="relative mx-auto h-[270px] w-[300px] md:h-[270px] md:w-[300px]"
                  ref={scope}
                >
                  <div className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600" />
                  <div
                    id="label-4"
                    className="absolute bottom-12 left-14 rounded-3xl border border-slate-400 bg-slate-200 px-2 py-1.5 text-xs opacity-50 dark:border-slate-600 dark:bg-slate-800"
                  >
                    Support
                  </div>
                  <div
                    id="label-2"
                    className="absolute left-2 top-20 rounded-3xl border border-slate-400 bg-slate-200 px-2 py-1.5 text-xs opacity-50 dark:border-slate-600 dark:bg-slate-800"
                  >
                    Quality Service
                  </div>
                  <div
                    id="label-3"
                    className="absolute bottom-20 right-1 rounded-3xl border border-slate-400 bg-slate-200 px-2 py-1.5 text-xs opacity-50 dark:border-slate-600 dark:bg-slate-800"
                  >
                    Expert Help
                  </div>
                  <div
                    id="label-1"
                    className="absolute right-12 top-10 rounded-3xl border border-slate-400 bg-slate-200 px-2 py-1.5 text-xs opacity-50 dark:border-slate-600 dark:bg-slate-800"
                  >
                    24/7 Available
                  </div>

                  <div id="pointer" className="absolute">
                    <svg
                      width="16.8"
                      height="18.2"
                      viewBox="0 0 12 13"
                      className="fill-red-500"
                      stroke="white"
                      strokeWidth="1"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M12 5.50676L0 0L2.83818 13L6.30623 7.86537L12 5.50676V5.50676Z"
                      />
                    </svg>
                    <span className="bg-red-600 relative -top-1 left-3 rounded-3xl px-2 py-1 text-xs text-white">
                      Help
                    </span>
                  </div>
                </div>

                <div className="-mt-20 flex h-full flex-col justify-center p-2 md:-mt-4 md:ml-10 md:w-[400px]">
                  <div className="flex flex-col items-left">
                    <h3 className="mt-6 pb-1 font-medium ">
                      <span className="text-2xl md:text-4xl">
                        Need Help?
                      </span>
                    </h3>
                  </div>
                  <p className="mb-4 text-slate-400">
                    Feel free to reach out to us!
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Link href="mailto:support@threadhome.com" target="_blank">
                      <Button className="rounded-lg">Contact Support</Button>
                    </Link>
                    <Link
                      href="mailto:support@threadhome.com"
                      target="_blank"
                      className={cn(
                        buttonVariants({
                          variant: "outline",
                          size: "icon",
                          className: "rounded-lg",
                        }),
                      )}
                    >
                      <span className="flex items-center gap-1">
                        <HugeiconsIcon icon={Mail01Icon} strokeWidth={1} className="h-5 w-5" />
                      </span>
                    </Link>
                    <Link
                      href="https://wa.me/917678432186"
                      target="_blank"
                      className={cn(
                        buttonVariants({
                          variant: "outline",
                          size: "icon",
                          className: "rounded-lg",
                        }),
                      )}
                    >
                      <span className="flex items-center gap-1">
                        <HugeiconsIcon icon={BubbleChatIcon} strokeWidth={1} className="h-5 w-5" />
                      </span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </HighlighterItem>
      </div>
    </HighlightGroup>
  );
}
