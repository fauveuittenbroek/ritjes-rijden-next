"use client";

import { useEffect, useRef, useState } from "react";

type Suggestion = { id: string; label: string };

export function AddressAutocomplete({
  id,
  value,
  placeholder,
  initialSelected = false,
  onChange,
}: {
  id: string;
  value: string;
  placeholder?: string;
  initialSelected?: boolean;
  onChange: (value: string, selected: boolean) => void;
}) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [corrected, setCorrected] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const skipSearch = useRef(Boolean(initialSelected));
  const listId = `${id}-suggestions`;

  useEffect(() => {
    if (skipSearch.current) {
      skipSearch.current = false;
      return;
    }
    const query = value.trim();
    if (query.length < 3) {
      setSuggestions([]);
      setCorrected(null);
      setOpen(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/addresses/suggest?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error();
        const data = await response.json() as { suggestions?: Suggestion[]; corrected?: string | null };
        setSuggestions(data.suggestions ?? []);
        setCorrected(data.corrected ?? null);
        setActive(-1);
        setOpen(Boolean(data.suggestions?.length));
      } catch {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setCorrected(null);
          setOpen(false);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  function choose(index: number) {
    const suggestion = suggestions[index];
    if (!suggestion) return;
    skipSearch.current = true;
    onChange(suggestion.label, true);
    setSuggestions([]);
    setCorrected(null);
    setOpen(false);
    setActive(-1);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      if (!suggestions.length) return;
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      if (!suggestions.length) return;
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current <= 0 ? suggestions.length - 1 : current - 1));
    } else if (event.key === "Enter" && open && suggestions.length) {
      event.preventDefault();
      choose(active >= 0 ? active : 0);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="address-field">
      <input
        id={id}
        type="text"
        autoComplete="off"
        placeholder={placeholder}
        value={value}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        onChange={(event) => {
          onChange(event.target.value, false);
          setOpen(false);
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => { if (suggestions.length) setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {loading && <span className="address-loading" aria-hidden="true" />}
      {open && suggestions.length > 0 && (
        <ul className="address-suggestions" id={listId} role="listbox">
          {corrected && (
            <li className="address-corrected" role="presentation">
              Bedoelde je <strong>{corrected}</strong>? Suggesties voor die spelling:
            </li>
          )}
          {suggestions.map((suggestion, index) => (
            <li
              key={suggestion.id}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === active}
              className={index === active ? "active" : ""}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              {suggestion.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
