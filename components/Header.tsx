import Link from "next/link";
import { site } from "@/data/site";
import { Container } from "./Container";
import { Logo } from "./Logo";
import { MainNav } from "./MainNav";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg">
      <Container className="flex h-16 items-center justify-between gap-2">
        <Logo />
        <MainNav links={site.nav} />
        <div className="flex items-center">
          <Link
            href="/search"
            aria-label="Search"
            className="grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-surface hover:text-fg"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
          </Link>
          <ThemeToggle />
          <MobileMenu links={site.nav} />
        </div>
      </Container>
    </header>
  );
}
