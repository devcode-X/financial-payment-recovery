export type DeclineReasonCode =
  | 'INSUFFICIENT_FUNDS'
  | 'CARD_EXPIRED'
  | 'INVALID_CVV'
  | 'CARD_BLOCKED'
  | 'MANDATE_REVOKED'
  | 'ISSUER_DOWN'
  | 'NETWORK_TIMEOUT'
  | 'LIMIT_EXCEEDED'
  | 'FRAUD_SUSPECTED'
  | 'BANK_DECLINED_GENERIC';

export type RecoveryStatus = 'RECOVERED' | 'IN PROGRESS' | 'HALTED';

export type DatasetPartition = 'all' | 'train' | 'holdout';

export type ViewMode = 'overview' | 'exceptions' | 'demo';

export type BestAction =
  | 'retry_now'
  | 'retry_scheduled'
  | 'nudge_update_method'
  | 'nudge_remandate'
  | 'escalate_human_review'
  | 'write_off';

export interface AuditTimelineEvent {
  timestamp: string;
  title: string;
  source: string;
  detail: string;
  payload?: Record<string, any>;
}

export interface RecoveryCase {
  record_id: string;
  customer_id: string;
  mandate_id: string;
  subscription_id: string;
  failure_timestamp: string;
  decline_reason_code: DeclineReasonCode;
  decline_explanation: string;
  subscription_amount_inr: number;
  tenure_months: number;
  past_successful_payments: number;
  past_failed_payments: number;
  retry_count_so_far: number;
  days_since_last_success: number;
  account_status: 'active' | 'dormant' | 'closed';
  split: 'train' | 'holdout';
  status: RecoveryStatus;
  
  // Ground truth evaluation metrics
  true_is_recoverable: boolean;
  true_best_action: BestAction | string;
  true_best_action_desc: string;
  true_recovery_probability: number;
  true_recovered_amount_inr: number;
  true_days_to_recovery: number | null;
  
  // Stage 1: Risk Detector predictions
  has_prediction: boolean;
  predicted_is_recoverable: boolean | null;
  predicted_recovery_probability: number | null;
  
  // Stage 2: Root-Cause Diagnoser predictions
  predicted_action: string | null;
  diagnoser_rationale: string | null;
  
  // Stage 3: Intervention Selector (Governed Policy Gate)
  final_action: string | null;
  override_rule_fired: 'none' | 'hard_stop_closed' | 'retry_ceiling' | 'low_confidence_guard' | string | null;
  cooldown_window: string | null;
  full_reasoning_chain: string | null;
  
  // Stage 4: Outcome Replay & Promise-to-Pay Tracker
  pipeline_outcome: 'recovered' | 'correctly stopped' | 'attempted, not recovered' | 'missed recovery due to governance override' | string | null;
  pipeline_recovered_amount: number | null;
  p2p_tracked: boolean;
  p2p_deadline: string | null;
  p2p_grace_period_days: number | null;
  p2p_promise_state: string | null;
  p2p_stopping_rule_fired: boolean | null;
  p2p_detail: string | null;
  
  // Multi-dimensional Exception Auditing
  is_exception: boolean;
  exception_type: 'RECOVERABILITY' | 'RECOMMENDED_ACTION' | 'BOTH' | 'INTENTIONAL_OVERRIDE' | 'NONE' | null;
  
  timeline: AuditTimelineEvent[];
  raw_payload: Record<string, any>;
}

export interface PartitionMetrics {
  totalCount: number;
  totalAtRisk: number;
  recoveredValue: number;
  recoveredCount: number;
  recoveryRateByValue: number;
  recoveryRateByCount: number;
  inProgressValue: number;
  inProgressCount: number;
  haltedValue: number;
  haltedCount: number;
  exceptionCount: number;
}

export interface HoldoutEvaluation {
  n_holdout_records: number;
  precision: number;
  recall: number;
  f1_score: number;
  roc_auc: number;
  confusion_matrix: {
    true_negative: number;
    false_positive: number;
    false_negative: number;
    true_positive: number;
  };
  false_positive_cost: {
    description: string;
    count: number;
  };
  false_negative_cost: {
    description: string;
    count: number;
    revenue_missed_inr: number;
  };
}

export interface DiagnoserCodeStats {
  total: number;
  correct: number;
  accuracy: number;
}

export interface DiagnoserEvaluation {
  n_holdout_records: number;
  overall_accuracy: number;
  train_overall_accuracy: number;
  generic_decline_evaluation: {
    holdout_correct: number;
    holdout_total: number;
    holdout_accuracy: number;
    holdout_gemini_api_calls: number;
    holdout_fallback_cases: number;
    train_correct: number;
    train_total: number;
    train_accuracy: number;
  };
  per_code_accuracy_holdout: Record<string, DiagnoserCodeStats>;
  per_code_accuracy_train: Record<string, DiagnoserCodeStats>;
  confusion_matrix?: Record<string, Record<string, number>>;
  total_fallback_count: number;
}

export interface GovernanceEvaluation {
  n_holdout_records: number;
  compliance_checks: {
    retry_ceiling_violations: number;
    closed_account_violations: number;
    low_confidence_guard_violations: number;
    all_compliance_checks_passed: boolean;
  };
  override_counts: {
    hard_stop_closed: number;
    retry_ceiling: number;
    low_confidence_guard: number;
    none_pass_through: number;
  };
}

export interface PipelineOutcomeSummary {
  batch_total: number;
  disclaimer: string;
  full_batch_350: {
    counts: {
      recovered: number;
      correctly_stopped: number;
      attempted_not_recovered: number;
      missed_recovery_due_to_governance_override: number;
      total: number;
    };
    values_inr: {
      recovered_value_inr: number;
      total_at_risk_inr: number;
    };
  };
  holdout_batch_100: {
    counts: {
      recovered: number;
      correctly_stopped: number;
      attempted_not_recovered: number;
      missed_recovery_due_to_governance_override: number;
      total: number;
    };
    values_inr: {
      recovered_value_inr: number;
      total_at_risk_inr: number;
    };
  };
  promise_to_pay_tracker: {
    total_tracked_cases: number;
    full_batch: {
      promises_kept: number;
      promises_broken: number;
      stopping_rules_fired: number;
      stopping_rule_violations: number;
    };
    holdout_batch: {
      tracked_cases: number;
      promises_kept: number;
      promises_broken: number;
      stopping_rules_fired: number;
      stopping_rule_violations: number;
    };
  };
}

export interface LiveDemoTrace {
  scenario: string;
  action: string;
  request_payload: Record<string, any>;
  response_status: number;
  response_body: Record<string, any>;
  technical_detail: string;
}
