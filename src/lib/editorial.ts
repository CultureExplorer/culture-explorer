export type EditorialPillar = "art" | "architecture" | "travel" | "literature" | "philosophy"

const RULES: { pillar: EditorialPillar; pattern: RegExp }[] = [
  { pillar: "architecture", pattern: /\b(architect\w*|cathedral|basilica|dome|temple|mosque|palace|building|gothic|baroque|museum building)\b/i },
  { pillar: "travel", pattern: /\b(travel|journey|city|cities|rome|florence|paris|kyoto|venice|walk|street|itinerar)\b/i },
  { pillar: "literature", pattern: /\b(book|read|novel|poem|psalm|dickens|austen|literature|homer|dante|essay|carol|persuasion)\b/i },
  { pillar: "philosophy", pattern: /\b(philosoph\w*|kant|pascal|hume|beauty|taste|ethics|virtue|soul|duty|judgment|think)\b/i },
  { pillar: "art", pattern: /\b(art|painting|sculpture|museum|artist|masterpiece|gallery|fresco|michelangelo|raphael)\b/i },
]

export function pillarsFor(text: string): EditorialPillar[] {
  const found = RULES.filter((rule) => rule.pattern.test(text)).map((rule) => rule.pillar)
  return found.length ? found : ["art"]
}
