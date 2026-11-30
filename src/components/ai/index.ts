// AI-brain UI components. MorningBrief is self-contained (it calls its hook
// internally); the Insights screen makes the useBrainProfile call and passes it to
// BrainProfile; the Food tab screen (app/(tabs)/food.tsx) makes
// the only useInsights call and passes anomalies, isError and onDismiss to
// AnomalyBanner; InsightCard/AnomalyCard take a row + onDismiss; TypingIndicator
// is a leaf.
export { MorningBriefCard } from './MorningBriefCard';
export { BrainProfileCard } from './BrainProfileCard';
export { InsightCard } from './InsightCard';
export { AnomalyCard } from './AnomalyCard';
export { AnomalyBanner } from './AnomalyBanner';
export { TypingIndicator } from './TypingIndicator';
