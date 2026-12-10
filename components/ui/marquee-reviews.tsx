"use client";

import React from "react";

export type MarqueeReviewCard = {
  image?: string | null;
  name: string;
  handle: string;
  review: string;
};

const DEFAULT_DATA: MarqueeReviewCard[] = [
  {
    image:
      "https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=96&h=96&fit=crop&auto=format&q=75",
    name: "Briar Martin",
    handle: "@neilstellar",
    review: "ThreadHome made finding the perfect appliances an absolute breeze. Quality products and excellent service!",
  },
  {
    image:
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&fit=crop&auto=format&q=75",
    name: "Avery Johnson",
    handle: "@averywrites",
    review: "Best shopping experience! Fast delivery and the products are exactly as described. Highly recommend!",
  },
  {
    image:
      "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&fit=crop&auto=format&q=75",
    name: "Jordan Lee",
    handle: "@jordantalks",
    review: "Amazing customer support and the quality of products is top-notch. Will definitely shop again!",
  },
  {
    image:
      "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=96&h=96&fit=crop&auto=format&q=75",
    name: "Alex Chen",
    handle: "@alexreviews",
    review: "ThreadHome has the best selection of home appliances. The shopping experience is seamless and enjoyable!",
  },
];

const VerifyIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="14"
    height="14"
    viewBox="0 0 48 48"
    className="inline-block"
  >
    <polygon
      fill="#42a5f5"
      points="29.62,3 33.053,8.308 39.367,8.624 39.686,14.937 44.997,18.367 42.116,23.995 45,29.62 39.692,33.053 39.376,39.367 33.063,39.686 29.633,44.997 24.005,42.116 18.38,45 14.947,39.692 8.633,39.376 8.314,33.063 3.003,29.633 5.884,24.005 3,18.38 8.308,14.947 8.624,8.633 14.937,8.314 18.367,3.003 23.995,5.884"
    ></polygon>
    <polygon
      fill="#fff"
      points="21.396,31.255 14.899,24.76 17.021,22.639 21.428,27.046 30.996,17.772 33.084,19.926"
    ></polygon>
  </svg>
);

const Card = ({ card }: { card: MarqueeReviewCard }) => {
  const [imgFailed, setImgFailed] = React.useState(false);
  React.useEffect(() => {
    setImgFailed(false);
  }, [card.image]);

  const initial = card.name?.trim().charAt(0).toUpperCase() || "T";
  return (
    <div className="p-4 rounded-lg mx-4 shadow hover:shadow-lg transition-all duration-200 w-72 shrink-0 bg-white">
      <div className="flex gap-2">
        {card.image && !imgFailed ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            className="size-11 rounded-full object-cover shrink-0"
            src={card.image}
            alt={card.name}
            width={44}
            height={44}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="size-11 rounded-full bg-neutral-900 text-white flex items-center justify-center text-sm font-medium shrink-0">
            {initial}
          </div>
        )}
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-1">
            <p className="type-small-body text-black truncate">{card.name}</p>
            <VerifyIcon />
          </div>
          <span className="type-body-12-400 text-slate-500 truncate">{card.handle}</span>
        </div>
      </div>
      <p className="type-small-body-14 pt-4 text-gray-800 line-clamp-4">
        {card.review}
      </p>
    </div>
  );
};

function MarqueeRow({
  data,
  reverse = false,
  speed = 25,
}: {
  data: MarqueeReviewCard[];
  reverse?: boolean;
  speed?: number;
}) {
  const doubled = React.useMemo(() => [...data, ...data], [data]);
  return (
    <div className="relative w-full mx-auto max-w-7xl overflow-hidden isolate group">
      <div className="pointer-events-none absolute left-0 top-0 h-full w-24 md:w-32 z-10 bg-gradient-to-r from-white to-transparent blur-md" />
      <div
        className={`marquee-track flex transform-gpu min-w-[200%] group-hover:[animation-play-state:paused] ${
          reverse ? "pt-5 pb-10" : "pt-10 pb-5"
        }`}
        style={{
          animation: `marqueeScroll ${speed}s linear infinite`,
          animationDirection: reverse ? "reverse" : "normal",
        }}
      >
        {doubled.map((c, i) => (
          <Card key={i} card={c} />
        ))}
      </div>
      <div className="pointer-events-none absolute right-0 top-0 h-full w-24 md:w-32 z-10 bg-gradient-to-l from-white to-transparent blur-md" />
    </div>
  );
}

export default function MarqueeReviews({
  row1 = DEFAULT_DATA,
  row2 = DEFAULT_DATA,
}: {
  row1?: MarqueeReviewCard[];
  row2?: MarqueeReviewCard[];
}) {
  return (
    <>
      <style>{`
        @keyframes marqueeScroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .marquee-track {
            animation: none !important;
          }
        }
      `}</style>
      <div className="flex flex-col gap-6">
        <MarqueeRow data={row1} reverse={false} speed={30} />
        <MarqueeRow data={row2} reverse={true} speed={30} />
      </div>
    </>
  );
}
