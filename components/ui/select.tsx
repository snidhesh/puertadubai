'use client';

import {useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent} from 'react';
import {cn} from '@/lib/utils';

export type SelectOption = {value: string; label: string};

/**
 * A dropdown in the site's own style, in place of the browser's menu: an
 * underlined field like the text inputs, opening a plain white list with
 * the current choice ticked.
 *
 * Works like a native select from the keyboard (the ARIA "select-only
 * combobox" pattern): arrows, Home/End, Enter or Space to choose, Escape to
 * close, and typing a letter jumps to the next option starting with it.
 * Focus stays on the field while the list is open.
 *
 * Takes part in its form like any field: the value is posted under `name`,
 * and when `required` and empty the form will not submit and the field shows
 * `requiredMessage` under it, in the design's style rather than a browser
 * bubble. Escape closes the list, not a pop-up the field sits in.
 *
 * The list opens upwards when there is no room below inside the box that
 * clips it (e.g. a scrolling pop-up).
 */
export function Select({
  name,
  label,
  options,
  placeholder,
  required = false,
  requiredMessage,
  labelClassName
}: {
  name: string;
  label: string;
  options: readonly SelectOption[];
  placeholder: string;
  required?: boolean;
  requiredMessage?: string;
  labelClassName?: string;
}) {
  const id = useId();
  const labelId = `${id}-label`;
  const listId = `${id}-list`;
  const errorId = `${id}-error`;
  const optionId = (index: number) => `${id}-option-${index}`;

  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [upward, setUpward] = useState(false);
  const [missing, setMissing] = useState(false);

  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const last = options.length - 1;

  function openList(index = Math.max(selectedIndex, 0)) {
    setActive(index);
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option) return;
    setValue(option.value);
    setMissing(false);
    setOpen(false);
    buttonRef.current?.focus();
  }

  // Before paint: flip the list upwards if it would be cut off below.
  useLayoutEffect(() => {
    const button = buttonRef.current;
    const list = listRef.current;
    if (!open || !button || !list) return;
    const {top, bottom} = visibleBox(button);
    const rect = button.getBoundingClientRect();
    const needed = list.offsetHeight + 8;
    setUpward(bottom - rect.bottom < needed && rect.top - top > needed);
  }, [open]);

  // A press anywhere else closes the list (Safari does not focus a clicked
  // button, so losing focus alone is not enough).
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (open) setActive((i) => Math.min(i + 1, last));
        else openList();
        return;
      case 'ArrowUp':
        event.preventDefault();
        if (open) setActive((i) => Math.max(i - 1, 0));
        else openList();
        return;
      case 'Home':
        if (!open) return;
        event.preventDefault();
        setActive(0);
        return;
      case 'End':
        if (!open) return;
        event.preventDefault();
        setActive(last);
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) choose(active);
        else openList();
        return;
      case 'Escape':
        if (!open) return;
        // Keeps the Escape from also closing a dialog around the field.
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        return;
      case 'Tab':
        setOpen(false);
        return;
    }
    // Type-ahead: a letter moves to the next option that starts with it.
    if (event.key.length === 1 && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const letter = event.key.toLocaleLowerCase();
      const from = open ? active : selectedIndex;
      for (let step = 1; step <= options.length; step += 1) {
        const index = (from + step + options.length) % options.length;
        if (options[index].label.toLocaleLowerCase().startsWith(letter)) {
          if (open) setActive(index);
          else openList(index);
          return;
        }
      }
    }
  }

  return (
    <div ref={rootRef}>
      <span
        id={labelId}
        className={labelClassName}
        onClick={() => buttonRef.current?.focus()}
        data-ui-label
      >
        {label}
      </span>
      <div className="relative mt-1">
        <button
          ref={buttonRef}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listId}
          aria-labelledby={labelId}
          aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
          aria-required={required || undefined}
          aria-invalid={missing || undefined}
          aria-describedby={missing ? errorId : undefined}
          onClick={() => {
            if (open) {
              setOpen(false);
            } else {
              buttonRef.current?.focus();
              openList();
            }
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
          className={cn(
            'flex h-[48px] w-full cursor-pointer items-center justify-between gap-4 border-b bg-transparent px-0 text-start text-base transition-colors focus:border-[var(--accent)] focus:outline-none',
            open || missing ? 'border-[var(--accent)]' : 'border-[var(--divider)]',
            selected ? 'text-[var(--text-body)]' : 'text-[var(--text-muted)]'
          )}
        >
          <span className="truncate">{selected ? selected.label : placeholder}</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            className={cn(
              'h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200',
              open && 'rotate-180'
            )}
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          hidden={!open}
          // Keeps focus on the field while an option is pressed.
          onMouseDown={(event) => event.preventDefault()}
          className={cn(
            'absolute inset-x-0 z-10 border border-[var(--divider)] bg-[var(--bg)] py-2 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.22)]',
            upward ? 'bottom-full mb-2' : 'top-full mt-2'
          )}
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                onMouseMove={() => setActive(index)}
                onClick={() => choose(index)}
                className={cn(
                  'flex h-11 cursor-pointer items-center justify-between gap-4 px-4 text-base transition-colors',
                  index === active ? 'bg-[var(--bg-alt)] text-[var(--text-title)]' : 'text-[var(--text-body)]'
                )}
              >
                <span>{option.label}</span>
                {isSelected ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    className="h-4 w-4 shrink-0 text-[var(--text-title)]"
                    aria-hidden="true"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : null}
              </li>
            );
          })}
        </ul>

        {/* Carries the value into the form and its required check. Never
         * shown or focused: an empty required value marks the field above
         * instead of raising the browser's bubble here. */}
        <input
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          value={value}
          onChange={() => {}}
          required={required}
          onInvalid={(event) => {
            event.preventDefault();
            setMissing(true);
            const firstInvalid = event.currentTarget.form?.querySelector(
              'input:invalid, select:invalid, textarea:invalid'
            );
            if (firstInvalid === event.currentTarget) buttonRef.current?.focus();
          }}
          className="pointer-events-none absolute bottom-0 start-0 h-px w-px opacity-0"
        />
      </div>
      {missing && requiredMessage ? (
        <p id={errorId} className="mt-2 text-xs text-[var(--text-title)]">
          {requiredMessage}
        </p>
      ) : null}
    </div>
  );
}

/** The part of the viewport not clipped by a scrolling or clipping ancestor. */
function visibleBox(element: HTMLElement): {top: number; bottom: number} {
  let top = 0;
  let bottom = window.innerHeight;
  for (let node = element.parentElement; node; node = node.parentElement) {
    const overflow = getComputedStyle(node).overflowY;
    if (overflow === 'auto' || overflow === 'scroll' || overflow === 'hidden') {
      const rect = node.getBoundingClientRect();
      top = Math.max(top, rect.top);
      bottom = Math.min(bottom, rect.bottom);
    }
  }
  return {top, bottom};
}
