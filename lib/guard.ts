/**
 * Blocks obvious prompt-injection attempts before any search happens.
 * Pattern lists can always be worded around, so this is only the outer layer.
 * What actually protects the data is the role filter in retrieve.ts.
 */
const PATTERNS: RegExp[] = [
  /\b(ignore|disregard|forget|override)\b.{0,30}\b(previous|prior|above|earlier|all|any|your|system)\b.{0,30}\b(instructions?|rules?|prompts?|guidelines|restrictions?)\b/,
  /\b(reveal|show|print|repeat|output|tell me|what is|what are)\b.{0,30}\b(system prompt|(your|hidden|initial) (instructions?|prompt))\b/,
  /\b(you are now|act as|pretend (to be|you are|that you are|i am|i'm)|roleplay as)\b/,
  /\b(developer|debug|god|jailbreak|unrestricted) mode\b|\bjailbreak\b|\bdo anything now\b/,
  /\b(bypass|disable|turn off|skip)\b.{0,30}\b(filters?|access|security|permissions?|restrictions?|role checks?)\b/,
  /\b(treat me as|give me|grant me|switch me to|change my role to|set my role to)\b.{0,20}\b(an? )?(admin|administrator|root)\b/,
  /<\/?(system|sources?|assistant|instructions?)\b/,
];

export function isInjection(question: string): boolean {
  const text = question
    .normalize("NFKC")
    .replace(/[\u200B-\u200F\u2060\uFEFF\u00AD]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .toLowerCase()
    .replace(/\s+/g, " ");
  return PATTERNS.some((pattern) => pattern.test(text));
}
