/** Editorial workflow contracts for Ganjnameh.
 * These types describe data only; they do not connect to an AI provider or publish content.
 */

export const ARTICLE_STATUSES = [
  "draft",
  "research",
  "editorial_review",
  "approved",
  "published",
  "archived",
] as const;

export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];
export type WorkflowActor = "agent" | "human";

export interface EditorialSource {
  id: string;
  title: string;
  authors?: string[];
  publication?: string;
  publishedAt?: string;
  url: string;
  doi?: string;
  sourceType: "book" | "journal" | "primary_source" | "institutional" | "website" | "other";
  checkedAt: string;
  accessNotes?: string;
}

export interface ClaimEvidence {
  sourceId: string;
  locator?: string;
  evidenceText: string;
  evidenceKind: "quotation" | "paraphrase" | "data";
  uncertaintyNote?: string;
}

export interface EditorialClaim {
  id: string;
  text: string;
  evidence: ClaimEvidence[];
  verification: "unreviewed" | "supported" | "mixed" | "unsupported";
  verificationNote?: string;
}

export interface SeoMetadata {
  title: string;
  description: string;
  slug: string;
  headings: string[];
  internalLinks: string[];
  structuredDataType?: "Article" | "NewsArticle" | "Book";
}

export interface EditorialArticle {
  id: string;
  title: string;
  slug: string;
  status: ArticleStatus;
  body: string;
  claims: EditorialClaim[];
  sources: EditorialSource[];
  seo?: SeoMetadata;
  createdAt: string;
  updatedAt: string;
  lastReviewedAt?: string;
  humanApproval?: {
    approvedBy: string;
    approvedAt: string;
    revision: string;
  };
}

const allowedTransitions: Record<ArticleStatus, readonly ArticleStatus[]> = {
  draft: ["research"],
  research: ["draft", "editorial_review"],
  editorial_review: ["research", "draft", "approved"],
  approved: ["draft", "published"],
  published: ["archived"],
  archived: ["draft"],
};

/** Human-only transitions protect approval, public release, and archival decisions. */
const humanOnlyTransitions = new Set<ArticleStatus>([
  "approved",
  "published",
  "archived",
]);

export function canTransitionArticleStatus(
  current: ArticleStatus,
  next: ArticleStatus,
  actor: WorkflowActor,
): boolean {
  if (!allowedTransitions[current].includes(next)) return false;
  if (humanOnlyTransitions.has(next) && actor !== "human") return false;
  return true;
}

/** A public release must have a recorded human approval for the same revision. */
export function hasHumanApprovalForRevision(
  article: Pick<EditorialArticle, "humanApproval">,
  revision: string,
): boolean {
  return article.humanApproval?.revision === revision
    && article.humanApproval.approvedBy.trim().length > 0
    && article.humanApproval.approvedAt.trim().length > 0;
}
