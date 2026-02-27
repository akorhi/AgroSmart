import { useEffect, useRef } from "react";
import { useAppLanguage } from "@/contexts/AppLanguageContext";

const originalText = new WeakMap<Text, string>();
const originalAttrs = new WeakMap<HTMLElement, { placeholder?: string; title?: string; ariaLabel?: string }>();
const cache = new Map<string, string>();

const isSkippableParent = (el: Element | null) => {
  if (!el) return true;
  const tag = el.tagName;
  return (
    tag === "SCRIPT" ||
    tag === "STYLE" ||
    tag === "NOSCRIPT" ||
    tag === "CODE" ||
    tag === "PRE" ||
    tag === "TEXTAREA"
  );
};

const collectTextNodes = (root: Node): Text[] => {
  const out: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current: Node | null = walker.nextNode();
  while (current) {
    const textNode = current as Text;
    const parent = textNode.parentElement;
    const value = textNode.nodeValue?.trim() || "";
    if (value.length > 1 && !isSkippableParent(parent) && !(parent instanceof HTMLSelectElement)) {
      out.push(textNode);
    }
    current = walker.nextNode();
  }
  return out;
};

const collectAttrElements = (root: ParentNode): HTMLElement[] => {
  const all = Array.from(root.querySelectorAll<HTMLElement>("input, button, textarea, [title], [aria-label]"));
  return all;
};

const translateText = async (text: string, targetLang: string): Promise<string> => {
  if (!text.trim() || targetLang === "en") return text;
  const key = `${targetLang}::${text}`;
  if (cache.has(key)) return cache.get(key)!;

  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    targetLang,
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const response = await fetch(url);
  if (!response.ok) return text;
  const data = await response.json();
  const translated = Array.isArray(data?.[0]) ? data[0].map((part: any[]) => part?.[0] || "").join("") : text;
  cache.set(key, translated || text);
  return translated || text;
};

const runWithConcurrency = async <T,>(items: T[], limit: number, fn: (item: T) => Promise<void>) => {
  const queue = [...items];
  const workers = Array.from({ length: Math.max(1, limit) }).map(async () => {
    while (queue.length) {
      const item = queue.shift();
      if (!item) break;
      await fn(item);
    }
  });
  await Promise.all(workers);
};

export const GlobalTranslate = () => {
  const { language } = useAppLanguage();
  const runIdRef = useRef(0);
  const isMutatingRef = useRef(false);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    let active = true;
    const myRunId = ++runIdRef.current;

    const translatePage = async () => {
      if (!active) return;
      const root = document.body;
      if (!root) return;

      isMutatingRef.current = true;
      try {
        const textNodes = collectTextNodes(root).slice(0, 1200);
        await runWithConcurrency(textNodes, 8, async (node) => {
          if (!active || myRunId !== runIdRef.current) return;
          const current = node.nodeValue || "";
          if (!originalText.has(node)) originalText.set(node, current);
          const source = originalText.get(node) || current;
          node.nodeValue = language === "en" ? source : await translateText(source, language);
        });

        const attrElements = collectAttrElements(root).slice(0, 600);
        await runWithConcurrency(attrElements, 8, async (el) => {
          if (!active || myRunId !== runIdRef.current) return;
          if (!originalAttrs.has(el)) {
            originalAttrs.set(el, {
              placeholder: el.getAttribute("placeholder") || undefined,
              title: el.getAttribute("title") || undefined,
              ariaLabel: el.getAttribute("aria-label") || undefined,
            });
          }
          const original = originalAttrs.get(el)!;
          if (language === "en") {
            if (original.placeholder !== undefined) el.setAttribute("placeholder", original.placeholder);
            if (original.title !== undefined) el.setAttribute("title", original.title);
            if (original.ariaLabel !== undefined) el.setAttribute("aria-label", original.ariaLabel);
            return;
          }
          if (original.placeholder) el.setAttribute("placeholder", await translateText(original.placeholder, language));
          if (original.title) el.setAttribute("title", await translateText(original.title, language));
          if (original.ariaLabel) el.setAttribute("aria-label", await translateText(original.ariaLabel, language));
        });
      } finally {
        isMutatingRef.current = false;
      }
    };

    const timer = window.setTimeout(() => {
      translatePage();
    }, 100);

    const observer = new MutationObserver(() => {
      if (isMutatingRef.current) return;
      window.setTimeout(() => {
        translatePage();
      }, 120);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      active = false;
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [language]);

  return null;
};
