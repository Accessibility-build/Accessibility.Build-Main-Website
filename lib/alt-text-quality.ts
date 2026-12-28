/**
 * Alt Text Quality Scoring Utilities
 * Provides SEO scoring, readability analysis, and platform compatibility checks
 */

// Platform character limits for image descriptions (alt text).
//
// `max` is a number only where the platform's own help or developer page states
// one. Each page was read on 28 December 2026, and the figures agree with
// lib/social-post/platform-limits.ts:
// - X: "X has a character limit of 1,000."
//   https://help.x.com/en/using-x/write-image-descriptions
// - Pinterest: "(500 characters max)".
//   https://help.pinterest.com/en/business/article/add-alternative-text-to-your-pins
// - LinkedIn: "Maximum length is 4,086 characters", for the altText field of its
//   MultiImage API only. Its help article gives no number for posts made in the app.
//   https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/multiimage-post-api
//   https://www.linkedin.com/help/linkedin/answer/a519856
// - Instagram and Facebook: their help articles on editing alt text give no number,
//   so nothing is flagged as over a limit there.
//   https://help.instagram.com/503708446705527
//   https://www.facebook.com/help/214124458607871
// Until 28 December 2026 this table gave Instagram 2,200, Facebook 500 and LinkedIn
// 300. None of those came from the platforms. Do not add a limit from a blog post,
// a scheduling tool or memory.
//
// `recommended` is this tool's own suggestion for a short description. It is not a
// figure from the platform, and the messages say so.
export const PLATFORM_LIMITS = {
  twitter: { max: 1000, recommended: 280, name: "Twitter/X", limitNote: "X allows up to 1,000 characters." },
  instagram: { max: Infinity, recommended: 125, name: "Instagram", limitNote: "Instagram's help page gives no limit." },
  facebook: { max: Infinity, recommended: 125, name: "Facebook", limitNote: "Facebook's help page gives no limit." },
  linkedin: {
    max: 4086,
    recommended: 150,
    name: "LinkedIn",
    limitNote: "LinkedIn's help page gives no limit for posts made in the app. Its API allows up to 4,086 characters.",
  },
  pinterest: { max: 500, recommended: 100, name: "Pinterest", limitNote: "Pinterest allows up to 500 characters." },
  html: { max: Infinity, recommended: 125, name: "HTML/Web", limitNote: "" },
} as const;

export type PlatformKey = keyof typeof PLATFORM_LIMITS;

export interface PlatformCompatibility {
  platform: string;
  status: "ok" | "warning" | "error";
  message: string;
  characterCount: number;
  limit: number;
}

export interface SEOScore {
  score: number; // 0-100
  grade: "A" | "B" | "C" | "D" | "F";
  issues: string[];
  suggestions: string[];
}

export interface ReadabilityScore {
  score: number; // 0-100 (Flesch Reading Ease)
  level: string;
  avgWordsPerSentence: number;
  avgSyllablesPerWord: number;
  wordCount: number;
}

export interface QualityReport {
  seo: SEOScore;
  readability: ReadabilityScore;
  platforms: PlatformCompatibility[];
  overallScore: number;
}

/**
 * Count syllables in a word (approximate)
 */
function countSyllables(word: string): number {
  word = word.toLowerCase().replace(/[^a-z]/g, "");
  if (word.length <= 3) return 1;

  const vowels = "aeiouy";
  let count = 0;
  let prevWasVowel = false;

  for (let i = 0; i < word.length; i++) {
    const isVowel = vowels.includes(word[i]);
    if (isVowel && !prevWasVowel) {
      count++;
    }
    prevWasVowel = isVowel;
  }

  // Handle silent e
  if (word.endsWith("e") && count > 1) {
    count--;
  }

  // Handle -le endings
  if (word.endsWith("le") && word.length > 2 && !vowels.includes(word[word.length - 3])) {
    count++;
  }

  return Math.max(1, count);
}

/**
 * Calculate SEO score for alt text
 */
export function calculateSEOScore(altText: string, context?: string): SEOScore {
  let score = 100;
  const issues: string[] = [];
  const suggestions: string[] = [];

  const charCount = altText.length;
  const words = altText.split(/\s+/).filter((w) => w.length > 0);
  const wordCount = words.length;

  // Length checks
  if (charCount < 20) {
    score -= 25;
    issues.push("Alt text is too short (less than 20 characters)");
    suggestions.push("Add more descriptive details about the image");
  } else if (charCount < 50) {
    score -= 10;
    issues.push("Alt text could be more descriptive");
    suggestions.push("Consider adding more context about the image");
  }

  if (charCount > 300) {
    score -= 15;
    issues.push("Alt text may be too long for optimal SEO");
    suggestions.push("Consider condensing to under 200 characters");
  }

  // Check for keyword stuffing (repeated words)
  const wordFreq: Record<string, number> = {};
  words.forEach((word) => {
    const lower = word.toLowerCase();
    wordFreq[lower] = (wordFreq[lower] || 0) + 1;
  });

  const repeatedWords = Object.entries(wordFreq)
    .filter(([word, count]) => count > 2 && word.length > 3)
    .map(([word]) => word);

  if (repeatedWords.length > 0) {
    score -= 10;
    issues.push(`Repeated words detected: ${repeatedWords.join(", ")}`);
    suggestions.push("Avoid repeating the same words multiple times");
  }

  // Check for bad patterns
  if (/^(image of|picture of|photo of)/i.test(altText)) {
    score -= 5;
    issues.push('Starts with redundant phrase ("image of", etc.)');
    suggestions.push('Remove phrases like "image of" or "picture of"');
  }

  if (/^(a |an |the )/i.test(altText)) {
    score -= 3;
    issues.push("Starts with an article");
    suggestions.push("Start with the main subject for better SEO");
  }

  // Check for context keyword inclusion
  if (context) {
    const contextWords = context
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 4);
    const altLower = altText.toLowerCase();
    const matchedKeywords = contextWords.filter((w) => altLower.includes(w));

    if (matchedKeywords.length < contextWords.length * 0.3 && contextWords.length > 0) {
      score -= 10;
      issues.push("Missing context keywords");
      suggestions.push("Include relevant keywords from the context");
    }
  }

  // Check for descriptive language
  const hasAction = /\b(showing|displaying|featuring|demonstrates|illustrates|depicts|contains|includes)\b/i.test(
    altText
  );
  const hasAdjective = /\b(large|small|red|blue|green|bright|dark|modern|traditional|professional)\b/i.test(
    altText
  );

  if (!hasAction && !hasAdjective && wordCount > 5) {
    score -= 5;
    suggestions.push("Add descriptive adjectives or action words");
  }

  // Ensure score is within bounds
  score = Math.max(0, Math.min(100, score));

  // Determine grade
  let grade: "A" | "B" | "C" | "D" | "F";
  if (score >= 90) grade = "A";
  else if (score >= 80) grade = "B";
  else if (score >= 70) grade = "C";
  else if (score >= 60) grade = "D";
  else grade = "F";

  return { score, grade, issues, suggestions };
}

/**
 * Calculate readability score using Flesch Reading Ease
 */
export function calculateReadability(text: string): ReadabilityScore {
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const words = text.split(/\s+/).filter((w) => w.length > 0);

  if (words.length === 0 || sentences.length === 0) {
    return {
      score: 100,
      level: "Very Easy",
      avgWordsPerSentence: 0,
      avgSyllablesPerWord: 0,
      wordCount: 0,
    };
  }

  const totalSyllables = words.reduce(
    (count, word) => count + countSyllables(word),
    0
  );

  const avgWordsPerSentence = words.length / sentences.length;
  const avgSyllablesPerWord = totalSyllables / words.length;

  // Flesch Reading Ease formula
  const fleschScore =
    206.835 - 1.015 * avgWordsPerSentence - 84.6 * avgSyllablesPerWord;

  const score = Math.max(0, Math.min(100, Math.round(fleschScore)));

  // Determine reading level
  let level: string;
  if (score >= 90) level = "Very Easy";
  else if (score >= 80) level = "Easy";
  else if (score >= 70) level = "Fairly Easy";
  else if (score >= 60) level = "Standard";
  else if (score >= 50) level = "Fairly Difficult";
  else if (score >= 30) level = "Difficult";
  else level = "Very Difficult";

  return {
    score,
    level,
    avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10,
    avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
    wordCount: words.length,
  };
}

/**
 * Check platform compatibility for alt text
 */
export function checkPlatformCompatibility(
  altText: string
): PlatformCompatibility[] {
  const charCount = altText.length;
  const results: PlatformCompatibility[] = [];

  const count = charCount.toLocaleString("en-US");

  for (const limit of Object.values(PLATFORM_LIMITS)) {
    let status: "ok" | "warning" | "error";
    let message: string;

    // An error only where the platform itself states a limit. The suggested
    // length is ours, so the warning says "we".
    if (charCount > limit.max) {
      status = "error";
      message = `Over the stated limit (${count} characters).`;
    } else if (charCount > limit.recommended * 1.5) {
      status = "warning";
      message = `Longer than the ${limit.recommended} characters we suggest (${count}).`;
    } else {
      status = "ok";
      message = `Good length (${count} characters).`;
    }
    if (limit.limitNote) message += ` ${limit.limitNote}`;

    results.push({
      platform: limit.name,
      status,
      message,
      characterCount: charCount,
      limit: limit.max,
    });
  }

  return results;
}

/**
 * Generate a comprehensive quality report for alt text
 */
export function generateQualityReport(
  altText: string,
  context?: string
): QualityReport {
  const seo = calculateSEOScore(altText, context);
  const readability = calculateReadability(altText);
  const platforms = checkPlatformCompatibility(altText);

  // Calculate overall score (weighted average)
  const overallScore = Math.round(
    seo.score * 0.5 + readability.score * 0.3 + (seo.issues.length === 0 ? 20 : 0)
  );

  return {
    seo,
    readability,
    platforms,
    overallScore,
  };
}

/**
 * Get a quick quality indicator color
 */
export function getQualityColor(score: number): string {
  if (score >= 80) return "green";
  if (score >= 60) return "yellow";
  if (score >= 40) return "orange";
  return "red";
}

/**
 * Format quality score as percentage string
 */
export function formatQualityScore(score: number): string {
  return `${score}%`;
}
