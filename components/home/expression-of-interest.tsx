'use client';

import {useEffect, useId, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {useTranslations} from 'next-intl';
import {Turnstile} from '@/components/site/turnstile';
import {Select} from '@/components/ui/select';
import {submitLead} from '@/lib/leads/adapter';
import {CURRENT_CONSENT_VERSION} from '@/lib/leads/consent';
import {
  EOI_BUDGET_BANDS,
  EOI_PROJECT_IDS,
  EOI_PROJECT_NAMES,
  type EoiProjectId
} from '@/lib/leads/eoi';
import type {Locale} from '@/lib/i18n/routing';

type Stage = 'idle' | 'submitting' | 'success' | 'error';

/**
 * The hero's "Express interest" button and the pop-up it opens.
 *
 * Two steps: the visitor picks one of the projects (`EOI_PROJECT_IDS`),
 * then gives their details. The answers go through `submitLead` with
 * `source: 'expression-of-interest'`, so they pass the same bot check as
 * the contact form and land in the Lead Desk as a new lead, the chosen
 * project, residency, nationality and budget in its description.
 *
 * A native modal `<dialog>`: the browser keeps focus inside it, Escape
 * closes it, and focus goes back to the button afterwards. Closing it
 * mid-form keeps what was typed; closing it after a successful submission
 * starts the next visit from the project list.
 */
export function ExpressionOfInterest({
  locale,
  triggerClassName,
  triggerStyle
}: {
  locale: Locale;
  triggerClassName?: string;
  triggerStyle?: CSSProperties;
}) {
  const t = useTranslations('Eoi');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // A press that starts on the backdrop and ends there closes the pop-up;
  // one that starts inside (selecting text, say) and ends outside does not.
  const pressedBackdrop = useRef(false);
  const headingId = useId();

  const [project, setProject] = useState<EoiProjectId | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  // Bumped after a failed submit: a bot-check token only works once.
  const [attempt, setAttempt] = useState(0);

  const step = stage === 'success' ? 'done' : project ? 'form' : 'projects';

  // Each step announces itself: focus moves to its heading.
  useEffect(() => {
    if (dialogRef.current?.open) headingRef.current?.focus();
  }, [step]);

  function open() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    headingRef.current?.focus();
  }

  function close() {
    dialogRef.current?.close();
  }

  function onClosed() {
    if (stage === 'success') {
      setStage('idle');
      setProject(null);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (stage === 'submitting' || !project) return;
    setStage('submitting');

    const fd = new FormData(e.currentTarget);
    const result = await submitLead({
      source: 'expression-of-interest',
      project,
      name: String(fd.get('name') ?? ''),
      email: String(fd.get('email') ?? ''),
      phone: String(fd.get('phone') ?? ''),
      uaeResident: String(fd.get('uaeResident') ?? ''),
      nationality: String(fd.get('nationality') ?? ''),
      budgetBand: String(fd.get('budgetBand') ?? ''),
      consent: fd.get('consent') === 'on',
      consentVersion: CURRENT_CONSENT_VERSION,
      marketingOptIn: false,
      honeypot: String(fd.get('website') ?? ''),
      turnstileToken: String(fd.get('cf-turnstile-response') ?? ''),
      locale
    }).catch(() => ({ok: false as const}));
    if (!result.ok) setAttempt((n) => n + 1);
    setStage(result.ok ? 'success' : 'error');
  }

  const projectName = project ? EOI_PROJECT_NAMES[project] : '';
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className={triggerClassName}
        style={triggerStyle}
        data-ui-label
      >
        {t('trigger')}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        onClose={onClosed}
        onPointerDown={(e) => {
          pressedBackdrop.current = e.target === e.currentTarget;
        }}
        onClick={(e) => {
          if (pressedBackdrop.current && e.target === e.currentTarget) close();
          pressedBackdrop.current = false;
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto bg-[var(--bg)] p-0 text-start text-[var(--text-body)] backdrop:bg-black/70"
      >
        <div className="relative px-6 pb-10 pt-14 sm:px-10 sm:pb-12">
          <div className="absolute inset-x-3 top-3 flex items-center justify-between sm:inset-x-5">
            {step === 'form' ? (
              <button
                type="button"
                onClick={() => {
                  setProject(null);
                  setStage('idle');
                }}
                className="inline-flex h-10 items-center gap-2 px-3 text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)] transition-colors hover:text-[var(--text-title)]"
                data-ui-label
              >
                <span aria-hidden="true" className="inline-block rtl:scale-x-[-1]">
                  ←
                </span>
                {t('back')}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={close}
              aria-label={t('close')}
              className="inline-flex h-10 w-10 items-center justify-center text-[var(--text-title)] transition-colors hover:text-[var(--text-muted)]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path d="M5 5l14 14M19 5L5 19" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          <h2 ref={headingRef} id={headingId} tabIndex={-1} className="font-display focus:outline-none">
            <span
              className="block text-[11px] uppercase tracking-[0.32em] text-[var(--text-muted)]"
              data-ui-label
            >
              {t('title')}
            </span>
            <span className="mt-3 block text-3xl leading-[1.1] text-[var(--text-title)] md:text-4xl">
              {step === 'projects' ? t('chooseTitle') : step === 'form' ? projectName : t('successTitle')}
            </span>
          </h2>

          {step === 'projects' && (
            <>
              <p className="mt-4 text-sm leading-[1.7]">{t('chooseIntro')}</p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {EOI_PROJECT_IDS.map((id, i) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => setProject(id)}
                      className="group flex min-h-[84px] w-full items-end justify-between gap-4 border border-[var(--divider)] p-5 text-start sm:min-h-[104px] transition-colors hover:border-[var(--accent)] hover:bg-[var(--bg-dark)] focus-visible:border-[var(--accent)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
                    >
                      <span>
                        <span
                          aria-hidden="true"
                          className="block text-[11px] tracking-[0.22em] text-[var(--text-muted)] group-hover:text-white/60"
                          data-ui-label
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="mt-2 block font-display text-2xl leading-[1.15] text-[var(--text-title)] group-hover:text-white">
                          {EOI_PROJECT_NAMES[id]}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="inline-block pb-1 text-[var(--text-muted)] transition-transform group-hover:translate-x-1 group-hover:text-white rtl:scale-x-[-1] rtl:group-hover:-translate-x-1"
                      >
                        →
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {step === 'form' && (
            <>
              <p className="mt-4 text-sm leading-[1.7]">{t('formIntro', {project: projectName})}</p>
              <form onSubmit={onSubmit} className="mt-8 space-y-5">
                {/* Honeypot — sr-only for real users, irresistible for naive bots. */}
                <label className="sr-only" aria-hidden="true">
                  Website
                  <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                </label>

                <Field label={t('name')}>
                  <input
                    type="text"
                    name="name"
                    required
                    maxLength={120}
                    autoComplete="name"
                    placeholder={t('name')}
                    className={INPUT_CLS}
                  />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={t('email')}>
                    <input
                      type="email"
                      name="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                      placeholder={t('email')}
                      className={INPUT_CLS}
                    />
                  </Field>
                  <Field label={t('phone')}>
                    <input
                      type="tel"
                      name="phone"
                      required
                      inputMode="tel"
                      // Digits, spaces and + ( ) - . only; the server checks it again.
                      pattern="[0-9+\(\)\-.\s]{7,40}"
                      maxLength={40}
                      autoComplete="tel"
                      placeholder={t('phone')}
                      className={INPUT_CLS}
                    />
                  </Field>
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <fieldset>
                    {/* The label sits in a body-size line box, like the other fields' labels, so the row lines up. */}
                    <legend className="p-0">
                      <span className={LABEL_CLS} data-ui-label>
                        {t('uaeResident')}
                      </span>
                    </legend>
                    <div className="mt-1 flex h-[48px] items-center gap-8 border-b border-[var(--divider)]">
                      {(['yes', 'no'] as const).map((value) => (
                        <label key={value} className="flex cursor-pointer items-center gap-2 text-base">
                          <input
                            type="radio"
                            name="uaeResident"
                            value={value}
                            required
                            className="h-4 w-4 accent-[var(--accent)]"
                          />
                          {t(value)}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <Field label={t('nationality')}>
                    <input
                      type="text"
                      name="nationality"
                      required
                      maxLength={120}
                      placeholder={t('nationality')}
                      className={INPUT_CLS}
                    />
                  </Field>
                </div>
                <Select
                  name="budgetBand"
                  label={t('budget')}
                  labelClassName={LABEL_CLS}
                  placeholder={t('budgetPlaceholder')}
                  options={EOI_BUDGET_BANDS.map((band) => ({value: band, label: t(`budgets.${band}`)}))}
                  required
                  requiredMessage={t('budgetRequired')}
                />

                <label className="flex gap-2 text-xs text-[var(--text-body)]">
                  <input type="checkbox" name="consent" required className="accent-[var(--accent)]" />
                  <span>{t('consent')}</span>
                </label>

                {turnstileSiteKey ? (
                  <Turnstile
                    siteKey={turnstileSiteKey}
                    action="expression-of-interest"
                    theme="light"
                    resetKey={attempt}
                  />
                ) : null}

                {stage === 'error' && (
                  <p className="text-sm text-[var(--text-body)]" role="alert">
                    {t('error')}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={stage === 'submitting'}
                  className="inline-flex h-[50px] w-full items-center justify-center border border-[var(--accent)] bg-[var(--accent)] px-10 text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--text-on-dark)] transition-colors hover:bg-[var(--hover)] disabled:opacity-50 sm:w-auto"
                  data-ui-label
                >
                  {stage === 'submitting' ? '…' : t('submit')}
                </button>
              </form>
            </>
          )}

          {step === 'done' && (
            <>
              <p className="mt-4 text-sm leading-[1.7] md:text-base">
                {t('successBody', {project: projectName})}
              </p>
              <button
                type="button"
                onClick={close}
                className="mt-8 inline-flex h-[50px] items-center justify-center border border-[var(--accent)] bg-transparent px-10 text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--text-title)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--text-on-dark)]"
                data-ui-label
              >
                {t('done')}
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

const LABEL_CLS = 'text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)]';

const INPUT_CLS =
  'block h-[48px] w-full border-b border-[var(--divider)] bg-transparent px-0 text-base text-[var(--text-body)] focus:border-[var(--accent)] focus:outline-none';

function Field({label, children}: {label: string; children: ReactNode}) {
  return (
    <label className="block">
      <span className={LABEL_CLS} data-ui-label>
        {label}
      </span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
