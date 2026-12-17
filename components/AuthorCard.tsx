import Image from "next/image";
import Link from "next/link";
import type { Author } from "@/lib/content";

/** A short "about the author" box: photo, name, role, bio and a link to the author page. */
export function AuthorCard({ author, heading = "About the author" }: { author: Author; heading?: string }) {
  return (
    <aside aria-label={heading} className="not-prose mt-10 flex gap-4 rounded-2xl border border-line bg-surface p-5">
      {author.photo && (
        <Image
          src={author.photo.src}
          alt={`Photo of ${author.name}`}
          width={64}
          height={64}
          className="size-16 shrink-0 rounded-full object-cover"
        />
      )}
      <div className="min-w-0">
        <p className="text-sm font-semibold text-muted">{heading}</p>
        <p className="mt-0.5 text-lg font-bold">
          <Link href={author.url} className="hover:underline">
            {author.name}
          </Link>
        </p>
        {author.role && <p className="text-sm text-muted">{author.role}, RealAIApps</p>}
        {author.bio && <p className="mt-2">{author.bio}</p>}
        <p className="mt-2">
          <Link href={author.url} className="font-semibold text-accent hover:underline">
            All articles by {author.name}
          </Link>
        </p>
      </div>
    </aside>
  );
}
