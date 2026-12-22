import { Mail } from "lucide-react";
import { LEGAL } from "@/config/legal";
import { SOCIALS } from "@/config/social";
import { SOCIAL_PATHS } from "@/components/layout/social-icons";

const LINK =
  "text-muted-foreground hover:text-foreground hover:border-foreground grid size-8 place-items-center border transition-colors";

/** Email and the social pages as a row of icons. Pages without an address are left out. */
export function SocialLinks() {
  return (
    <ul aria-label="Contact and social pages" className="flex flex-wrap justify-end gap-1.5">
      <li>
        <a href={`mailto:${LEGAL.contact}`} aria-label="Email" title="Email" className={LINK}>
          <Mail className="size-4" aria-hidden />
        </a>
      </li>
      {SOCIALS.flatMap((social) =>
        social.href === null
          ? []
          : [
              <li key={social.id}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer me"
                  aria-label={social.label}
                  title={social.label}
                  className={LINK}
                >
                  <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
                    <path d={SOCIAL_PATHS[social.id]} />
                  </svg>
                </a>
              </li>,
            ],
      )}
    </ul>
  );
}
