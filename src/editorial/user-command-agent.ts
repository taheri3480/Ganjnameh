/** Contract for the user-command execution agent.
 * This is a policy/model layer only; it does not invoke tools, mutate the site,
 * or connect to an AI provider.
 */
export type UserCommandKind =
  | "ui_update"
  | "article_create"
  | "article_edit"
  | "event_create"
  | "event_edit"
  | "feature_change";

export type CommandRisk = "low" | "medium" | "high";
export type CommandStatus =
  | "received"
  | "needs_clarification"
  | "planned"
  | "in_progress"
  | "implemented"
  | "blocked"
  | "ready_for_review";

export type ApprovalGate = "none" | "human_review" | "explicit_confirmation";

export interface UserCommandRequest {
  id: string;
  instruction: string;
  kind: UserCommandKind;
  submittedBy: string;
  submittedAt: string;
  targetPaths?: string[];
  acceptanceCriteria: string[];
}

export interface UserCommandPlan {
  requestId: string;
  summary: string;
  steps: string[];
  risk: CommandRisk;
  approvalGate: ApprovalGate;
  affectedPaths: string[];
  testPlan: string[];
}

export interface UserCommandExecution {
  requestId: string;
  status: CommandStatus;
  summary: string;
  changedPaths: string[];
  commitSha?: string;
  pullRequestUrl?: string;
  testResults: Array<{
    name: string;
    status: "passed" | "failed" | "pending" | "not_run";
    details?: string;
  }>;
  blockers?: string[];
}

/** User-requested site changes are reviewable branch/PR work, not direct main writes. */
export function requiredApprovalGate(kind: UserCommandKind, risk: CommandRisk): ApprovalGate {
  if (risk === "high") return "explicit_confirmation";
  if (kind === "article_create" || kind === "article_edit" || kind === "event_create" || kind === "event_edit") {
    return "human_review";
  }
  if (risk === "medium") return "human_review";
  return "none";
}

/** Only low/medium-risk commands with clear acceptance criteria proceed without clarification. */
export function mayProceedWithoutClarification(
  instruction: string,
  acceptanceCriteria: readonly string[],
  risk: CommandRisk,
): boolean {
  return instruction.trim().length > 0
    && acceptanceCriteria.some((criterion) => criterion.trim().length > 0)
    && risk !== "high";
}

/** Public publishing and destructive/security-sensitive operations are always out of scope. */
export function isForbiddenAgentAction(action: string): boolean {
  const normalized = action.trim().toLowerCase();
  return [
    "publish_publicly",
    "merge_pull_request",
    "delete_content",
    "delete_data",
    "change_security_settings",
    "enable_paid_service",
    "run_arbitrary_code",
  ].includes(normalized);
}
