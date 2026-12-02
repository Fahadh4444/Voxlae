"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { NICHE_SUGGESTIONS } from '@/data/profileOptions';

export const OTHER_CATEGORY = '__other__';
const options = [
  ...NICHE_SUGGESTIONS.map((value) => ({ value, label: value })),
  { value: OTHER_CATEGORY, label: 'Other — write your own' },
];

export default function ContentCategorySelect({ value, onChange, disabled, invalid }: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  invalid: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const matches = options.filter((option) => option.value === OTHER_CATEGORY || option.label.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = options.find((option) => option.value === value);
  const expanded = open && !disabled;

  useEffect(() => {
    if (expanded && activeIndex >= 0) {
      listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, expanded, query]);

  const showOptions = () => {
    setQuery('');
    setActiveIndex(options.findIndex((option) => option.value === value));
    setOpen(true);
  };

  const select = (next: string) => {
    onChange(next);
    setQuery('');
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!expanded) {
        showOptions();
        setActiveIndex(event.key === 'ArrowDown' ? 0 : options.length - 1);
      } else {
        setActiveIndex((index) => event.key === 'ArrowDown'
          ? (index + 1) % matches.length
          : (index <= 0 ? matches.length - 1 : index - 1));
      }
    } else if (event.key === 'Enter' && expanded) {
      event.preventDefault();
      if (activeIndex >= 0 && matches[activeIndex]) select(matches[activeIndex].value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div className={`creator-category${expanded ? ' creator-category--open' : ''}`}>
      <input type="hidden" name="category" value={value} />
      <div className="creator-onboarding__control">
        <svg className="creator-onboarding__field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>
        <input
          ref={inputRef}
          id="setup-category"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          required
          disabled={disabled}
          aria-expanded={expanded}
          aria-controls="setup-category-options"
          aria-autocomplete="list"
          aria-activedescendant={expanded && activeIndex >= 0 ? `setup-category-option-${activeIndex}` : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'setup-category-hint setup-error' : 'setup-category-hint'}
          value={expanded ? query : selected?.label || ''}
          placeholder={expanded ? 'Search categories…' : 'Choose your content category'}
          onFocus={showOptions}
          onClick={() => { if (!expanded) showOptions(); }}
          onBlur={() => setOpen(false)}
          onChange={(event) => { setQuery(event.target.value); setActiveIndex(0); setOpen(true); }}
          onKeyDown={handleKeyDown}
        />
        <button className="creator-category__toggle" type="button" tabIndex={-1} aria-label={expanded ? 'Close categories' : 'Show categories'} disabled={disabled} onMouseDown={(event) => event.preventDefault()} onClick={() => {
          if (expanded) setOpen(false);
          else { inputRef.current?.focus(); showOptions(); }
        }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg></button>
      </div>
      {expanded && <div className="creator-category__menu">
        <div className="creator-category__caption">{query.trim() ? 'MATCHING CATEGORIES' : 'CONTENT CATEGORIES'}<span>Choose one</span></div>
        {matches.length === 1 && <p className="creator-category__empty" role="status">No matching category. Add your own below.</p>}
        <ul id="setup-category-options" role="listbox" aria-label="Content categories" ref={listRef}>
          {matches.map((option, index) => <li
            key={option.value}
            id={`setup-category-option-${index}`}
            role="option"
            aria-selected={option.value === value}
            className={`creator-category__option${index === activeIndex ? ' is-active' : ''}${option.value === value ? ' is-selected' : ''}${option.value === OTHER_CATEGORY ? ' creator-category__other' : ''}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => select(option.value)}
          ><span>{option.label}</span>{option.value === value && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>}</li>)}
        </ul>
      </div>}
    </div>
  );
}
