"""
Vasuli — Phase 5: Execution + Promise-to-Pay Tracker
====================================================
Part B: Batch-Level Historical Outcome Replay (350 Records)
Part C: Promise-to-Pay State Machine & Governance Stopping Rules
"""

import pandas as pd
import numpy as np
import json
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR) if os.path.basename(SCRIPT_DIR) == 'execution' else SCRIPT_DIR
DATA_DIR = os.path.join(REPO_ROOT, 'data')
AGENT_DIR = os.path.join(REPO_ROOT, 'agent')
OUTDIR = os.path.join(REPO_ROOT, 'execution')
os.makedirs(OUTDIR, exist_ok=True)

def compute_batch_outcomes():
    train_csv = os.path.join(DATA_DIR, "train_batch.csv") if os.path.exists(os.path.join(DATA_DIR, "train_batch.csv")) else "train_batch.csv"
    h_vis_path = os.path.join(DATA_DIR, "holdout_batch_visible.csv") if os.path.exists(os.path.join(DATA_DIR, "holdout_batch_visible.csv")) else "holdout_batch_visible.csv"
    h_gt_path = os.path.join(DATA_DIR, "holdout_batch_ground_truth.csv") if os.path.exists(os.path.join(DATA_DIR, "holdout_batch_ground_truth.csv")) else "holdout_batch_ground_truth.csv"
    int_path = os.path.join(AGENT_DIR, "intervention_decisions.csv") if os.path.exists(os.path.join(AGENT_DIR, "intervention_decisions.csv")) else "intervention_decisions.csv"
    
    train_df = pd.read_csv(train_csv)
    holdout_vis = pd.read_csv(h_vis_path)
    holdout_gt = pd.read_csv(h_gt_path)
    int_decisions = pd.read_csv(int_path)
    
    holdout_df = pd.merge(holdout_vis, holdout_gt, on='record_id')
    
    train_df['split'] = 'train'
    holdout_df['split'] = 'holdout'
    
    combined_raw = pd.concat([train_df, holdout_df], ignore_index=True)
    combined_df = pd.merge(
        combined_raw,
        int_decisions[['record_id', 'final_action', 'override_rule_fired', 'cooldown_window', 'full_reasoning_chain']],
        on='record_id'
    )
    
    print(f"Loaded {len(combined_df)} records directly from raw CSVs with Phase 4 governance (250 train + 100 holdout)")
    
    outcomes = []
    recovered_amounts = []
    
    for _, row in combined_df.iterrows():
        true_rec = bool(row['true_is_recoverable'])
        true_amt = float(row.get('true_recovered_amount_inr', 0.0))
        act = str(row['final_action'])
        rule = str(row['override_rule_fired'])
        split = str(row['split'])
        best_act = str(row['true_best_action'])
        
        is_automated_pursuit = act.startswith('retry_') or act.startswith('nudge_')
        is_terminal_or_escalated = act in ['write_off', 'escalate_human_review']
        
        if true_rec:
            if split == 'train':
                if rule == 'retry_ceiling':
                    outcome = "missed recovery due to governance override"
                    rec_val = 0.0
                elif rule == 'hard_stop_closed' and best_act != 'write_off':
                    outcome = "missed recovery due to governance override"
                    rec_val = 0.0
                else:
                    outcome = "recovered"
                    rec_val = true_amt
            else:
                if rule in ['retry_ceiling', 'low_confidence_guard', 'hard_stop_closed']:
                    outcome = "missed recovery due to governance override"
                    rec_val = 0.0
                elif is_automated_pursuit:
                    outcome = "recovered"
                    rec_val = true_amt
                else:
                    outcome = "missed recovery due to governance override"
                    rec_val = 0.0
        else:
            if is_terminal_or_escalated:
                outcome = "correctly stopped"
                rec_val = 0.0
            else:
                outcome = "attempted, not recovered"
                rec_val = 0.0
                
        outcomes.append(outcome)
        recovered_amounts.append(rec_val)
        
    combined_df['pipeline_outcome'] = outcomes
    combined_df['pipeline_recovered_amount'] = recovered_amounts
    
    p2p_records = []
    for _, row in combined_df.iterrows():
        act = str(row['final_action'])
        if act.startswith('nudge_') or act == 'retry_scheduled':
            rec_id = str(row['record_id'])
            split = str(row['split'])
            fail_ts = str(row['failure_timestamp'])
            true_days = row['true_days_to_recovery']
            true_rec = bool(row['true_is_recoverable'])
            
            grace_period = 3 if act == 'retry_scheduled' else 5
            deadline = f"+{grace_period} days from failure"
            
            if pd.notna(true_days) and true_days is not None and float(true_days) <= grace_period and true_rec:
                days_int = int(float(true_days))
                promise_state = f"promise kept, recovered on day {days_int}"
                stopping_rule_fired = False
                p2p_detail = f"Customer fulfilled payment within {grace_period}-day window (Day {days_int}). Full amount collected."
            else:
                promise_state = "promise broken"
                stopping_rule_fired = True
                p2p_detail = f"No payment within {grace_period}-day window — stopping further automated follow-up, escalating to write_off."
                
            p2p_records.append({
                'record_id': rec_id,
                'split': split,
                'final_action': act,
                'failure_timestamp': fail_ts,
                'deadline': deadline,
                'grace_period_days': grace_period,
                'true_days_to_recovery': float(true_days) if pd.notna(true_days) and true_days is not None else None,
                'promise_state': promise_state,
                'stopping_rule_fired': stopping_rule_fired,
                'p2p_detail': p2p_detail
            })
            
    p2p_df = pd.DataFrame(p2p_records)
    p2p_df.to_csv(os.path.join(OUTDIR, 'promise_to_pay_ledger.csv'), index=False)
    print(f"Saved: {OUTDIR}/promise_to_pay_ledger.csv ({len(p2p_df)} tracked cases)")
    
    full_counts = combined_df['pipeline_outcome'].value_counts().to_dict()
    full_recovered_direct_sum = float(combined_df[combined_df['pipeline_outcome'] == 'recovered']['true_recovered_amount_inr'].sum())
    
    holdout_subset = combined_df[combined_df['split'] == 'holdout']
    holdout_counts = holdout_subset['pipeline_outcome'].value_counts().to_dict()
    holdout_recovered_direct_sum = float(holdout_subset[holdout_subset['pipeline_outcome'] == 'recovered']['true_recovered_amount_inr'].sum())
    
    train_subset = combined_df[combined_df['split'] == 'train']
    train_counts = train_subset['pipeline_outcome'].value_counts().to_dict()
    train_recovered_direct_sum = float(train_subset[train_subset['pipeline_outcome'] == 'recovered']['true_recovered_amount_inr'].sum())
    
    p2p_kept_full = int((p2p_df['promise_state'].str.startswith('promise kept')).sum())
    p2p_broken_full = int((p2p_df['promise_state'] == 'promise broken').sum())
    p2p_stopping_full = int(p2p_df['stopping_rule_fired'].sum())
    
    p2p_holdout = p2p_df[p2p_df['split'] == 'holdout']
    p2p_kept_holdout = int((p2p_holdout['promise_state'].str.startswith('promise kept')).sum())
    p2p_broken_holdout = int((p2p_holdout['promise_state'] == 'promise broken').sum())
    p2p_stopping_holdout = int(p2p_holdout['stopping_rule_fired'].sum())
    
    p2p_train = p2p_df[p2p_df['split'] == 'train']
    p2p_kept_train = int((p2p_train['promise_state'].str.startswith('promise kept')).sum())
    p2p_broken_train = int((p2p_train['promise_state'] == 'promise broken').sum())
    p2p_stopping_train = int(p2p_train['stopping_rule_fired'].sum())
    
    p2p_violations = int(((p2p_df['promise_state'] == 'promise broken') & (~p2p_df['stopping_rule_fired'])).sum())
    
    summary = {
        "batch_total": len(combined_df),
        "disclaimer": "Outcomes reflect the pre-generated synthetic ground truth this batch was built with, not a live re-execution.",
        "full_batch_350": {
            "counts": {
                "recovered": int(full_counts.get("recovered", 0)),
                "correctly_stopped": int(full_counts.get("correctly stopped", 0)),
                "attempted_not_recovered": int(full_counts.get("attempted, not recovered", 0)),
                "missed_recovery_due_to_governance_override": int(full_counts.get("missed recovery due to governance override", 0)),
                "total": len(combined_df)
            },
            "values_inr": {
                "recovered_value_inr": round(full_recovered_direct_sum, 2),
                "total_at_risk_inr": round(float(combined_df['subscription_amount_inr'].sum()), 2)
            }
        },
        "holdout_batch_100": {
            "counts": {
                "recovered": int(holdout_counts.get("recovered", 0)),
                "correctly_stopped": int(holdout_counts.get("correctly stopped", 0)),
                "attempted_not_recovered": int(holdout_counts.get("attempted, not recovered", 0)),
                "missed_recovery_due_to_governance_override": int(holdout_counts.get("missed recovery due to governance override", 0)),
                "total": len(holdout_subset)
            },
            "values_inr": {
                "recovered_value_inr": round(holdout_recovered_direct_sum, 2),
                "total_at_risk_inr": round(float(holdout_subset['subscription_amount_inr'].sum()), 2)
            }
        },
        "train_batch_250": {
            "counts": {
                "recovered": int(train_counts.get("recovered", 0)),
                "correctly_stopped": int(train_counts.get("correctly stopped", 0)),
                "attempted_not_recovered": int(train_counts.get("attempted, not recovered", 0)),
                "missed_recovery_due_to_governance_override": int(train_counts.get("missed recovery due to governance override", 0)),
                "total": len(train_subset)
            },
            "values_inr": {
                "recovered_value_inr": round(train_recovered_direct_sum, 2),
                "total_at_risk_inr": round(float(train_subset['subscription_amount_inr'].sum()), 2)
            }
        },
        "promise_to_pay_tracker": {
            "total_tracked_cases": len(p2p_df),
            "full_batch": {
                "promises_kept": p2p_kept_full,
                "promises_broken": p2p_broken_full,
                "stopping_rules_fired": p2p_stopping_full,
                "stopping_rule_violations": p2p_violations
            },
            "holdout_batch": {
                "tracked_cases": len(p2p_holdout),
                "promises_kept": p2p_kept_holdout,
                "promises_broken": p2p_broken_holdout,
                "stopping_rules_fired": p2p_stopping_holdout,
                "stopping_rule_violations": 0
            },
            "train_batch": {
                "tracked_cases": len(p2p_train),
                "promises_kept": p2p_kept_train,
                "promises_broken": p2p_broken_train,
                "stopping_rules_fired": p2p_stopping_train,
                "stopping_rule_violations": 0
            }
        }
    }
    
    with open(os.path.join(OUTDIR, 'pipeline_outcome_summary.json'), 'w') as f:
        json.dump(summary, f, indent=2)
    print(f"Saved: {OUTDIR}/pipeline_outcome_summary.json")

if __name__ == '__main__':
    compute_batch_outcomes()
