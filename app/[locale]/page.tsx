import {Suspense} from 'react';
import Image from 'next/image';
import {setRequestLocale, getTranslations} from 'next-intl/server';
import {cn} from '@/lib/utils';
import {Link} from '@/lib/i18n/navigation';
import {Container, Section} from '@/components/ui/container';
import {ContactForm} from '@/components/home/contact-form';
import {ExpressionOfInterest} from '@/components/home/expression-of-interest';
import {ExpandableVideoList} from '@/components/home/expandable-video-list';
import {StickySocials} from '@/components/home/sticky-socials';
import {PressPanels} from '@/components/home/press-panels';
import {InstagramMosaic} from '@/components/home/instagram-mosaic';
import {SwipeRail} from '@/components/home/swipe-rail';
import {MobileDisclosure} from '@/components/home/mobile-disclosure';
import {
  CAREER_ENABLED,
  CAREER_IDS,
  CASE_STUDIES,
  DATA_ROOM_CARDS_ENABLED,
  DATA_ROOM_ENABLED,
  ENDORSEMENT_IDS,
  EXPERTISE,
  FEATURED_VIDEOS,
  INSTAGRAM_AVATAR,
  INSTAGRAM_POSTS,
  INTERNATIONAL_PROPERTIES,
  LINKS,
  MEDIA,
  PORTRAITS,
  TRUSTPILOT
} from '@/lib/home/content';
import {DAYAN_AGENT, fetchAgentListings, type StudioListingCard} from '@/lib/studio/properties';
import {PlayGlyph} from '@/components/home/play-glyph';
import {SOCIAL_ICONS} from '@/lib/site/social';
import {fetchLatestPosts} from '@/lib/instagram/posts';
import {routing, type Locale} from '@/lib/i18n/routing';
import {safeJsonLd} from '@/lib/sanity/safe-json-ld';
import {SITE_NAME, SITE_URL, absoluteUrl} from '@/lib/site/seo';

// Featured listings come from the BlackOak Studio CRM feed; ISR every 5 min.
export const revalidate = 300;
// The agent feed walk downloads the whole CRM feed (~37 MB). Give ISR
// regeneration room beyond the platform default so it is not cut off.
export const maxDuration = 60;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

type Props = {params: Promise<{locale: Locale}>};

const INSTAGRAM_ICON = SOCIAL_ICONS.find((icon) => icon.label === 'Instagram');

const POSTER = '/video/bg3.poster.jpg';
const VIDEO_AV1 = '/video/bg3.av1.webm';
const VIDEO_H264 = '/video/bg3.h264.mp4';

/**
 * Single-page portfolio. Section order and anchor ids:
 *   #hero → overview → #listings → #international → panels → #about →
 *   #expertise → #case-studies → #experience → endorsements → #reviews →
 *   videos → #atelier → instagram → #media → #data-room → #contact
 * The nav (About · Expertise · Experience · Listings · House of
 * Candamil · International · Media · Contact) links to these anchors;
 * the cross-border expertise page is linked from #international.
 * #experience (career) is hidden behind CAREER_ENABLED (nav, footer and hero
 * CTA drop their links too); #data-room shows while DATA_ROOM_ENABLED is on.
 */
export default async function HomePage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);

  const [tMeta, t, tHome, tForm, tProjects] = await Promise.all([
    getTranslations({locale, namespace: 'Meta'}),
    getTranslations({locale, namespace: 'Hero'}),
    getTranslations({locale, namespace: 'Home'}),
    getTranslations({locale, namespace: 'ContactForm'}),
    getTranslations({locale, namespace: 'Projects'})
  ]);

  const listingLabels = {
    beds: tProjects('beds'),
    baths: tProjects('baths'),
    sqft: tProjects('sqft'),
    viewDetails: tProjects('viewDetails')
  };

  const formLabels = {
    name: tForm('name'),
    phone: tForm('phone'),
    email: tForm('email'),
    message: tForm('message'),
    consent: tForm('consent'),
    submit: tForm('submit'),
    successTitle: tForm('successTitle'),
    successBody: tForm('successBody'),
    error: tForm('error')
  };

  // Structured data: who the site is about and which profiles are hers, so
  // search engines can tie the name to one entity. Every value restates
  // something already on the page (role and firm from the meta description,
  // profiles from LINKS) — nothing here may go beyond the published copy.
  const personId = `${SITE_URL}/#dayan-candamil`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        inLanguage: locale,
        about: {'@id': personId}
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: SITE_NAME,
        url: absoluteUrl(locale, '/'),
        image: `${SITE_URL}${PORTRAITS.contact}`,
        description: tMeta('description'),
        jobTitle: 'Associate Partner',
        worksFor: {'@type': 'Organization', name: 'BlackOak Real Estate', url: LINKS.blackoak},
        sameAs: [LINKS.linkedin, LINKS.instagram, LINKS.youtube]
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#house-of-candamil`,
        name: 'House of Candamil',
        url: LINKS.houseOfCandamil,
        founder: {'@id': personId}
      }
    ]
  };

  return (
    <>
      {/* 1. HERO — full-bleed, video covers viewport behind fixed nav */}
      <section
        id="hero"
        className="relative isolate flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 text-center"
      >
        <video
          autoPlay
          muted
          loop
          playsInline
          poster={POSTER}
          preload="metadata"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        >
          <source src={VIDEO_AV1} type="video/webm" />
          <source src={VIDEO_H264} type="video/mp4" />
        </video>
        <div className="absolute inset-0 -z-10 bg-black/65" aria-hidden="true" />
        <p
          className="text-[11px] uppercase tracking-[0.32em] !text-white/75"
          style={{color: 'rgba(255,255,255,0.75)'}}
          data-ui-label
        >
          {t('kicker')}
        </p>
        <h1
          className="mt-6 font-display text-4xl leading-[1.1] !text-white md:text-6xl lg:text-7xl"
          style={{color: '#ffffff'}}
        >
          {t('headline')}
        </h1>
        <p
          className="mt-6 max-w-2xl text-sm leading-[1.7] !text-white md:text-base lg:text-lg"
          style={{color: '#ffffff'}}
        >
          {t('subhead')}
        </p>
        {/* Wraps below lg, where three buttons do not fit on one line. */}
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          <a
            href="#contact"
            className="inline-flex h-[50px] items-center justify-center bg-white px-10 text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--text-title)] transition-colors hover:bg-[var(--bg-alt)]"
            data-ui-label
          >
            {t('primaryCta')}
          </a>
          {/* Expression of interest: pick a project, then the details form. */}
          <ExpressionOfInterest
            locale={locale}
            triggerClassName="inline-flex h-[50px] items-center justify-center border border-white bg-transparent px-10 text-[11px] font-medium uppercase tracking-[0.22em] !text-white transition-colors hover:bg-white hover:!text-[var(--text-title)]"
            triggerStyle={{color: '#ffffff'}}
          />
          <a
            href={CAREER_ENABLED ? '#experience' : '#about'}
            className="inline-flex h-[50px] items-center justify-center border border-white bg-transparent px-10 text-[11px] font-medium uppercase tracking-[0.22em] !text-white transition-colors hover:bg-white hover:!text-[var(--text-title)]"
            style={{color: '#ffffff'}}
            data-ui-label
          >
            {t(CAREER_ENABLED ? 'secondaryCta' : 'secondaryCtaAbout')}
          </a>
        </div>
      </section>

      {/* Sticky social column — stays right-edge through scroll, fades near footer */}
      <StickySocials />

      {/* 2. OVERVIEW STRIP — image | editorial | stats, split-color bg. Below
       * lg the stats sit as a three-up row (stacked only under 360px); the
       * three-column strip only from lg, where the stats column has room. */}
      <section
        aria-label={tHome('overview.ariaLabel')}
        className="grid md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)]"
      >
        <div className="relative min-h-[200px] bg-[var(--bg-alt)] md:min-h-[440px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/uae/difc.jpg"
            alt={tHome('overview.imageAlt')}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>

        <div className="flex items-center justify-center bg-[var(--bg-alt)] px-6 py-12 md:px-10 md:py-20 lg:px-16">
          <div className="md:max-w-md">
            <p
              className="text-[11px] uppercase tracking-[0.32em] text-[var(--text-muted)]"
              data-ui-label
            >
              {tHome('overview.eyebrow')}
            </p>
            <p className="mt-5 font-display text-2xl leading-[1.35] text-[var(--text-title)] md:text-3xl">
              {tHome('overview.headingPart1')}
              <span className="italic text-[var(--text-muted)]"> {tHome('overview.headingItalic')} </span>
              {tHome('overview.headingPart2')}
            </p>
            <span aria-hidden="true" className="mt-8 block h-px w-12 bg-[var(--divider)]" />
            <p className="mt-6 max-w-sm text-sm leading-[1.7] text-[var(--text-muted)]">
              {tHome('overview.body')}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center bg-[var(--bg)] px-6 py-10 md:col-span-2 md:px-10 md:py-16 lg:col-span-1 lg:px-16 lg:py-20">
          <ul className="grid w-full gap-5 min-[360px]:grid-cols-3 min-[360px]:gap-4 md:gap-8 lg:block lg:max-w-sm lg:space-y-9">
            <Stat value="14" label={tHome('overview.statYears')} />
            <Stat value="5" label={tHome('overview.statMarkets')} />
            <Stat value="3" label={tHome('overview.statLanguages')} last />
          </ul>
        </div>
      </section>

      {/* 3. FEATURED LISTINGS — dark band, title cell + live Studio CRM cards */}
      <Section id="listings" tone="dark" className="scroll-mt-16 py-14 md:py-20">
        <Container>
          <div className="grid gap-x-8 gap-y-10 md:grid-cols-2 md:gap-y-12 lg:grid-cols-3">
            <div className="flex flex-col items-start justify-center gap-6 md:gap-8 md:py-8">
              <h2 className="font-display">
                <span
                  className="block text-sm uppercase tracking-[0.32em] !text-white/75"
                  style={{color: 'rgba(255,255,255,0.75)'}}
                  data-ui-label
                >
                  {tHome('featuredListings.eyebrow')}
                </span>
                <span
                  className="mt-3 block text-4xl leading-[1] !text-white md:text-5xl lg:text-6xl"
                  style={{color: '#ffffff'}}
                >
                  {tHome('featuredListings.heading')}
                </span>
              </h2>
              <p
                className="max-w-sm text-sm leading-[1.7] !text-white/75"
                style={{color: 'rgba(255,255,255,0.75)'}}
              >
                {tHome('featuredListings.intro')}
              </p>
              <span aria-hidden="true" className="block h-px w-12 bg-white/40" />
              <Link
                href="/projects"
                className="inline-flex h-[50px] items-center justify-center border border-white px-10 text-[11px] uppercase tracking-[0.22em] !text-white transition-colors hover:bg-white hover:!text-[var(--text-title)]"
                style={{color: '#ffffff'}}
                data-ui-label
              >
                {tHome('featuredListings.viewAll')}
              </Link>
            </div>
            {/* Streams in behind a skeleton so a cold CRM walk never blocks
             * the page shell; warm reads come from the data cache. A swipe
             * rail on phones; from md the rail dissolves (`contents`) and the
             * cards join this grid beside the title cell. */}
            <SwipeRail tone="dark" wrapperClassName="md:contents" className="md:contents">
              <Suspense fallback={<ListingCardSkeletons count={5} />}>
                <FeaturedListingCards
                  locale={locale}
                  labels={listingLabels}
                  emptyLabel={tHome('featuredListings.empty')}
                />
              </Suspense>
            </SwipeRail>
          </div>
        </Container>
      </Section>

      {/* 3b. INTERNATIONAL — after blackoak-re.com/international-properties:
       * centred hairlined eyebrow + heading, then each asset as a card split
       * between its photo (tag chips) and a dark details panel. */}
      <Section id="international" tone="alt" className="scroll-mt-16 py-14 md:py-20">
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <p className="flex items-center justify-center gap-4">
              <span className="h-px w-10 bg-[var(--text-muted)] opacity-40" aria-hidden="true" />
              <span
                className="text-[11px] uppercase tracking-[0.32em] text-[var(--text-muted)]"
                data-ui-label
              >
                {tHome('international.eyebrow')}
              </span>
              <span className="h-px w-10 bg-[var(--text-muted)] opacity-40" aria-hidden="true" />
            </p>
            <h2 className="mt-5 font-display text-4xl leading-[1.05] text-[var(--text-title)] md:text-5xl lg:text-6xl">
              {tHome('international.heading')}
            </h2>
            <p className="mt-5 text-base leading-[1.7] text-[var(--text-body)] md:text-lg">
              {tHome('international.intro')}
            </p>
            <Link
              href="/expertise/cross-border-investment"
              className="relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] mt-5 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[var(--accent)] hover:underline"
              data-ui-label
            >
              {tHome('international.advisoryLink')}{' '}
              <span aria-hidden="true" className="rtl:scale-x-[-1]">
                →
              </span>
            </Link>
          </div>

          <SwipeRail as="ul" wrapperClassName="mt-8 md:mt-10" className="md:block md:space-y-8">
            {INTERNATIONAL_PROPERTIES.map((property) => {
              const key = `international.properties.${property.id}` as const;
              return (
                <li key={property.id}>
                  <InternationalPropertyCard
                    image={property.image}
                    focus={property.focus}
                    alt={tHome(`${key}.imageAlt`)}
                    tags={[tHome(`${key}.tag1`), tHome(`${key}.tag2`)]}
                    locationChip={tHome(`${key}.locationChip`)}
                    location={tHome(`${key}.location`)}
                    title={tHome(`${key}.title`)}
                    body={tHome(`${key}.body`)}
                    audience={tHome(`${key}.audience`)}
                    priceLabel={tHome(`${key}.priceLabel`)}
                    price={tHome(`${key}.price`)}
                    detailsHeading={tHome(`${key}.detailsHeading`)}
                    details={[1, 2, 3, 4].map((n) => ({
                      label: tHome(`${key}.detail${n}Label`),
                      value: tHome(`${key}.detail${n}Value`)
                    }))}
                    cta={tHome(`${key}.cta`)}
                  />
                </li>
              );
            })}
          </SwipeRail>
        </Container>
      </Section>

      {/* 4. THREE-PANEL BAND — snap carousel below lg (three cards are too
       * cramped at tablet widths), 3-col grid from lg */}
      <section
        aria-label={tHome('panels.ariaLabel')}
        className={[
          'flex snap-x snap-mandatory overflow-x-auto scroll-smooth',
          '[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden',
          'lg:grid lg:grid-cols-3 lg:overflow-visible',
          'bg-[var(--bg-dark)]'
        ].join(' ')}
      >
        <PanelCard
          href="#contact"
          eyebrow={tHome('panels.mandatesEyebrow')}
          title={tHome('panels.mandatesTitle')}
          body={tHome('panels.mandatesBody')}
          cta={tHome('panels.mandatesCta')}
          image={PORTRAITS.mandates}
          // Tall 1080×1819 portrait in a landscape card. Phones crop lower so
          // the face clears the (proportionally taller) copy block; wider
          // cards keep headroom above the hair. Slightly dimmed so the grey
          // studio wall sits closer to the black backdrop and the dark band.
          imageClassName="object-[50%_50%] brightness-[0.86] md:object-[50%_30%]"
          // Feathers the hard seam where the studio wall meets the black
          // backdrop (~69% across the photo) so it fades into the band.
          // Physical direction on purpose: the photo itself never mirrors.
          imageOverlayClassName="bg-gradient-to-r from-transparent from-[56%] to-black/90 to-[76%]"
        />
        <PanelCard
          href={LINKS.blackoak}
          external
          eyebrow={tHome('panels.blackoakEyebrow')}
          title={tHome('panels.blackoakTitle')}
          body={tHome('panels.blackoakBody')}
          cta={tHome('panels.blackoakCta')}
          image="/images/uae/dubai-skyline.jpg"
        />
        <PanelCard
          href="#atelier"
          eyebrow={tHome('panels.atelierEyebrow')}
          title={tHome('panels.atelierTitle')}
          body={tHome('panels.atelierBody')}
          cta={tHome('panels.atelierCta')}
          image="/images/dayan/bw-floral-dress.jpg"
          imagePosition="top"
        />
      </section>

      {/* 5. ABOUT — copy left, portrait right. From lg the portrait is not a
       * framed box: it runs the full height of the section and bleeds off the
       * end edge, and its inner edge (the photo's dark negative space)
       * dissolves into the page through a mask, so the copy and the picture
       * read as one spread. The photo's dark top meets the dark panel band
       * above it. */}
      <Section id="about" className="relative isolate scroll-mt-16 overflow-hidden py-14 md:py-20">
        <div
          className={[
            'absolute inset-y-0 end-0 -z-10 hidden w-[44vw] max-w-[920px] lg:block xl:w-[48vw]',
            // The fade runs from the copy side to opaque at `--fade`. Kept short
            // on narrow desktops, where the face sits closer to that edge.
            '[--fade:24%] xl:[--fade:46%]',
            '[mask-image:linear-gradient(to_right,transparent_3%,#000_var(--fade))]',
            'rtl:[mask-image:linear-gradient(to_left,transparent_3%,#000_var(--fade))]'
          ].join(' ')}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PORTRAITS.about}
            alt={tHome('about.imageAlt')}
            className="absolute inset-0 h-full w-full object-cover object-[100%_22%] rtl:object-[0%_22%]"
          />
        </div>
        <Container>
          <div className="grid gap-12 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-16 xl:grid-cols-[minmax(0,36rem)_minmax(0,1fr)]">
            <div>
              <h2 className="font-display text-[var(--text-title)]">
                <span
                  className="block text-sm uppercase tracking-[0.32em] text-[var(--text-muted)]"
                  data-ui-label
                >
                  {tHome('about.eyebrow')}
                </span>
                <span className="mt-2 block text-4xl leading-[1.05] md:text-6xl">
                  {tHome('about.name')}
                </span>
              </h2>
              <p className="mt-3 font-display text-xl italic text-[var(--text-muted)] md:text-2xl">
                {tHome('about.tagline')}
              </p>
              {/* Below lg the portrait sits between the tagline and the
               * biography, edge to edge, its foot fading into the page. */}
              <div className="relative -mx-6 mt-8 aspect-[4/5] overflow-hidden max-md:aspect-square md:-mx-10 lg:hidden [mask-image:linear-gradient(to_bottom,#000_78%,transparent)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={PORTRAITS.about}
                  alt={tHome('about.imageAlt')}
                  className="absolute inset-0 h-full w-full object-cover object-[75%_24%]"
                />
              </div>
              <h3 className="mt-8 font-display text-xl text-[var(--text-title)] md:text-2xl">
                {tHome('about.introHeading')}
              </h3>
              <p className="mt-4 max-w-xl text-base leading-[1.7] text-[var(--text-body)]">
                {tHome('about.intro')}
              </p>
              {/* Phones: the three sub-sections fold into accordion rows under
               * the intro, so the biography reads as headlines first. */}
              <div className="mt-8 border-t border-[var(--divider)] md:mt-10 md:space-y-10 md:border-t-0">
                {(['1', '2', '3'] as const).map((n) => (
                  <MobileDisclosure
                    key={n}
                    heading={tHome(`about.h${n}`)}
                    headingClassName="font-display text-xl text-[var(--text-title)] md:text-2xl"
                    className="border-b border-[var(--divider)] md:border-b-0"
                    contentClassName="max-md:pb-5"
                  >
                    <p className="max-w-xl text-base leading-[1.7] text-[var(--text-body)] md:mt-4">
                      {tHome(`about.body${n}`)}
                    </p>
                  </MobileDisclosure>
                ))}
              </div>
              <a
                href={LINKS.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] mt-10 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[var(--accent)] hover:underline"
                data-ui-label
              >
                {tHome('about.linkedinCta')} <span aria-hidden="true" className="rtl:scale-x-[-1]">→</span>
              </a>
            </div>
          </div>
        </Container>
      </Section>

      {/* 6. EXPERTISE — dark band, centered title, 6 image tiles */}
      <Section id="expertise" tone="dark" className="scroll-mt-16 py-14 md:py-20">
        <Container>
          <div className="text-center">
            <h2 className="font-display">
              <span
                className="block text-sm uppercase tracking-[0.32em] !text-white/70"
                style={{color: 'rgba(255,255,255,0.7)'}}
                data-ui-label
              >
                {tHome('expertise.eyebrow')}
              </span>
              <span
                className="mt-4 block text-4xl leading-[1] !text-white md:text-6xl lg:text-7xl"
                style={{color: '#ffffff'}}
              >
                {tHome('expertise.heading')}
              </span>
            </h2>
          </div>
          {/* Uniform grid: every tile is one square linking to its detail page.
           * Greyscale at rest → colour on hover. */}
          <SwipeRail
            as="ul"
            tone="dark"
            wrapperClassName="mt-10 md:mt-12"
            className="md:grid md:grid-cols-2 md:gap-6 lg:grid-cols-3"
          >
            {EXPERTISE.map((tile) => (
              <li key={tile.id}>
                <Link
                  href={tile.href ?? `/expertise/${tile.slug}`}
                  className="group relative block aspect-[4/5] overflow-hidden md:aspect-square text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tile.image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover grayscale transition-[transform,filter] duration-[800ms] ease-out group-hover:scale-[1.06] group-hover:grayscale-0"
                    style={tile.focus ? {objectPosition: tile.focus} : undefined}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/60 to-black/15 transition-opacity duration-500 group-hover:from-black/80"
                  />
                  <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8">
                    <p
                      className="text-[10px] uppercase tracking-[0.32em] !text-white/70"
                      style={{color: 'rgba(255,255,255,0.7)'}}
                      data-ui-label
                    >
                      {tHome(`expertise.items.${tile.id}.eyebrow`)}
                    </p>
                    <p
                      className="mt-2 font-display text-2xl leading-[1.1] !text-white md:text-3xl"
                      style={{color: '#ffffff'}}
                    >
                      {tHome(`expertise.items.${tile.id}.title`)}
                    </p>
                    <p
                      className="mt-3 max-w-xs text-sm leading-[1.6] !text-white/80"
                      style={{color: 'rgba(255,255,255,0.8)'}}
                    >
                      {tHome(`expertise.items.${tile.id}.body`)}
                    </p>
                    <p
                      className="mt-5 inline-flex items-center gap-2 self-start border-b border-white/40 pb-1 text-[10px] uppercase tracking-[0.32em] !text-white transition-colors group-hover:border-white"
                      style={{color: '#ffffff'}}
                      data-ui-label
                    >
                      {tHome('expertise.explore')}
                      <span
                        aria-hidden="true"
                        className="transition-transform duration-300 group-hover:translate-x-1 rtl:scale-x-[-1]"
                      >
                        →
                      </span>
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </SwipeRail>
        </Container>
      </Section>

      {/* 7. CASE STUDIES — title banner + three cards ahead of the career timeline */}
      <section
        id="case-studies"
        aria-labelledby="case-studies-heading"
        className="scroll-mt-16 bg-[var(--bg-alt)] py-12 md:py-16"
      >
        <Container>
          <div className="flex items-center gap-6 md:gap-10">
            <span aria-hidden="true" className="h-px flex-1 bg-[var(--text-title)]/20" />
            <h2
              id="case-studies-heading"
              className="font-display text-2xl leading-[1.1] text-[var(--text-title)] md:text-4xl"
            >
              {tHome('caseStudies.heading')}
            </h2>
            <span aria-hidden="true" className="h-px flex-1 bg-[var(--text-title)]/20" />
          </div>
          {/* Phones: thumbnail beside the text so three cards stay compact.
           * sm and up: square image above the caption, two across. */}
          <ul className="mt-8 grid gap-x-8 gap-y-8 sm:mt-10 sm:grid-cols-2 sm:gap-y-10 md:mt-10 lg:gap-x-10">
            {CASE_STUDIES.map((study) => (
              <li key={study.id}>
                <Link href={`/case-studies/${study.slug}`} className="group flex gap-5 sm:block">
                  <div className="relative aspect-square w-24 shrink-0 self-start overflow-hidden bg-[var(--bg-dark)] sm:w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={study.image}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover grayscale transition-[transform,filter] duration-[800ms] ease-out group-hover:scale-[1.04] group-hover:grayscale-0"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm tracking-[0.22em] text-[var(--text-muted)] sm:mt-5">
                      <bdi>{String(study.number).padStart(2, '0')}</bdi>
                    </p>
                    <h3 className="mt-1 font-display text-xl leading-[1.15] text-[var(--text-title)] sm:mt-2 sm:text-2xl">
                      {tHome(`caseStudies.items.${study.id}.title`)}
                    </h3>
                    <p className="mt-2 text-sm leading-[1.7] text-[var(--text-body)] sm:mt-3">
                      {tHome(`caseStudies.items.${study.id}.client`)}
                    </p>
                    <p
                      className="mt-3 inline-flex items-center gap-2 whitespace-nowrap border-b border-[var(--text-title)]/40 pb-1 text-[11px] uppercase tracking-[0.22em] text-[var(--text-title)] transition-colors group-hover:border-[var(--text-title)] sm:mt-5 sm:tracking-[0.32em]"
                      data-ui-label
                    >
                      {tHome('caseStudies.view')}
                      <span
                        aria-hidden="true"
                        className="transition-transform duration-300 group-hover:translate-x-1 rtl:scale-x-[-1]"
                      >
                        →
                      </span>
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* 8. CAREER — stacked show/hide rows; hidden behind CAREER_ENABLED */}
      {CAREER_ENABLED && (
        <Section id="experience" className="scroll-mt-16">
          <Container>
            <p
              className="text-[11px] uppercase tracking-[0.32em] text-[var(--text-muted)]"
              data-ui-label
            >
              {tHome('career.eyebrow')}
            </p>
            <h2 className="mt-4 max-w-3xl font-display text-3xl text-[var(--text-title)] md:text-5xl">
              {tHome('career.heading')}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-[1.7] text-[var(--text-body)] md:text-lg">
              {tHome('career.intro')}
            </p>
            {/* Stacked rows; each opens to show its summary (native <details>,
             * no client JS). The current role starts open. */}
            <ul className="mt-8 border-t border-[var(--divider)] md:mt-10">
              {CAREER_IDS.map((id, i) => (
                <li key={id} className="border-b border-[var(--divider)]">
                  <details className="group" open={i === 0}>
                    <summary className="flex cursor-pointer list-none items-center gap-6 py-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--text-title)] md:py-7 [&::-webkit-details-marker]:hidden">
                      <span className="block flex-1 md:grid md:grid-cols-[180px_1fr] md:items-baseline md:gap-8">
                        <span
                          className="block text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)]"
                          data-ui-label
                        >
                          <bdi>{tHome(`career.items.${id}.years`)}</bdi>
                        </span>
                        <span className="mt-2 block md:mt-0">
                          <span className="block font-display text-2xl leading-[1.15] text-[var(--text-title)] md:text-3xl">
                            {tHome(`career.items.${id}.company`)}
                          </span>
                          <span className="mt-1 block font-display text-base italic text-[var(--text-muted)] md:text-lg">
                            {tHome(`career.items.${id}.role`)}
                          </span>
                        </span>
                      </span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        className="h-6 w-6 shrink-0 text-[var(--text-title)] transition-transform duration-300 group-open:rotate-45"
                        aria-hidden="true"
                      >
                        <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                      </svg>
                    </summary>
                    <div className="pb-8 md:ps-[212px]">
                      <p className="max-w-2xl text-base leading-[1.7] text-[var(--text-body)]">
                        {tHome(`career.items.${id}.summary`)}
                      </p>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {/* 9. ENDORSEMENTS — white band (the case-studies band before it is
       * grey, the reviews band after it grey again), 3 grey quote cards */}
      <Section className="py-14 md:py-20">
        <Container>
          <div className="text-center">
            <h2 className="font-display">
              <span
                className="block text-sm uppercase tracking-[0.32em] text-[var(--text-muted)]"
                data-ui-label
              >
                {tHome('endorsements.eyebrow')}
              </span>
              <span className="mt-4 block text-4xl leading-[1] text-[var(--text-title)] md:text-6xl lg:text-7xl">
                {tHome('endorsements.heading')}
              </span>
            </h2>
          </div>
          <SwipeRail as="ul" wrapperClassName="mt-10 md:mt-12" className="md:grid md:gap-8 lg:grid-cols-3">
            {ENDORSEMENT_IDS.map((id) => (
              <li
                key={id}
                className="relative flex flex-col gap-6 bg-[var(--bg-alt)] p-6 md:p-10"
              >
                <span
                  aria-hidden="true"
                  className="absolute -top-1 start-6 font-display text-[88px] leading-[1] text-[var(--text-title)] opacity-15"
                >
                  &ldquo;
                </span>
                <p className="relative pt-6 font-display text-lg italic leading-[1.5] text-[var(--text-title)] md:text-xl">
                  {tHome(`endorsements.items.${id}.quote`)}
                </p>
                <div className="mt-auto flex items-center gap-4 border-t border-[var(--divider)] pt-6">
                  <span
                    aria-hidden="true"
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--bg-dark)] font-display text-lg text-[var(--text-on-dark)]"
                  >
                    {tHome(`endorsements.items.${id}.initials`)}
                  </span>
                  <div>
                    <p className="font-display text-base text-[var(--text-title)]">
                      {tHome(`endorsements.items.${id}.name`)}
                    </p>
                    <p
                      className="mt-0.5 text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]"
                      data-ui-label
                    >
                      {tHome(`endorsements.items.${id}.sub`)}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </SwipeRail>
        </Container>
      </Section>

      {/* 10. TRUSTPILOT REVIEWS — laid out like the Trustpilot profile page:
       * a summary box (score, band, star tiles, count, rating bars) beside
       * the heading, then compact equal-height review cards with Trustpilot's
       * card anatomy (avatar initial, name, country · review count, star
       * tiles, date, title, text, experience-date chip, link to the review).
       * Everything shown is verbatim from the public profile — see TRUSTPILOT
       * in lib/home/content.ts for when it was last checked. */}
      <Section id="reviews" tone="alt" className="scroll-mt-16 py-14 md:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
            <div>
              <h2 className="font-display">
                <span
                  className="block text-sm uppercase tracking-[0.32em] text-[var(--text-muted)]"
                  data-ui-label
                >
                  {tHome('reviews.eyebrow')}
                </span>
                <span className="mt-3 block text-4xl leading-[1] text-[var(--text-title)] md:text-5xl lg:text-6xl">
                  {tHome('reviews.heading')}
                </span>
              </h2>
              <p className="mt-6 max-w-md text-sm leading-[1.7] text-[var(--text-body)] md:text-base">
                {tHome('reviews.body')}
              </p>
            </div>
            <TrustScoreBox
              score={TRUSTPILOT.trustScore}
              scoreLabel={tHome('reviews.trustScoreLabel')}
              band={tHome('reviews.scoreBand')}
              starsLabel={tHome('reviews.ratingLabel', {rating: Math.round(TRUSTPILOT.trustScore)})}
              total={tHome('reviews.reviewTotal', {count: TRUSTPILOT.reviews.length})}
              rows={[5, 4, 3, 2, 1].map((stars) => ({
                stars,
                label: tHome('reviews.starRow', {stars}),
                share:
                  TRUSTPILOT.reviews.filter((review) => review.rating === stars).length /
                  TRUSTPILOT.reviews.length
              }))}
              href={TRUSTPILOT.profile}
              linkLabel={tHome('reviews.scoreLink')}
            />
          </div>
          {/* Rows stretch, titles and bodies are line-clamped, and the
           * blockquote grows, so the three cards share one height and their
           * footers align whatever the review length. */}
          <SwipeRail as="ul" wrapperClassName="mt-8 md:mt-10" className="md:grid md:gap-6 lg:grid-cols-3">
            {TRUSTPILOT.reviews.map((review) => {
              const name = tHome(`reviews.items.${review.id}.name`);
              const hasTitle = tHome.has(`reviews.items.${review.id}.title`);
              return (
                <li
                  key={review.id}
                  className="flex flex-col border border-[var(--divider)] bg-[var(--bg)] p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg-dark)] font-display text-base text-[var(--text-on-dark)]"
                      >
                        {name.charAt(0)}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-title)]">{name}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          <bdi>{review.country}</bdi> ·{' '}
                          {tHome('reviews.reviewTotal', {count: review.reviewCount})}
                        </p>
                      </div>
                    </div>
                    <p className="shrink-0 text-xs text-[var(--text-muted)]">
                      <bdi>{formatLongDate(review.published, locale)}</bdi>
                    </p>
                  </div>
                  <div className="mt-4">
                    <StarTiles
                      rating={review.rating}
                      label={tHome('reviews.ratingLabel', {rating: review.rating})}
                    />
                  </div>
                  <blockquote className="mt-4 flex-1">
                    {hasTitle && (
                      <p className="line-clamp-2 text-base font-medium leading-[1.4] text-[var(--text-title)]">
                        {tHome(`reviews.items.${review.id}.title`)}
                      </p>
                    )}
                    <p
                      className={cn(
                        'whitespace-pre-line text-sm leading-[1.7] text-[var(--text-body)]',
                        hasTitle ? 'mt-2 line-clamp-4' : 'line-clamp-6'
                      )}
                    >
                      {tHome(`reviews.items.${review.id}.text`)}
                    </p>
                  </blockquote>
                  <p className="mt-5">
                    <span className="inline-block bg-[var(--bg-alt)] px-2.5 py-1 text-xs text-[var(--text-body)]">
                      {tHome('reviews.experienceDate')}:{' '}
                      <bdi>{formatLongDate(review.experienced, locale)}</bdi>
                    </span>
                  </p>
                  <div className="mt-5 border-t border-[var(--divider)] pt-4">
                    <a
                      href={`${TRUSTPILOT.reviewBase}${review.reviewId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[var(--text-title)] transition-colors hover:text-[var(--text-muted)]"
                      data-ui-label
                    >
                      {tHome('reviews.readReview')}{' '}
                      <span aria-hidden="true" className="rtl:scale-x-[-1]">
                        ↗
                      </span>
                    </a>
                  </div>
                </li>
              );
            })}
          </SwipeRail>
          <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-5 md:mt-12">
            <a
              href={TRUSTPILOT.profile}
              target="_blank"
              rel="noopener noreferrer"
              className="relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] inline-flex items-center gap-2 border-b border-[var(--text-title)]/40 pb-1 text-[11px] uppercase tracking-[0.22em] text-[var(--text-title)] transition-colors hover:border-[var(--text-title)]"
              data-ui-label
            >
              {tHome('reviews.readAll')} <span aria-hidden="true" className="rtl:scale-x-[-1]">→</span>
            </a>
            <a
              href={TRUSTPILOT.write}
              target="_blank"
              rel="noopener noreferrer"
              className="relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] inline-flex items-center gap-2 border-b border-transparent pb-1 text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)] transition-colors hover:border-[var(--text-muted)]"
              data-ui-label
            >
              {tHome('reviews.write')}
            </a>
          </div>
        </Container>
      </Section>

      {/* 11. FEATURED VIDEOS — dark band: writeup + 1 highlighted + 3-then-expand stack */}
      <Section tone="dark" className="py-14 md:py-20">
        <Container>
          <div className="max-w-2xl">
            <h2 className="font-display">
              <span
                className="block text-sm uppercase tracking-[0.32em] !text-white/65"
                style={{color: 'rgba(255,255,255,0.65)'}}
                data-ui-label
              >
                {tHome('videos.eyebrow')}
              </span>
              <span
                className="mt-3 block text-4xl leading-[1] !text-white md:text-5xl lg:text-6xl"
                style={{color: '#ffffff'}}
              >
                {tHome('videos.heading')}
              </span>
            </h2>
            <p
              className="mt-6 max-w-xl text-sm leading-[1.7] !text-white/80 md:mt-7 md:text-base"
              style={{color: 'rgba(255,255,255,0.8)'}}
            >
              {tHome('videos.body')}
            </p>
          </div>

          <div className="mt-8 grid gap-10 lg:grid-cols-[3fr_2fr] lg:gap-12 md:mt-10">
            <FeaturedVideoHero
              video={FEATURED_VIDEOS[0]}
              blurb={FEATURED_VIDEOS[0].blurbKey && tHome(`videos.blurbs.${FEATURED_VIDEOS[0].blurbKey}`)}
              locale={locale}
            />
            <ExpandableVideoList initialCount={3}>
              {FEATURED_VIDEOS.slice(1, 6).map((video) => (
                <StackedVideoCard key={video.id} video={video} locale={locale} />
              ))}
            </ExpandableVideoList>
          </div>

          <div className="mt-8 text-center md:mt-10">
            <a
              href={LINKS.youtubeVideos}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[50px] items-center justify-center border border-white px-10 text-[11px] uppercase tracking-[0.22em] !text-white transition-colors hover:bg-white hover:!text-[var(--text-title)]"
              style={{color: '#ffffff'}}
              data-ui-label
            >
              {tHome('videos.viewAll')}
            </a>
          </div>
        </Container>
      </Section>

      {/* 12. HOUSE OF CANDAMIL — copy left, image right */}
      <Section id="atelier" className="scroll-mt-16 py-14 md:py-20 lg:pb-0">
        <Container>
          {/* Text column matches the copy measure (36rem); the portrait column
           * hugs it rather than the far edge so the two read as one composition.
           * From lg the section drops its bottom padding so the cut-out stands
           * directly on the Instagram band; the text column keeps its own. */}
          <div className="grid gap-12 lg:grid-cols-[minmax(0,36rem)_auto] lg:gap-12">
            <div className="lg:pb-20">
              <h2 className="font-display text-[var(--text-title)]">
                <span
                  className="block text-sm uppercase tracking-[0.32em] text-[var(--text-muted)]"
                  data-ui-label
                >
                  {tHome('atelier.eyebrow')}
                </span>
                <span className="mt-2 block text-4xl leading-[1.05] md:text-6xl">
                  {tHome('atelier.heading')}
                </span>
              </h2>
              <p className="mt-3 font-display text-xl italic text-[var(--text-muted)] md:text-2xl">
                {tHome('atelier.tagline')}
              </p>
              <div className="mt-8 lg:hidden">
                <div className="relative mx-auto aspect-[2/3] w-full max-w-[260px] overflow-hidden md:max-w-[420px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={PORTRAITS.atelier}
                    alt={tHome('atelier.imageAlt')}
                    className="absolute inset-0 h-full w-full object-contain object-bottom"
                  />
                </div>
              </div>
              {/* Excerpt only — origin, then recognition. The full letter
               * (materials, journey, sign-off) lives at /house-of-candamil. */}
              <div className="mt-8 max-w-xl space-y-5 text-base leading-[1.7] text-[var(--text-body)]">
                {(['1', '2', '5'] as const).map((n) => (
                  <p key={n}>{tHome(`atelier.p${n}`)}</p>
                ))}
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-6">
                <Link
                  href="/house-of-candamil"
                  className="inline-flex items-center justify-center bg-[var(--text-title)] px-7 py-4 text-[11px] uppercase tracking-[0.22em] !text-white transition-opacity hover:opacity-85"
                  style={{color: '#ffffff'}}
                  data-ui-label
                >
                  {tHome('atelier.readMore')}
                </Link>
                <a
                  href={LINKS.houseOfCandamil}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em] text-[var(--accent)] hover:underline"
                  data-ui-label
                >
                  {tHome('atelier.cta')} <span aria-hidden="true" className="rtl:scale-x-[-1]">→</span>
                </a>
              </div>
            </div>
            <div className="hidden lg:block">
              <div className="relative h-full min-h-[630px] w-[420px] overflow-hidden xl:min-h-[780px] xl:w-[520px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={PORTRAITS.atelier}
                  alt={tHome('atelier.imageAlt')}
                  className="absolute inset-0 h-full w-full object-contain [object-position:0%_100%] rtl:[object-position:100%_100%]"
                />
              </div>
            </div>
          </div>
        </Container>
      </Section>

      {/* 13. INSTAGRAM — dark band: profile roundel + handle, follow button,
       * then a curated mosaic (hero + six) with the live feed filling the
       * small tiles when a token is available. */}
      <section
        aria-label={tHome('instagram.ariaLabel')}
        className="bg-[var(--bg-dark)] py-12 md:py-16"
      >
        <Container>
          <div className="flex flex-col items-center gap-8 text-center md:flex-row md:flex-wrap md:items-end md:justify-between md:gap-x-10 md:text-start">
            <a
              href={LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-5 md:flex-row md:gap-6"
            >
              {INSTAGRAM_AVATAR ? (
                <Image
                  src={INSTAGRAM_AVATAR}
                  alt=""
                  width={160}
                  height={160}
                  className="h-20 w-20 shrink-0 rounded-full object-cover ring-1 ring-white/25 transition-transform duration-500 group-hover:scale-[1.03] md:h-24 md:w-24"
                />
              ) : (
                INSTAGRAM_ICON && (
                  <svg viewBox="0 0 24 24" fill="#ffffff" className="h-10 w-10 shrink-0" aria-hidden="true">
                    <path d={INSTAGRAM_ICON.path} />
                  </svg>
                )
              )}
              <span className="block">
                <span
                  className="block text-[11px] uppercase tracking-[0.32em] !text-white/70"
                  style={{color: 'rgba(255,255,255,0.7)'}}
                  data-ui-label
                >
                  {tHome('instagram.eyebrow')}
                </span>
                <span
                  className="mt-2 block break-all font-display text-2xl leading-[1.1] !text-white sm:text-3xl md:break-normal lg:text-4xl"
                  style={{color: '#ffffff'}}
                >
                  <bdi dir="ltr">{LINKS.instagramHandle}</bdi>
                </span>
              </span>
            </a>
            <a
              href={LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[50px] shrink-0 items-center justify-center border border-white px-10 text-[11px] uppercase tracking-[0.22em] !text-white transition-colors hover:bg-white hover:!text-[var(--text-title)]"
              style={{color: '#ffffff'}}
              data-ui-label
            >
              {tHome('instagram.cta')}
            </a>
          </div>
          <Suspense
            fallback={
              <InstagramMosaic
                tiles={INSTAGRAM_POSTS}
                labelFor={(n) => tHome('instagram.postLabel', {number: n})}
              />
            }
          >
            <LiveInstagramMosaic locale={locale} />
          </Suspense>
        </Container>
      </section>

      {/* 14. MEDIA & HONOURS — dark band: expanding press panels (after the
       * "International Properties" row on blackoak-re.com) + 3-column
       * credentials. Hairline on top separates it from the Instagram band. */}
      <Section id="media" tone="dark" className="scroll-mt-16 border-t border-white/10 py-14 md:py-20">
        <Container>
          <div className="mb-12 md:mb-16">
            <p className="mb-5 flex items-center gap-4">
              <span className="h-px w-6 bg-white" aria-hidden="true" />
              <span
                className="text-[11px] font-medium uppercase tracking-[0.35em] !text-white md:text-xs"
                style={{color: '#ffffff'}}
                data-ui-label
              >
                {tHome('media.eyebrow')}
              </span>
            </p>
            <h2
              className="max-w-3xl font-display text-3xl leading-tight !text-white md:text-5xl"
              style={{color: '#ffffff'}}
            >
              {tHome('media.heading')}
            </h2>
          </div>

          <PressPanels
            items={MEDIA.map((item) => ({
              id: item.id,
              image: item.image,
              focus: item.focus,
              href: item.href,
              linkLabel: item.video ? tHome('media.watchOnYouTube') : tHome('media.viewOnLinkedIn'),
              label: tHome(`media.items.${item.id}.label`),
              kicker: tHome(`media.items.${item.id}.kicker`),
              title: tHome(`media.items.${item.id}.title`),
              body: tHome(`media.items.${item.id}.body`),
              alt: tHome(`media.items.${item.id}.alt`)
            }))}
          />

          {/* Credentials: three columns from md, accordion rows on phones. */}
          <div className="mt-10 grid border-t border-white/10 md:mt-14 md:grid-cols-3 md:gap-10 md:pt-10">
            <CredentialList
              heading={tHome('media.alsoHeading')}
              items={[1, 2, 3, 4, 5].map((n) => tHome(`media.also${n}`))}
            />
            <CredentialList
              heading={tHome('media.honoursHeading')}
              items={[1, 2].map((n) => tHome(`media.honour${n}`))}
            />
            <CredentialList
              heading={tHome('media.educationHeading')}
              items={[1, 2, 3, 4].map((n) => tHome(`media.education${n}`))}
            />
          </div>
        </Container>
      </Section>

      {/* 15. DATA ROOM — coming-soon banner for the future client login area,
       * toggled by DATA_ROOM_ENABLED. True black (not the --bg-dark grey of the
       * Press and Contact bands either side) plus a hairline, so it reads as
       * its own block rather than a continuation of the Press section. */}
      {DATA_ROOM_ENABLED && (
        <Section id="data-room" tone="dark" className="scroll-mt-16 border-y border-white/15 bg-black py-14 md:py-20">
          <Container>
            <div className="text-center">
              <p
                className="text-[11px] uppercase tracking-[0.32em] !text-white/70"
                style={{color: 'rgba(255,255,255,0.7)'}}
                data-ui-label
              >
                {tHome('dataRoom.eyebrow')}
              </p>
              <h2
                className="mt-6 font-display text-5xl uppercase leading-[0.95] tracking-[0.06em] !text-white sm:text-7xl lg:text-9xl"
                style={{color: '#ffffff'}}
              >
                {tHome('dataRoom.heading')}
              </h2>
              <p
                className="mx-auto mt-8 max-w-xl text-base leading-[1.7] !text-white/80 md:text-lg"
                style={{color: 'rgba(255,255,255,0.8)'}}
              >
                {tHome('dataRoom.body')}
              </p>
            </div>
            {DATA_ROOM_CARDS_ENABLED && (
              <ul className="mt-8 grid border-t border-white/15 md:mt-10 md:grid-cols-3 md:border-t-0">
                {(['plans', 'returns', 'details'] as const).map((item) => (
                  <li
                    key={item}
                    className="flex gap-5 border-b border-white/15 py-8 md:border-b-0 md:border-s md:px-8 md:py-2 md:first:border-s-0 md:first:ps-0"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.25"
                      className="mt-1 h-5 w-5 shrink-0 text-white/60"
                      aria-hidden="true"
                    >
                      <rect x="5" y="10.5" width="14" height="9.5" rx="1" />
                      <path d="M8 10.5V7.5a4 4 0 018 0v3" strokeLinecap="round" />
                    </svg>
                    <div>
                      <h3
                        className="font-display text-xl leading-[1.2] !text-white md:text-2xl"
                        style={{color: '#ffffff'}}
                      >
                        {tHome(`dataRoom.items.${item}.title`)}
                      </h3>
                      <p
                        className="mt-2 text-sm leading-[1.7] !text-white/75"
                        style={{color: 'rgba(255,255,255,0.75)'}}
                      >
                        {tHome(`dataRoom.items.${item}.body`)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-8 text-center md:mt-10">
              <span
                className="inline-flex h-[50px] items-center justify-center border border-white/35 px-6 text-[11px] uppercase tracking-[0.22em] !text-white/80 sm:px-10"
                style={{color: 'rgba(255,255,255,0.8)'}}
                data-ui-label
              >
                {tHome('dataRoom.login')}
              </span>
            </p>
          </Container>
        </Section>
      )}

      {/* 16. CONTACT — same composition as the original Let's Connect band:
       * full-bleed portrait left, dark form + details right. */}
      <section
        id="contact"
        aria-label={tHome('contact.ariaLabel')}
        className="grid scroll-mt-16 bg-[var(--bg-dark)] md:grid-cols-2"
      >
        <div className="relative min-h-[340px] md:min-h-[720px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={PORTRAITS.contact}
            alt={tHome('contact.imageAlt')}
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
        </div>

        <div className="flex items-center px-6 py-14 md:px-12 md:py-20 lg:px-20">
          <div className="w-full max-w-md">
            <h2 className="font-display">
              <span
                className="block text-sm uppercase tracking-[0.32em] !text-white/65"
                style={{color: 'rgba(255,255,255,0.65)'}}
                data-ui-label
              >
                {tHome('contact.eyebrow')}
              </span>
              <span
                className="mt-3 block text-3xl leading-[1.05] !text-white md:text-5xl lg:text-6xl"
                style={{color: '#ffffff'}}
              >
                {tHome('contact.heading')}
              </span>
            </h2>
            <p
              className="mt-6 max-w-sm text-sm leading-[1.7] !text-white/75 md:text-base"
              style={{color: 'rgba(255,255,255,0.75)'}}
            >
              {tHome('contact.body')}
            </p>

            <div className="mt-10">
              <ContactForm locale={locale} labels={formLabels} onDark />
            </div>

            <dl className="mt-10 grid gap-y-3 text-sm sm:grid-cols-2 sm:gap-x-8">
              <ContactDetail label={tHome('contact.email')}>
                <a href={`mailto:${LINKS.email}`} className="!text-white hover:underline" style={{color: '#ffffff'}}>
                  {LINKS.email}
                </a>
              </ContactDetail>
              <ContactDetail label={tHome('contact.whatsApp')}>
                <a href={LINKS.whatsapp} className="!text-white hover:underline" style={{color: '#ffffff'}}>
                  <bdi>{LINKS.whatsappDisplay}</bdi>
                </a>
              </ContactDetail>
              <ContactDetail label={tHome('contact.office')}>
                <span className="!text-white" style={{color: '#ffffff'}}>
                  {tHome('contact.officeValue')}
                </span>
              </ContactDetail>
            </dl>
          </div>
        </div>
      </section>
      {/* Last, not first: the layout styles `main > section:first-child#hero`. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html: safeJsonLd(jsonLd)}} />
    </>
  );
}

/* ───────────────────────── helpers ───────────────────────── */

function Stat({value, label, last = false}: {value: string; label: string; last?: boolean}) {
  return (
    <li
      className={cn(
        // Phone and tablet row: number over label, hairline on top of each cell.
        'flex flex-col items-start gap-2 border-t border-[var(--divider)] pt-4 md:gap-3 md:pt-5',
        'lg:flex-row lg:items-baseline lg:justify-between lg:gap-6 lg:border-t-0 lg:pt-0',
        !last && 'lg:border-b lg:pb-5'
      )}
    >
      <span className="font-display text-4xl leading-none text-[var(--text-title)] md:text-6xl">
        <bdi>{value}</bdi>
      </span>
      <span
        className="max-w-[14rem] text-start text-[10px] uppercase tracking-[0.12em] text-[var(--text-muted)] md:text-[11px] md:tracking-[0.22em] lg:text-end"
        data-ui-label
      >
        {label}
      </span>
    </li>
  );
}

async function FeaturedListingCards({
  locale,
  labels,
  emptyLabel
}: {
  locale: Locale;
  labels: ListingLabels;
  emptyLabel: string;
}) {
  // Dayan's own inventory from the Studio CRM; first five on the home page.
  const listings: StudioListingCard[] = await fetchAgentListings(DAYAN_AGENT, locale)
    .then((all) => all.slice(0, 5))
    .catch(() => []);
  if (listings.length === 0) {
    return (
      <p
        className="self-center text-sm leading-[1.7] !text-white/60 md:col-span-1 lg:col-span-2"
        style={{color: 'rgba(255,255,255,0.6)'}}
      >
        {emptyLabel}
      </p>
    );
  }
  return listings.map((listing) => (
    <Link key={listing.id} href={`/projects/${listing.id}`} aria-label={listing.title} className="block">
      <StudioListingCardView listing={listing} labels={labels} />
    </Link>
  ));
}

function ListingCardSkeletons({count}: {count: number}) {
  return Array.from({length: count}, (_, i) => (
    <div key={i} className="flex animate-pulse flex-col gap-5" aria-hidden="true">
      <div className="aspect-[7/5] w-full bg-white/5" />
      <div className="space-y-2">
        <div className="h-4 w-3/4 bg-white/10" />
        <div className="h-3 w-1/2 bg-white/5" />
      </div>
    </div>
  ));
}

type ListingLabels = {beds: string; baths: string; sqft: string; viewDetails: string};

/** Listing card: clean photo on top, structured caption below (address + specs | price + CTA). */
function StudioListingCardView({listing, labels}: {listing: StudioListingCard; labels: ListingLabels}) {
  return (
    <article className="group flex flex-col gap-5">
      <div className="relative aspect-[7/5] w-full overflow-hidden bg-white/5">
        {listing.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={listing.image}
            alt={listing.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          />
        ) : (
          <div className="absolute inset-0 bg-white/5" aria-hidden="true" />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-500 group-hover:bg-black/20"
        />
      </div>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-snug !text-white md:text-xl" style={{color: '#ffffff'}}>
            {listing.title}
          </p>
          <p
            className="mt-1 text-[11px] uppercase tracking-[0.18em] !text-white/65"
            style={{color: 'rgba(255,255,255,0.65)'}}
            data-ui-label
          >
            {listing.area}
            <span className="mx-1">·</span>
            {listing.emirate}
          </p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] !text-white/85" style={{color: 'rgba(255,255,255,0.85)'}}>
            {listing.bedrooms > 0 && (
              <span>
                <bdi>{listing.bedrooms}</bdi> {labels.beds}
              </span>
            )}
            {listing.bathrooms > 0 && (
              <span>
                <bdi>{listing.bathrooms}</bdi> {labels.baths}
              </span>
            )}
            {listing.sqft > 0 && (
              <span>
                <bdi>{listing.sqft.toLocaleString()}</bdi> {labels.sqft}
              </span>
            )}
          </p>
        </div>
        <div className="shrink-0 text-end">
          <p className="font-display text-lg leading-snug !text-white md:text-xl" style={{color: '#ffffff'}}>
            <bdi>{listing.priceFrom}</bdi>
          </p>
          <p
            className="mt-1 text-[10px] uppercase tracking-[0.22em] !text-white/65 transition-colors duration-200 group-hover:!text-white"
            style={{color: 'rgba(255,255,255,0.65)'}}
            data-ui-label
          >
            {labels.viewDetails}
          </p>
        </div>
      </div>
    </article>
  );
}

function ContactDetail({label, children}: {label: string; children: React.ReactNode}) {
  return (
    <div>
      <dt
        className="text-[10px] uppercase tracking-[0.22em] !text-white/55"
        style={{color: 'rgba(255,255,255,0.55)'}}
        data-ui-label
      >
        {label}
      </dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

function CredentialList({heading, items}: {heading: string; items: string[]}) {
  return (
    <MobileDisclosure
      uiLabel
      heading={heading}
      headingClassName="font-sans text-[11px] uppercase tracking-[0.22em] !text-white/55"
      buttonClassName="!text-white/75"
      className="border-b border-white/10 md:border-b-0"
      contentClassName="max-md:pb-4"
    >
      <ul className="divide-y divide-white/10 border-t border-white/10 md:mt-4">
        {items.map((item) => (
          <li key={item} className="py-3 text-sm leading-[1.7] text-white/80">
            {item}
          </li>
        ))}
      </ul>
    </MobileDisclosure>
  );
}

function PanelCard({
  href,
  external = false,
  eyebrow,
  title,
  body,
  cta,
  image,
  imagePosition = 'center',
  imageClassName,
  imageOverlayClassName
}: {
  href: string;
  external?: boolean;
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  image: string;
  imagePosition?: 'top' | 'center';
  /** Extra classes for the photo (crop, tone); applied after `imagePosition`. */
  imageClassName?: string;
  /** Optional extra tone layer between the photo and the shared gradient. */
  imageOverlayClassName?: string;
}) {
  return (
    <a
      href={href}
      {...(external ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
      className="group relative isolate block w-[85vw] shrink-0 snap-start overflow-hidden text-white aspect-[5/4] md:w-[60vw] md:aspect-[4/3] lg:w-auto lg:aspect-[5/4]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        loading="lazy"
        className={cn(
          'absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-[800ms] ease-out group-hover:scale-[1.06]',
          imagePosition === 'top' && 'object-top',
          imageClassName
        )}
      />
      {imageOverlayClassName && (
        <div aria-hidden="true" className={cn('absolute inset-0 -z-10', imageOverlayClassName)} />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/15 transition-opacity duration-500 group-hover:opacity-90"
      />
      <div className="absolute inset-0 flex flex-col justify-end p-8 md:p-10">
        <p
          className="text-[10px] uppercase tracking-[0.32em] !text-white/70"
          style={{color: 'rgba(255,255,255,0.7)'}}
          data-ui-label
        >
          {eyebrow}
        </p>
        <p className="mt-3 font-display text-2xl leading-[1.1] !text-white md:text-3xl" style={{color: '#ffffff'}}>
          {title}
        </p>
        <p className="mt-2 max-w-xs text-sm !text-white/80" style={{color: 'rgba(255,255,255,0.8)'}}>
          {body}
        </p>
        <span
          className="mt-6 inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] !text-white"
          style={{color: '#ffffff'}}
          data-ui-label
        >
          {cta}
          <span
            aria-hidden="true"
            className="transition-transform duration-300 group-hover:translate-x-2 rtl:scale-x-[-1]"
          >
            →
          </span>
        </span>
      </div>
    </a>
  );
}

/** One international asset: photo with tag chips on one side, dark details
 * panel on the other (location, title, copy, price block, 2×2 details,
 * enquiry link). Stacks photo-over-panel below `lg`. */
function InternationalPropertyCard({
  image,
  focus,
  alt,
  tags,
  locationChip,
  location,
  title,
  body,
  audience,
  priceLabel,
  price,
  detailsHeading,
  details,
  cta
}: {
  image: string;
  focus: string;
  alt: string;
  tags: string[];
  locationChip: string;
  location: string;
  title: string;
  body: string;
  audience: string;
  priceLabel: string;
  price: string;
  detailsHeading: string;
  details: {label: string; value: string}[];
  cta: string;
}) {
  const chip = 'px-3 py-1.5 text-[10px] uppercase tracking-[0.22em]';
  return (
    <article className="grid h-full grid-rows-[auto_1fr] overflow-hidden lg:grid-cols-2 lg:grid-rows-1">
      <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[640px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={alt}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          style={{objectPosition: focus}}
        />
        <ul className="absolute start-4 top-4 flex flex-col items-start gap-2 md:start-6 md:top-6">
          {tags.map((tag, i) => (
            <li
              key={tag}
              className={cn(
                chip,
                i === 0 ? 'bg-white text-[var(--text-title)]' : 'bg-[var(--bg-dark)] !text-white'
              )}
              style={i === 0 ? undefined : {color: '#ffffff'}}
              data-ui-label
            >
              {tag}
            </li>
          ))}
        </ul>
        <span
          className={cn(chip, 'absolute bottom-4 end-4 bg-[var(--bg-dark)] !text-white md:bottom-6 md:end-6')}
          style={{color: '#ffffff'}}
          data-ui-label
        >
          {locationChip}
        </span>
      </div>
      <div className="flex flex-col justify-center bg-[var(--bg-dark)] p-6 md:p-12 lg:p-14">
        <p
          className="text-[11px] uppercase tracking-[0.28em] !text-white/60"
          style={{color: 'rgba(255,255,255,0.6)'}}
          data-ui-label
        >
          {location}
        </p>
        <h3
          className="mt-4 font-display text-2xl leading-[1.1] !text-white sm:text-3xl md:text-4xl"
          style={{color: '#ffffff'}}
        >
          {title}
        </h3>
        <p
          className="mt-4 max-w-xl text-sm leading-[1.7] !text-white/80 md:mt-5 md:text-base"
          style={{color: 'rgba(255,255,255,0.8)'}}
        >
          {body}
        </p>
        <div className="mt-6 border-t border-white/15 pt-6 md:mt-8 md:pt-8">
          <p
            className="text-[10px] uppercase tracking-[0.28em] !text-white/55"
            style={{color: 'rgba(255,255,255,0.55)'}}
            data-ui-label
          >
            {priceLabel}
          </p>
          <p className="mt-2 font-display text-2xl !text-white sm:text-3xl md:text-4xl" style={{color: '#ffffff'}}>
            {price}
          </p>
        </div>
        {/* Details + audience fold behind a disclosure on phones. The heading
         * is a <p>, not an <h*>: the unlayered global h1–h6 rule would force
         * the display face and tight tracking over these utilities. */}
        <MobileDisclosure
          as="p"
          uiLabel
          heading={detailsHeading}
          headingClassName="text-[10px] uppercase tracking-[0.28em] !text-white/55"
          className="mt-6 border-white/15 max-md:border-y md:mt-8"
          contentClassName="max-md:pb-6"
        >
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 md:mt-4">
            {details.map((detail) => (
              <div key={detail.label} className="flex gap-3">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-1 h-3.5 w-3.5 shrink-0 text-white/70"
                  aria-hidden="true"
                >
                  <path d="M5 12l5 5L20 7" />
                </svg>
                <div>
                  <dt
                    className="text-[11px] uppercase tracking-[0.18em] !text-white/55"
                    style={{color: 'rgba(255,255,255,0.55)'}}
                    data-ui-label
                  >
                    {detail.label}
                  </dt>
                  <dd className="mt-1 text-sm !text-white/90" style={{color: 'rgba(255,255,255,0.9)'}}>
                    <bdi>{detail.value}</bdi>
                  </dd>
                </div>
              </div>
            ))}
          </dl>
          <p
            className="mt-6 max-w-xl font-display text-lg italic leading-[1.5] !text-white/75 md:mt-8"
            style={{color: 'rgba(255,255,255,0.75)'}}
          >
            {audience}
          </p>
        </MobileDisclosure>
        <a
          href="#contact"
          className="relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] mt-6 md:mt-8 inline-flex w-fit items-center gap-2 border-b border-white/40 pb-1 text-[11px] uppercase tracking-[0.22em] !text-white transition-colors hover:border-white"
          style={{color: '#ffffff'}}
          data-ui-label
        >
          {cta}
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-3.5 w-3.5 rtl:scale-x-[-1]"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </a>
      </div>
    </article>
  );
}

/** Monochrome star row; the rating is announced once via `label`. */
/** Trustpilot-style star tiles — five squares with a white star each. Filled
 * tiles use Trustpilot's green (the palette's one chromatic exception, see
 * globals.css); empty ones the divider grey. */
function StarTiles({rating, label, size = 'md'}: {rating: number; label: string; size?: 'sm' | 'md'}) {
  return (
    <div className="flex gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={cn(
            'flex items-center justify-center',
            size === 'sm' ? 'h-4 w-4' : 'h-5 w-5',
            n <= rating ? 'bg-[var(--trustpilot-green)]' : 'bg-[var(--divider)]'
          )}
        >
          <svg viewBox="0 0 24 24" className="h-[70%] w-[70%] fill-white" aria-hidden="true">
            <path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
          </svg>
        </span>
      ))}
    </div>
  );
}

/** The profile page's summary box: TrustScore, band word, star tiles and
 * review count on the left; a 5→1-star bar chart on the right. */
function TrustScoreBox({
  score,
  scoreLabel,
  band,
  starsLabel,
  total,
  rows,
  href,
  linkLabel
}: {
  score: number;
  scoreLabel: string;
  band: string;
  starsLabel: string;
  total: string;
  rows: ReadonlyArray<{stars: number; label: string; share: number}>;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="border border-[var(--divider)] bg-[var(--bg)] p-6 lg:w-[400px]">
      <div className="flex items-center gap-6">
        <div className="shrink-0">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]" data-ui-label>
            {scoreLabel}
          </p>
          <p className="mt-1 font-display text-5xl leading-none text-[var(--text-title)]">
            <bdi>{score.toFixed(1)}</bdi>
          </p>
          <p className="mt-1 text-sm text-[var(--text-body)]">{band}</p>
          <div className="mt-2">
            <StarTiles rating={Math.round(score)} label={starsLabel} size="sm" />
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)]">{total}</p>
        </div>
        <dl className="flex-1 space-y-2">
          {rows.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
              <dt className="w-10 shrink-0">
                <bdi>{row.label}</bdi>
              </dt>
              <dd className="h-2 flex-1 bg-[var(--divider)]">
                <div
                  className="h-full bg-[var(--trustpilot-green)]"
                  style={{width: `${Math.round(row.share * 100)}%`}}
                />
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 flex items-center justify-between gap-4 border-t border-[var(--divider)] pt-4 text-[11px] uppercase tracking-[0.22em] text-[var(--text-title)] transition-colors hover:text-[var(--text-muted)]"
        data-ui-label
      >
        {linkLabel}
        <span aria-hidden="true" className="rtl:scale-x-[-1]">
          ↗
        </span>
      </a>
    </div>
  );
}

/** Curated hero plus the six curated small tiles (Dayan's best reels). The
 * live feed only stands in when fewer than six are curated. Renders nothing
 * with no posts at all. */
async function LiveInstagramMosaic({locale}: {locale: Locale}) {
  const [hero, ...curated] = INSTAGRAM_POSTS;
  const needsLive = curated.length < 6;
  const [live, t] = await Promise.all([
    needsLive ? fetchLatestPosts(6) : Promise.resolve([]),
    getTranslations({locale, namespace: 'Home.instagram'})
  ]);
  const small = needsLive && live.length === 6 ? live : curated;
  const tiles = hero ? [hero, ...small] : small;
  return <InstagramMosaic tiles={tiles} labelFor={(n) => t('postLabel', {number: n})} />;
}

type VideoData = {
  id: string;
  title: string;
  published: string;
};

function formatLongDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  });
}

function FeaturedVideoHero({
  video,
  blurb,
  locale
}: {
  video: VideoData;
  blurb?: string;
  locale: string;
}) {
  return (
    <a
      href={`https://www.youtube.com/watch?v=${video.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group block"
      aria-label={`Watch on YouTube: ${video.title}`}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-white/5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
          alt={video.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black/15 transition-colors duration-300 group-hover:bg-black/5"
        />
        <PlayGlyph size="lg" />
      </div>
      <div className="mt-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-white/65" data-ui-label>
          <time dateTime={video.published}>{formatLongDate(video.published, locale)}</time>
        </p>
        <p className="mt-3 font-display text-2xl leading-snug text-white group-hover:underline md:text-3xl">
          {video.title}
        </p>
        {blurb && (
          <p className="mt-4 max-w-lg text-sm leading-[1.7] text-white/80 md:text-base">{blurb}</p>
        )}
      </div>
    </a>
  );
}

function StackedVideoCard({video, locale}: {video: VideoData; locale: string}) {
  return (
    <a
      href={`https://www.youtube.com/watch?v=${video.id}`}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-start gap-4"
      aria-label={`Watch on YouTube: ${video.title}`}
    >
      <div className="relative aspect-video w-32 shrink-0 overflow-hidden bg-white/5 md:w-40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
          alt={video.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black/15 transition-colors duration-300 group-hover:bg-black/0"
        />
        <PlayGlyph size="sm" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-base leading-snug text-white group-hover:underline md:text-lg">
          {video.title}
        </p>
        <p className="mt-2 text-[10px] uppercase tracking-[0.22em] text-white/65" data-ui-label>
          <time dateTime={video.published}>{formatLongDate(video.published, locale)}</time>
        </p>
      </div>
    </a>
  );
}
