import Image from 'next/image';
import {getTranslations} from 'next-intl/server';
import {Link} from '@/lib/i18n/navigation';
import {Container} from '@/components/ui/container';
import {LINKS} from '@/lib/home/content';
import {leadDeskSignInUrl} from '@/lib/leads/lead-desk';
import {VISIBLE_NAV_ITEMS} from '@/lib/site/nav-items';
import logoLockup from '../../public/brand/logo-lockup.png';

/** Same anchors, same order as the header nav — one table of contents. */
const VISIBLE_EXPLORE = VISIBLE_NAV_ITEMS;

export async function SiteFooter() {
  const t = await getTranslations('Footer');
  const tNav = await getTranslations('Nav');
  const year = new Date().getFullYear();
  // The private Lead Desk; the button only appears where its address is set.
  const leadDeskUrl = leadDeskSignInUrl();

  const elsewhere = [
    {label: t('linkedin'), href: LINKS.linkedin},
    {label: t('instagram'), href: LINKS.instagram},
    {label: t('youtube'), href: LINKS.youtube},
    {label: t('houseOfCandamil'), href: LINKS.houseOfCandamil},
    {label: t('blackoak'), href: LINKS.blackoak}
  ];

  return (
    <footer className="mt-auto border-t border-[var(--divider)] bg-[var(--bg)] py-12">
      <Container className="grid gap-10 md:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <Image
            src={logoLockup}
            alt={tNav('wordmark')}
            height={56}
            width={Math.round((56 * 616) / 168)}
            className="h-14 w-auto"
          />
          <p className="mt-5 max-w-xs text-sm leading-[1.7] text-[var(--text-muted)]">{t('brandLine')}</p>
        </div>
        <nav aria-label={t('ariaLabel')} className="text-sm">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]" data-ui-label>
            {t('exploreHeading')}
          </p>
          <ul className="mt-2 space-y-0">
            {VISIBLE_EXPLORE.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="inline-block py-1 hover:text-[var(--accent)]">
                  {tNav(item.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="text-sm">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]" data-ui-label>
            {t('elsewhereHeading')}
          </p>
          <ul className="mt-2 space-y-0">
            {elsewhere.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1 hover:text-[var(--accent)]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="text-sm">
          <p className="text-[11px] uppercase tracking-[0.12em] text-[var(--text-muted)]" data-ui-label>
            {t('legalHeading')}
          </p>
          <ul className="mt-2 space-y-0">
            <li>
              <Link href="/legal-notice" className="inline-block py-1 hover:text-[var(--accent)]">
                {t('legalNotice')}
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="inline-block py-1 hover:text-[var(--accent)]">
                {t('privacy')}
              </Link>
            </li>
          </ul>
        </div>
      </Container>
      <Container className="mt-10 flex flex-col items-start gap-2 border-t border-[var(--divider)] pt-6 text-xs text-[var(--text-muted)] md:flex-row md:items-center md:justify-between">
        <p>
          © {tNav('wordmark')} {year}. {t('rights')}
        </p>
        {leadDeskUrl ? (
          <a
            href={leadDeskUrl}
            target="_blank"
            rel="nofollow noopener noreferrer"
            aria-label={t('leadDeskLabel')}
            data-ui-label
            className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--divider)] px-4 py-2 text-[11px] md:mt-0 md:min-h-0 uppercase tracking-[0.12em] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="4.5" y="10.5" width="15" height="10" rx="2" />
              <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
            </svg>
            {t('leadDesk')}
          </a>
        ) : null}
      </Container>
    </footer>
  );
}
