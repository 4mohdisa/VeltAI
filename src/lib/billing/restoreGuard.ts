// The one Restore Purchases guard for Profile and Subscription. A second restore for the
// same session, from either screen or a second tap in the same frame, is refused while
// one runs: two StoreKit restores race, and the user could read "Subscription restored"
// then "No purchases to restore" for the same account. Keyed by session, so a restore
// still waiting on StoreKit for one account never blocks the next account's restore.
import { queueSession } from '@/lib/offline/queue';
import { ownerGuard } from '@/lib/ownerGuard';

export const oneRestoreAtATime = ownerGuard(queueSession);
