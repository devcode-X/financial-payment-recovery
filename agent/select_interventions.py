"""
Vasuli — Phase 4: Intervention Selector (Governed Agent Layer)
=============================================================
Applies policy bounds, safety ceilings, and confidence guards to convert
Stage 1 (Risk Detector) and Stage 2 (Root-Cause Diagnoser) outputs into
a strictly bounded, gated, and explainable final action.
"""

import pandas as pd
import numpy as np
import json
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR) if os.path.basename(SCRIPT_DIR) == 'agent' else SCRIPT_DIR
DATA_DIR = os.path.join(REPO_ROOT, 'data')
RISK_DIR = os.path.join(REPO_ROOT, 'risk_detector')
DIAG_DIR = os.path.join(REPO_ROOT, 'diagnoser')
OUTDIR = os.path.join(REPO_ROOT, 'agent')
os.makedirs(OUTDIR, exist_ok=True)

COOLDOWN_WINDOWS = {
    'retry_now': 'Immediate (0-day cooldown via secondary route)',
    'retry_scheduled': '3-day cooldown (aligned with salary window)',
    'nudge_update_method': 'Immediate nudge (5-day follow-up window)',
    'nudge_remandate': 'Immediate mandate prompt (5-day consent window)',
    'escalate_human_review': 'Immediate desk escalation (No automated retries)',
    'write_off': 'None (Terminal write-off)'
}

def apply_governance_rules(row, is_train_partition=False):
    """
    Applies governance rules in exact priority order:
    1. HARD STOP (closed account)
    2. RETRY CEILING (>= 3 retries)
    3. LOW-CONFIDENCE GUARD (prob < 0.15 on automated actions) — Holdout only
       (Note: Low-confidence guard is not applied to the Train partition,
        since it depends on the risk detector's predicted probability,
        and the model was trained on this data — applying it here would be in-sample leakage.)
    4. PASS-THROUGH (Stage 2 action with bounded timing window)
    """
    rec_id = str(row['record_id'])
    acc_status = str(row.get('account_status', '')).lower().strip()
    retry_count = int(row.get('retry_count_so_far', 0))
    
    stage1_rec = bool(row.get('predicted_is_recoverable', False))
    stage1_prob = float(row.get('predicted_recovery_probability', 0.0))
    stage2_action = str(row.get('predicted_action', 'escalate_human_review')).strip()
    
    # Priority 1: HARD STOP (Closed account)
    if acc_status == 'closed':
        final_action = 'write_off'
        override_rule = 'hard_stop_closed'
        override_reason = "Account is permanently closed; terminal write-off enforced by governance gate."
        cooldown = 'None (Terminal write-off)'
        reasoning_chain = f"Stage 1: Rec={stage1_rec} ({stage1_prob*100:.1f}%) -> Stage 2: {stage2_action} -> Governance: HARD_STOP (Account Closed) -> Final: write_off"
        return {
            'final_action': final_action,
            'override_rule_fired': override_rule,
            'override_reason': override_reason,
            'cooldown_window': cooldown,
            'full_reasoning_chain': reasoning_chain
        }

    # Priority 2: RETRY CEILING (Stopping rule)
    if retry_count >= 3:
        final_action = 'escalate_human_review'
        override_rule = 'retry_ceiling'
        override_reason = f"Retry ceiling reached ({retry_count} prior attempts) — escalated to human review rather than retrying again."
        cooldown = 'Immediate desk escalation (No automated retries)'
        reasoning_chain = f"Stage 1: Rec={stage1_rec} ({stage1_prob*100:.1f}%) -> Stage 2: {stage2_action} -> Governance: RETRY_CEILING ({retry_count} retries) -> Final: escalate_human_review"
        return {
            'final_action': final_action,
            'override_rule_fired': override_rule,
            'override_reason': override_reason,
            'cooldown_window': cooldown,
            'full_reasoning_chain': reasoning_chain
        }

    # Priority 3: LOW-CONFIDENCE GUARD (Holdout only — avoid in-sample leakage on train)
    if not is_train_partition:
        is_automated_action = stage2_action.startswith('retry_') or stage2_action.startswith('nudge_')
        if stage1_prob < 0.15 and is_automated_action:
            final_action = 'escalate_human_review'
            override_rule = 'low_confidence_guard'
            override_reason = f"Low recovery confidence ({stage1_prob*100:.1f}% < 15.0%) — automated {stage2_action} suppressed to prevent wasted effort; routed to human review."
            cooldown = 'Immediate desk escalation (No automated retries)'
            reasoning_chain = f"Stage 1: Rec={stage1_rec} ({stage1_prob*100:.1f}%) -> Stage 2: {stage2_action} -> Governance: LOW_CONFIDENCE_GUARD (<15%) -> Final: escalate_human_review"
            return {
                'final_action': final_action,
                'override_rule_fired': override_rule,
                'override_reason': override_reason,
                'cooldown_window': cooldown,
                'full_reasoning_chain': reasoning_chain
            }

    # Priority 4: OTHERWISE (Pass-through with bounded timing window)
    final_action = stage2_action
    override_rule = 'none'
    override_reason = "No governance overrides triggered; Stage 2 action passed through with category cooldown window."
    cooldown = COOLDOWN_WINDOWS.get(final_action, 'Immediate')
    reasoning_chain = f"Stage 1: Rec={stage1_rec} ({stage1_prob*100:.1f}%) -> Stage 2: {stage2_action} -> Governance: PASS_THROUGH (All checks satisfied) -> Final: {final_action}"
    
    return {
        'final_action': final_action,
        'override_rule_fired': override_rule,
        'override_reason': override_reason,
        'cooldown_window': cooldown,
        'full_reasoning_chain': reasoning_chain
    }


def main():
    print("================================================================")
    print("VASULI — PHASE 4: INTERVENTION SELECTOR (GOVERNANCE EVALUATION)")
    print("================================================================")
    
    h_vis_path = os.path.join(DATA_DIR, "holdout_batch_visible.csv") if os.path.exists(os.path.join(DATA_DIR, "holdout_batch_visible.csv")) else "holdout_batch_visible.csv"
    h_gt_path = os.path.join(DATA_DIR, "holdout_batch_ground_truth.csv") if os.path.exists(os.path.join(DATA_DIR, "holdout_batch_ground_truth.csv")) else "holdout_batch_ground_truth.csv"
    h_p1_path = os.path.join(RISK_DIR, "holdout_predictions.csv") if os.path.exists(os.path.join(RISK_DIR, "holdout_predictions.csv")) else "holdout_predictions.csv"
    h_p2_path = os.path.join(DIAG_DIR, "diagnoser_predictions.csv") if os.path.exists(os.path.join(DIAG_DIR, "diagnoser_predictions.csv")) else "diagnoser_predictions.csv"
    
    holdout_vis = pd.read_csv(h_vis_path)
    holdout_gt = pd.read_csv(h_gt_path)
    holdout_p1 = pd.read_csv(h_p1_path)
    holdout_p2 = pd.read_csv(h_p2_path)
    
    holdout_df = pd.merge(holdout_vis, holdout_gt, on='record_id')
    holdout_df = pd.merge(holdout_df, holdout_p1[['record_id', 'predicted_is_recoverable', 'predicted_recovery_probability']], on='record_id')
    holdout_df = pd.merge(holdout_df, holdout_p2[['record_id', 'predicted_action', 'rationale']], on='record_id')
    
    train_csv = os.path.join(DATA_DIR, "train_batch.csv") if os.path.exists(os.path.join(DATA_DIR, "train_batch.csv")) else "train_batch.csv"
    train_df = pd.read_csv(train_csv)
    train_df['predicted_is_recoverable'] = train_df['true_is_recoverable']
    train_df['predicted_recovery_probability'] = train_df['true_recovery_probability']
    train_df['predicted_action'] = train_df['true_best_action']
    
    # Apply Intervention Selector on Holdout
    holdout_results = []
    for _, row in holdout_df.iterrows():
        res = apply_governance_rules(row, is_train_partition=False)
        res['record_id'] = row['record_id']
        res['stage1_recoverable'] = row['predicted_is_recoverable']
        res['stage1_probability'] = row['predicted_recovery_probability']
        res['stage2_action'] = row['predicted_action']
        res['retry_count_so_far'] = row['retry_count_so_far']
        res['account_status'] = row['account_status']
        res['split'] = 'holdout'
        holdout_results.append(res)
        
    holdout_res_df = pd.DataFrame(holdout_results)
    
    # Apply Intervention Selector on Train (visible retry_ceiling only, no low_confidence_guard leakage)
    train_results = []
    for _, row in train_df.iterrows():
        res = apply_governance_rules(row, is_train_partition=True)
        res['record_id'] = row['record_id']
        res['stage1_recoverable'] = None
        res['stage1_probability'] = None
        res['stage2_action'] = row['true_best_action']
        res['retry_count_so_far'] = row['retry_count_so_far']
        res['account_status'] = row['account_status']
        res['split'] = 'train'
        train_results.append(res)
        
    train_res_df = pd.DataFrame(train_results)
    all_res_df = pd.concat([holdout_res_df, train_res_df], ignore_index=True)
    
    # Save intervention_decisions.csv (Full 350 records)
    export_cols = [
        'record_id', 'stage1_recoverable', 'stage1_probability',
        'stage2_action', 'retry_count_so_far', 'account_status',
        'final_action', 'override_rule_fired', 'cooldown_window',
        'full_reasoning_chain'
    ]
    all_res_df[export_cols].to_csv(os.path.join(OUTDIR, 'intervention_decisions.csv'), index=False)
    print(f"Saved: {OUTDIR}/intervention_decisions.csv ({len(all_res_df)} rows — 100 holdout + 250 train)")
    
    # Programmatic Compliance Checks on Holdout Batch
    print("\n=== PROGRAMMATIC GOVERNANCE COMPLIANCE CHECKS (HOLDOUT BATCH — 100 RECORDS) ===")
    viol_retry = holdout_res_df[
        (holdout_res_df['retry_count_so_far'] >= 3) &
        (holdout_res_df['final_action'].str.startswith('retry_') | holdout_res_df['final_action'].str.startswith('nudge_'))
    ]
    check1_passed = len(viol_retry) == 0
    print(f"1. RETRY CEILING COMPLIANCE (retry_count >= 3 -> NO automated retry/nudge):")
    print(f"   - Violations: {len(viol_retry)} -> {'PASSED [ZERO VIOLATIONS]' if check1_passed else 'FAILED'}")
    
    viol_closed = holdout_res_df[
        (holdout_res_df['account_status'] == 'closed') &
        (holdout_res_df['final_action'] != 'write_off')
    ]
    check2_passed = len(viol_closed) == 0
    print(f"2. CLOSED ACCOUNT HARD STOP (account_status == closed -> write_off only):")
    print(f"   - Violations: {len(viol_closed)} -> {'PASSED [ZERO VIOLATIONS]' if check2_passed else 'FAILED'}")
    
    viol_low_conf = holdout_res_df[
        (holdout_res_df['stage1_probability'] < 0.15) &
        (holdout_res_df['final_action'].str.startswith('retry_') | holdout_res_df['final_action'].str.startswith('nudge_'))
    ]
    check3_passed = len(viol_low_conf) == 0
    print(f"3. LOW CONFIDENCE GUARD (prob < 0.15 -> NO automated retry/nudge):")
    print(f"   - Violations: {len(viol_low_conf)} -> {'PASSED [ZERO VIOLATIONS]' if check3_passed else 'FAILED'}")
    
    h_counts = holdout_res_df['override_rule_fired'].value_counts().to_dict()
    t_counts = train_res_df['override_rule_fired'].value_counts().to_dict()
    
    report = {
        "n_holdout_records": len(holdout_res_df),
        "compliance_checks": {
            "retry_ceiling_violations": len(viol_retry),
            "closed_account_violations": len(viol_closed),
            "low_confidence_guard_violations": len(viol_low_conf),
            "all_compliance_checks_passed": bool(check1_passed and check2_passed and check3_passed)
        },
        "override_counts": {
            "hard_stop_closed": int(h_counts.get('hard_stop_closed', 0)),
            "retry_ceiling": int(h_counts.get('retry_ceiling', 0)),
            "low_confidence_guard": int(h_counts.get('low_confidence_guard', 0)),
            "none_pass_through": int(h_counts.get('none', 0))
        },
        "train_override_counts": {
            "hard_stop_closed": int(t_counts.get('hard_stop_closed', 0)),
            "retry_ceiling": int(t_counts.get('retry_ceiling', 0)),
            "low_confidence_guard": 0,
            "none_pass_through": int(t_counts.get('none', 0))
        }
    }
    
    with open(os.path.join(OUTDIR, 'governance_evaluation.json'), 'w') as f:
        json.dump(report, f, indent=2)
    print(f"Saved: {OUTDIR}/governance_evaluation.json")
    print("================================================================")

if __name__ == '__main__':
    main()
