// Copy and limits the Help and feedback screen and its sections share.
import type { FeedbackCategory } from '@/lib/api';

/** Characters in a message or a note; matches backend/internal/feedback/validate.go. */
export const MAX_FEEDBACK_TEXT = 2000;

export const FEEDBACK_CATEGORY_KEY = {
  bug: 'feedback.categoryBug',
  idea: 'feedback.categoryIdea',
  account: 'feedback.categoryAccount',
  other: 'feedback.categoryOther',
} as const satisfies Record<FeedbackCategory, string>;
