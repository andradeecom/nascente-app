export type StudyGateSource = 'study_tab' | 'reader_verse_highlight' | 'reader_verse_bookmark' | 'reader_verse_note';

export type ProGateSource =
  | 'chapter_summary'
  | 'translation_picker'
  | 'study_tab'
  | 'plans_tab'
  | 'home_plans'
  | 'home_devotional'
  | 'reader_verse_highlight'
  | 'reader_verse_bookmark'
  | 'reader_verse_note'
  | 'reader_verse_explain'
  | 'reader_verse_prayer';

export type PlanCompletionSource = 'reader' | 'detail';

export type StudyItemType = 'highlight' | 'note' | 'bookmark';

export type OnboardingStep = 'language' | 'translation' | 'preferences' | 'account';

export type AnalyticsEventMap = {
  verse_share_opened: { source: 'reader' | 'verse_of_the_day'; book_id: number; chapter: number; verse_count: number };
  verse_share_preset_changed: { preset: 'forest' | 'sage' | 'mist' | 'paper' | 'parchment' | 'night' };
  verse_share_sheet_opened: {
    source: 'reader' | 'verse_of_the_day';
    preset: 'forest' | 'sage' | 'mist' | 'paper' | 'parchment' | 'night';
    verse_count: number;
  };
  verse_share_failed: {
    action: 'share';
    reason: 'capture_failed' | 'unavailable' | 'unknown';
  };
  onboarding_started: Record<string, never>;
  onboarding_step_completed: { step: OnboardingStep; step_index: number };
  onboarding_account_choice: { choice: 'register' | 'guest' };
  onboarding_completed: { entry: 'read' | 'plans' };

  study_account_gate_hit: { source: StudyGateSource };
  pro_gate_hit: { source: ProGateSource; requires_account: boolean };
  paywall_viewed: Record<string, never>;
  paywall_plan_selected: { cycle: string };
  purchase_started: { cycle: string; price?: number; currency?: string };
  purchase_completed: { cycle: string; price?: number; currency?: string };
  purchase_cancelled: { cycle: string };
  purchase_failed: { cycle: string; reason: string };
  purchase_restored: { had_entitlement: boolean };

  signed_up: { method: AuthMethod; needs_confirmation: boolean };
  signed_in: { method: AuthMethod };
  signed_out: Record<string, never>;
  account_deleted: Record<string, never>;

  chapter_read: { book_id: number; chapter: number; translation_id: string };
  translation_changed: { from: string; to: string; tier: string };
  reading_streak_reached: { days: number };

  highlight_created: { color: string; book_id: number; chapter: number; verse_count?: number };
  highlight_removed: { book_id: number; chapter: number; verse_count?: number };
  note_saved: { book_id: number; chapter: number; body_length: number; verse_count?: number };
  note_deleted: { book_id: number; chapter: number; verse_count?: number };
  bookmark_toggled: { enabled: boolean; book_id: number; chapter: number; verse_count?: number };
  study_item_opened: { type: StudyItemType };
  study_items_cleared: { type: StudyItemType; count: number };

  ai_tool_opened: { prompt_type: string; from_cache: boolean };
  ai_generate_requested: { prompt_type: string };
  ai_generate_succeeded: { prompt_type: string; from_cache: boolean };
  ai_generate_failed: { prompt_type: string; code: string };
  ai_plan_generated: { days: number; has_topic: boolean };
  ai_plan_saved: { days: number };

  plan_started: { plan_id: string; is_ai_generated: boolean; total_days: number };
  plan_limit_reached: { limit: number; tier: string };
  plan_day_completed: { plan_id: string; day: number; source: PlanCompletionSource };
  plan_finished: { plan_id: string; total_days: number };
  plan_archived: { plan_id: string };
};

export type AuthMethod = 'email' | 'google' | 'apple';

export type AnalyticsEvent = keyof AnalyticsEventMap;

export type AnalyticsSuperProperties = {
  is_pro: boolean;
  is_authenticated: boolean;
  app_locale: string;
  translation_id: string;
  theme: string;
};
