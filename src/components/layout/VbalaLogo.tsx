import Link from "next/link";

interface VbalaLogoProps {
  inverted?: boolean;
}

export function VbalaLogo({ inverted = false }: VbalaLogoProps) {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded-md"
      aria-label="Vbala Home"
    >
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-t-full rounded-b-lg border ${
          inverted
            ? "bg-cream/10 border-accent/40"
            : "bg-forest border-forest"
        }`}
      >
        <svg
          viewBox="0 0 36 36"
          className="h-6 w-6"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M18 6C18 6 22 10.5 22 13.5C22 15.7 20.2 17.5 18 17.5C15.8 17.5 14 15.7 14 13.5C14 10.5 18 6 18 6Z"
            fill="#E9A23B"
          />
          <path
            d="M8 20.5C8 25.8 12.5 29.5 18 29.5C23.5 29.5 28 25.8 28 20.5H8Z"
            fill={inverted ? "#F7F2E4" : "#E8DCC0"}
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-heading text-2xl tracking-wide ${
            inverted ? "text-cream" : "text-forest"
          }`}
        >
          Vbala
        </span>
        <span
          className={`text-[10px] font-semibold uppercase tracking-[0.2em] ${
            inverted ? "text-beige/80" : "text-brown"
          }`}
        >
          Crafted in India
        </span>
      </span>
    </Link>
  );
}
