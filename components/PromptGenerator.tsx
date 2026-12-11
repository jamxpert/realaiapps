"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import type { PromptField, PromptTemplate } from "@/lib/finder-validate";
import {
  type AnswerLanguage,
  answerLanguageLabels,
  answerLanguages,
  buildPrompt,
  initialValues,
  missingRequired,
  previewValues,
} from "@/lib/prompt-template";

// Values are kept only in this browser, never sent anywhere and never put in the URL.
const storageKey = (slug: string) => `realaiapps:prompt:${slug}`;
const languageKey = "realaiapps:prompt-language";

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage can be full or blocked (private mode). Remembering is only a convenience.
  }
}

function isLanguage(value: string | null): value is AnswerLanguage {
  return value !== null && (answerLanguages as readonly string[]).includes(value);
}

/** Copies text, with a fallback for browsers without the Clipboard API (or without HTTPS). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

/** `compact`: one column with no sticky preview, for <PromptTemplateBox> inside articles. */
export function PromptGenerator({ template, compact = false }: { template: PromptTemplate; compact?: boolean }) {
  const defaults = useMemo(() => initialValues(template.fields), [template.fields]);
  const [values, setValues] = useState<Record<string, string>>(defaults);
  const [language, setLanguage] = useState<AnswerLanguage>("en");
  const [loaded, setLoaded] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [triedCopy, setTriedCopy] = useState(false);
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const formId = useId();
  const fieldRefs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null>>({});

  // Load remembered values after the first render, so the server HTML and the first browser render match.
  useEffect(() => {
    const saved = readStorage(storageKey(template.slug));
    if (saved) {
      try {
        const parsed: unknown = JSON.parse(saved);
        if (typeof parsed === "object" && parsed !== null) {
          const next = { ...defaults };
          for (const field of template.fields) {
            const value: unknown = (parsed as Record<string, unknown>)[field.id];
            if (typeof value !== "string") continue;
            // A saved option that no longer exists falls back to the default.
            if (field.options && !field.options.includes(value)) continue;
            next[field.id] = value;
          }
          setValues(next);
        }
      } catch {
        writeStorage(storageKey(template.slug), null);
      }
    }
    const savedLanguage = readStorage(languageKey);
    if (isLanguage(savedLanguage)) setLanguage(savedLanguage);
    setLoaded(true);
  }, [defaults, template.fields, template.slug]);

  useEffect(() => {
    if (!loaded) return;
    const hasInput = template.fields.some((f) => (values[f.id] ?? "") !== (defaults[f.id] ?? ""));
    writeStorage(storageKey(template.slug), hasInput ? JSON.stringify(values) : null);
  }, [loaded, values, defaults, template.fields, template.slug]);

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const missing = missingRequired(template.fields, values);
  const ready = missing.length === 0;
  const preview = buildPrompt(template.template, previewValues(template.fields, values), language);

  function update(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
  }

  function chooseLanguage(next: AnswerLanguage) {
    setLanguage(next);
    writeStorage(languageKey, next);
  }

  async function copy() {
    if (!ready) {
      setTriedCopy(true);
      const first = missing[0];
      if (first) fieldRefs.current[first.id]?.focus();
      return;
    }
    const ok = await copyText(buildPrompt(template.template, values, language));
    setStatus(ok ? "copied" : "failed");
    if (ok) trackEvent({ name: "prompt_copied", params: { template: template.slug, language } });
  }

  function clear() {
    setValues(defaults);
    setTouched({});
    setTriedCopy(false);
    setStatus("idle");
    writeStorage(storageKey(template.slug), null);
  }

  const showError = (field: PromptField) =>
    field.required && (values[field.id] ?? "").trim() === "" && (triedCopy || touched[field.id] === true);

  return (
    <div className={compact ? "grid gap-6" : "grid gap-8 lg:grid-cols-2 lg:items-start"}>
      <form id={formId} onSubmit={(e) => e.preventDefault()} className="space-y-5" noValidate>
        {template.fields.map((field) => {
          const id = `${formId}-${field.id}`;
          const error = showError(field);
          const common = {
            id,
            required: field.required,
            "aria-invalid": error || undefined,
            "aria-describedby": error ? `${id}-error` : undefined,
            onBlur: () => setTouched((t) => ({ ...t, [field.id]: true })),
            className: `w-full rounded-xl border bg-surface px-4 text-base placeholder:text-muted focus:border-accent ${
              error ? "border-accent ring-2 ring-accent/30" : "border-line"
            }`,
          };
          return (
            <div key={field.id}>
              <label htmlFor={id} className="block font-semibold">
                {field.label}
                {field.required ? (
                  <span className="ml-1 text-accent" aria-hidden="true">
                    *
                  </span>
                ) : (
                  <span className="ml-1 text-sm font-normal text-muted">(optional)</span>
                )}
              </label>
              <div className="mt-2">
                {field.type === "textarea" ? (
                  <textarea
                    {...common}
                    ref={(el) => {
                      fieldRefs.current[field.id] = el;
                    }}
                    rows={3}
                    value={values[field.id] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(e) => update(field.id, e.target.value)}
                    className={`${common.className} min-h-24 py-3`}
                  />
                ) : field.type === "select" ? (
                  <select
                    {...common}
                    ref={(el) => {
                      fieldRefs.current[field.id] = el;
                    }}
                    value={values[field.id] ?? ""}
                    onChange={(e) => update(field.id, e.target.value)}
                    className={`${common.className} h-12`}
                  >
                    {(field.options ?? []).map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    {...common}
                    ref={(el) => {
                      fieldRefs.current[field.id] = el;
                    }}
                    type={field.type === "number" ? "number" : "text"}
                    inputMode={field.type === "number" ? "numeric" : undefined}
                    min={field.type === "number" ? 0 : undefined}
                    value={values[field.id] ?? ""}
                    placeholder={field.placeholder}
                    onChange={(e) => update(field.id, e.target.value)}
                    className={`${common.className} h-12`}
                  />
                )}
              </div>
              {error && (
                <p id={`${id}-error`} className="mt-1 text-sm font-semibold text-accent">
                  Please fill this in.
                </p>
              )}
            </div>
          );
        })}

        <fieldset>
          <legend className="font-semibold">
            Answer language
            <span className="block text-sm font-normal text-muted">The language you want the AI to answer in</span>
          </legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {answerLanguages.map((lang) => (
              <label
                key={lang}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold has-checked:border-accent has-checked:text-accent has-focus-visible:outline-2 has-focus-visible:outline-accent"
              >
                <input
                  type="radio"
                  name={`${formId}-language`}
                  value={lang}
                  checked={language === lang}
                  onChange={() => chooseLanguage(lang)}
                  className="size-4 accent-button"
                />
                {answerLanguageLabels[lang]}
              </label>
            ))}
          </div>
        </fieldset>

        <button
          type="button"
          onClick={clear}
          className="min-h-11 rounded-lg border border-line px-4 text-sm font-semibold hover:border-accent"
        >
          Clear the form
        </button>
      </form>

      <div className={compact ? "" : "lg:sticky lg:top-24"}>
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
            <h2 className="text-sm font-semibold text-muted">Your prompt</h2>
            <button
              type="button"
              onClick={copy}
              aria-disabled={!ready}
              className={`min-h-11 rounded-lg px-4 text-sm font-semibold text-white ${
                ready ? "bg-button hover:bg-button-hover" : "cursor-not-allowed bg-button opacity-50"
              }`}
            >
              {status === "copied" ? "Copied!" : "Copy prompt"}
            </button>
          </div>
          <pre
            tabIndex={0}
            aria-label="Prompt preview"
            className="max-h-[28rem] overflow-auto px-4 py-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words"
          >
            {preview}
          </pre>
        </div>
        <p aria-live="polite" className="mt-2 min-h-6 text-sm">
          {status === "copied"
            ? "Copied! Paste it into ChatGPT, Claude or Gemini."
            : status === "failed"
              ? "Couldn't copy. Select the text in the box and copy it."
              : !ready && triedCopy
                ? `Fill in first: ${missing.map((f) => f.label.replace(/[?:]$/, "")).join(", ")}.`
                : !ready
                  ? "Fill in the fields marked * to copy the prompt."
                  : ""}
        </p>
      </div>
    </div>
  );
}
