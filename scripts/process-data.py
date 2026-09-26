import pandas as pd
import json
import os
import shutil

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR)
DATA_DIR = os.path.join(REPO_ROOT, 'data')
RISK_DIR = os.path.join(REPO_ROOT, 'risk_detector')
DIAG_DIR = os.path.join(REPO_ROOT, 'diagnoser')
AGENT_DIR = os.path.join(REPO_ROOT, 'agent')
EXEC_DIR = os.path.join(REPO_ROOT, 'execution')

def process_datasets():
    # Load raw files from structured directories
    train_df = pd.read_csv(os.path.join(DATA_DIR, 'train_batch.csv'))
    holdout_vis = pd.read_csv(os.path.join(DATA_DIR, 'holdout_batch_visible.csv'))
    holdout_gt = pd.read_csv(os.path.join(DATA_DIR, 'holdout_batch_ground_truth.csv'))
    holdout_pred = pd.read_csv(os.path.join(RISK_DIR, 'holdout_predictions.csv'))
    diagnoser_pred = pd.read_csv(os.path.join(DIAG_DIR, 'diagnoser_predictions.csv'))
    intervention_pred = pd.read_csv(os.path.join(AGENT_DIR, 'intervention_decisions.csv'))
    p2p_df = pd.read_csv(os.path.join(EXEC_DIR, 'promise_to_pay_ledger.csv'))
    
    # Load evaluation json files
    with open(os.path.join(RISK_DIR, 'holdout_evaluation.json'), 'r') as f:
        holdout_eval = json.load(f)
    with open(os.path.join(DIAG_DIR, 'diagnoser_evaluation.json'), 'r') as f:
        diagnoser_eval = json.load(f)
    with open(os.path.join(AGENT_DIR, 'governance_evaluation.json'), 'r') as f:
        governance_eval = json.load(f)
    with open(os.path.join(EXEC_DIR, 'pipeline_outcome_summary.json'), 'r') as f:
        pipeline_eval = json.load(f)
    
    demo_traces_path = os.path.join(EXEC_DIR, 'execution_demo', 'live_demo_traces.json')
    if os.path.exists(demo_traces_path):
        with open(demo_traces_path, 'r') as f:
            demo_traces = json.load(f)
    else:
        demo_traces = []
    
    # Join holdout datasets
    holdout_df = pd.merge(holdout_vis, holdout_gt, on='record_id')
    holdout_df = pd.merge(
        holdout_df,
        holdout_pred[['record_id', 'predicted_is_recoverable', 'predicted_recovery_probability', 'is_exception']],
        on='record_id'
    )
    holdout_df = pd.merge(
        holdout_df,
        diagnoser_pred[['record_id', 'predicted_action', 'is_correct', 'rationale']],
        on='record_id'
    )
    holdout_df = pd.merge(
        holdout_df,
        intervention_pred[['record_id', 'final_action', 'override_rule_fired', 'cooldown_window', 'full_reasoning_chain']],
        on='record_id'
    )
    
    # Also merge intervention_decisions on train_df
    train_df = pd.merge(
        train_df,
        intervention_pred[['record_id', 'final_action', 'override_rule_fired', 'cooldown_window', 'full_reasoning_chain']],
        on='record_id'
    )
    
    train_df['split'] = 'train'
    holdout_df['split'] = 'holdout'
    
    p2p_map = {}
    for _, row in p2p_df.iterrows():
        p2p_map[str(row['record_id'])] = {
            'deadline': str(row['deadline']),
            'grace_period_days': int(row['grace_period_days']),
            'promise_state': str(row['promise_state']),
            'stopping_rule_fired': bool(row['stopping_rule_fired']),
            'p2p_detail': str(row['p2p_detail'])
        }

    def map_train_status(row):
        is_rec = str(row['true_is_recoverable']).lower() == 'true'
        best_act = str(row['true_best_action']).lower()
        acc_st = str(row['account_status']).lower()
        if is_rec:
            return 'RECOVERED'
        elif best_act == 'write_off' or acc_st == 'closed':
            return 'HALTED'
        else:
            return 'IN PROGRESS'

    def map_holdout_status(row):
        pred_rec = str(row['predicted_is_recoverable']).lower() == 'true'
        best_act = str(row['true_best_action']).lower()
        acc_st = str(row['account_status']).lower()
        if pred_rec:
            return 'RECOVERED'
        elif best_act == 'write_off' or acc_st == 'closed':
            return 'HALTED'
        else:
            return 'IN PROGRESS'

    train_df['status'] = train_df.apply(map_train_status, axis=1)
    holdout_df['status'] = holdout_df.apply(map_holdout_status, axis=1)
    
    action_descriptions = {
        'retry_now': 'Immediate mandate re-presentation via secondary bank routing pipe.',
        'retry_scheduled': 'Scheduled mandate re-presentation aligned with customer salary credit window.',
        'nudge_update_method': 'Dispatched interactive Razorpay hosted checkout update link via SMS/WhatsApp.',
        'nudge_remandate': 'Issued fresh UPI Autopay / e-Mandate re-authorization authorization request.',
        'escalate_human_review': 'Escalated to human risk underwriting & fraud operations desk.',
        'write_off': 'Terminal write-off; account suspended and uncollectible.'
    }
    
    decline_explanations = {
        'INSUFFICIENT_FUNDS': 'Customer bank account balance below billing threshold at debit time.',
        'LIMIT_EXCEEDED': 'Mandate recurring transaction ceiling or daily debit cap exceeded.',
        'CARD_EXPIRED': 'Underlying payment card token passed expiration validity date.',
        'INVALID_CVV': 'Authentication failure on card renewal re-authorization.',
        'CARD_BLOCKED': 'Card reported lost, stolen, or blocked by cardholder issuing bank.',
        'MANDATE_REVOKED': 'NACH / UPI Autopay mandate canceled by customer via issuing bank app.',
        'ISSUER_DOWN': 'Core banking system (CBS) or NPCI gateway connectivity failure.',
        'NETWORK_TIMEOUT': 'Inter-bank switch latency timeout during 2-phase commit charge.',
        'FRAUD_SUSPECTED': 'Card/account flagged by issuing bank risk and fraud velocity scoring.',
        'BANK_DECLINED_GENERIC': 'Generic do-not-honor decline response code returned by issuing bank.'
    }

    records = []
    
    # Process Train records (Reference Mode + Governed Outcome Evaluation)
    for _, row in train_df.iterrows():
        rec_id = str(row['record_id'])
        cust_id = str(row['customer_id'])
        decline_code = str(row['decline_reason_code'])
        sub_amt = float(row['subscription_amount_inr'])
        is_rec = bool(str(row['true_is_recoverable']).lower() == 'true')
        best_act = str(row['true_best_action'])
        rec_prob = float(row['true_recovery_probability'])
        rec_amt = float(row['true_recovered_amount_inr'])
        days_to_rec = float(row['true_days_to_recovery']) if pd.notna(row['true_days_to_recovery']) else None
        fail_ts = str(row['failure_timestamp'])
        status = row['status']
        
        final_act = str(row['final_action'])
        override_rule = str(row['override_rule_fired'])
        cooldown = str(row['cooldown_window'])
        reasoning_chain = str(row['full_reasoning_chain'])
        
        is_automated_pursuit = final_act.startswith('retry_') or final_act.startswith('nudge_')
        if is_rec:
            if override_rule == 'retry_ceiling':
                pipeline_outcome = 'missed recovery due to governance override'
                pipe_rec_amt = 0.0
            elif override_rule == 'hard_stop_closed' and best_act != 'write_off':
                pipeline_outcome = 'missed recovery due to governance override'
                pipe_rec_amt = 0.0
            else:
                pipeline_outcome = 'recovered'
                pipe_rec_amt = rec_amt
        else:
            if final_act in ['write_off', 'escalate_human_review']:
                pipeline_outcome = 'correctly stopped'
                pipe_rec_amt = 0.0
            else:
                pipeline_outcome = 'attempted, not recovered'
                pipe_rec_amt = 0.0
                
        p2p_info = p2p_map.get(rec_id)
        
        timeline = [
            {
                'timestamp': fail_ts,
                'title': 'Webhook Received: subscription.charged.failed',
                'source': 'WEBHOOK',
                'detail': f'Razorpay Test Mode gateway reported failure: {decline_code}. Amount: INR {sub_amt:,.2f}.',
                'payload': {
                    'event': 'subscription.charged.failed',
                    'record_id': rec_id,
                    'customer_id': cust_id,
                    'decline_code': decline_code
                }
            },
            {
                'timestamp': fail_ts,
                'title': 'Ground Truth Benchmark Logged (Reference Mode)',
                'source': 'GROUND_TRUTH',
                'detail': f'Optimal action: {best_act}. True probability: {rec_prob*100:.1f}%. Recoverable: {is_rec}.',
                'payload': {
                    'true_best_action': best_act,
                    'true_recovery_probability': rec_prob,
                    'true_is_recoverable': is_rec,
                    'true_recovered_amount_inr': rec_amt
                }
            }
        ]

        records.append({
            'record_id': rec_id,
            'customer_id': cust_id,
            'mandate_id': f'mnd_{rec_id[-6:]}',
            'subscription_id': f'sub_{cust_id[-6:]}',
            'failure_timestamp': fail_ts,
            'decline_reason_code': decline_code,
            'decline_explanation': decline_explanations.get(decline_code, 'Gateway decline.'),
            'subscription_amount_inr': sub_amt,
            'tenure_months': int(row['tenure_months']),
            'past_successful_payments': int(row['past_successful_payments']),
            'past_failed_payments': int(row['past_failed_payments']),
            'retry_count_so_far': int(row['retry_count_so_far']),
            'days_since_last_success': int(row['days_since_last_success']),
            'account_status': str(row['account_status']),
            'split': 'train',
            'status': status,
            'true_is_recoverable': is_rec,
            'true_best_action': best_act,
            'true_best_action_desc': action_descriptions.get(best_act, best_act),
            'true_recovery_probability': rec_prob,
            'true_recovered_amount_inr': rec_amt,
            'true_days_to_recovery': days_to_rec,
            'has_prediction': False,
            'predicted_is_recoverable': None,
            'predicted_recovery_probability': None,
            'predicted_action': None,
            'diagnoser_rationale': None,
            'final_action': final_act,
            'override_rule_fired': override_rule,
            'cooldown_window': cooldown,
            'full_reasoning_chain': reasoning_chain,
            'pipeline_outcome': pipeline_outcome,
            'pipeline_recovered_amount': pipe_rec_amt,
            'p2p_tracked': bool(p2p_info is not None),
            'p2p_deadline': p2p_info['deadline'] if p2p_info else None,
            'p2p_grace_period_days': p2p_info['grace_period_days'] if p2p_info else None,
            'p2p_promise_state': p2p_info['promise_state'] if p2p_info else None,
            'p2p_stopping_rule_fired': p2p_info['stopping_rule_fired'] if p2p_info else None,
            'p2p_detail': p2p_info['p2p_detail'] if p2p_info else None,
            'is_exception': False,
            'exception_type': None,
            'timeline': timeline,
            'raw_payload': {
                'record_id': rec_id,
                'customer_id': cust_id,
                'mode': 'REFERENCE_MODE_GROUND_TRUTH',
                'decline_reason_code': decline_code,
                'subscription_amount_inr': sub_amt,
                'governance_final_action': final_act,
                'override_rule_fired': override_rule,
                'ground_truth': {
                    'true_is_recoverable': is_rec,
                    'true_best_action': best_act,
                    'true_recovery_probability': rec_prob,
                    'true_recovered_amount_inr': rec_amt
                }
            }
        })
        
    # Process Holdout records (Live 3-stage agent pipeline + Phase 5 Execution Replay)
    for _, row in holdout_df.iterrows():
        rec_id = str(row['record_id'])
        cust_id = str(row['customer_id'])
        decline_code = str(row['decline_reason_code'])
        sub_amt = float(row['subscription_amount_inr'])
        is_rec = bool(str(row['true_is_recoverable']).lower() == 'true')
        best_act = str(row['true_best_action'])
        rec_prob = float(row['true_recovery_probability'])
        rec_amt = float(row['true_recovered_amount_inr'])
        days_to_rec = float(row['true_days_to_recovery']) if pd.notna(row['true_days_to_recovery']) else None
        fail_ts = str(row['failure_timestamp'])
        
        pred_rec = bool(str(row['predicted_is_recoverable']).lower() == 'true')
        pred_prob = float(row['predicted_recovery_probability'])
        pred_act = str(row['predicted_action'])
        rationale = str(row['rationale'])
        status = row['status']
        
        final_act = str(row['final_action'])
        override_rule = str(row['override_rule_fired'])
        cooldown = str(row['cooldown_window'])
        reasoning_chain = str(row['full_reasoning_chain'])
        
        is_automated_pursuit = final_act.startswith('retry_') or final_act.startswith('nudge_')
        if is_rec:
            if override_rule in ['retry_ceiling', 'low_confidence_guard', 'hard_stop_closed']:
                pipeline_outcome = 'missed recovery due to governance override'
                pipe_rec_amt = 0.0
            elif is_automated_pursuit:
                pipeline_outcome = 'recovered'
                pipe_rec_amt = rec_amt
            else:
                pipeline_outcome = 'missed recovery due to governance override'
                pipe_rec_amt = 0.0
        else:
            if final_act in ['write_off', 'escalate_human_review']:
                pipeline_outcome = 'correctly stopped'
                pipe_rec_amt = 0.0
            else:
                pipeline_outcome = 'attempted, not recovered'
                pipe_rec_amt = 0.0
                
        p2p_info = p2p_map.get(rec_id)
        
        rec_mismatch = (pred_rec != is_rec)
        act_mismatch = (pred_act != best_act)
        
        # CARD_BLOCKED action difference is an intentional domain override, not an action error
        is_intentional_override = (decline_code == 'CARD_BLOCKED' and act_mismatch)
        
        if is_intentional_override and not rec_mismatch:
            is_exc = False
            exc_type = 'INTENTIONAL_OVERRIDE'
        elif rec_mismatch and act_mismatch and not is_intentional_override:
            is_exc = True
            exc_type = 'BOTH'
        elif rec_mismatch:
            is_exc = True
            exc_type = 'RECOVERABILITY'
        elif act_mismatch and not is_intentional_override:
            is_exc = True
            exc_type = 'RECOMMENDED_ACTION'
        else:
            is_exc = False
            exc_type = 'NONE'
        
        timeline = [
            {
                'timestamp': fail_ts,
                'title': 'Webhook Received: subscription.charged.failed',
                'source': 'WEBHOOK',
                'detail': f'Razorpay Test Mode gateway reported failure: {decline_code}. Amount: INR {sub_amt:,.2f}.',
                'payload': {
                    'event': 'subscription.charged.failed',
                    'record_id': rec_id,
                    'customer_id': cust_id,
                    'decline_code': decline_code
                }
            },
            {
                'timestamp': fail_ts,
                'title': 'Stage 1: Risk Detector v1 (Gradient Boosting)',
                'source': 'RISK_DETECTOR',
                'detail': f'Predicted Recoverable: {pred_rec} (Probability: {pred_prob*100:.1f}%). Assigned: {status}.',
                'payload': {
                    'predicted_is_recoverable': pred_rec,
                    'predicted_recovery_probability': pred_prob
                }
            },
            {
                'timestamp': fail_ts,
                'title': 'Stage 2: Root-Cause Diagnoser (Rule Engine & Gemini LLM)',
                'source': 'ROOT_CAUSE_DIAGNOSER',
                'detail': f'Recommended Action: {pred_act}. Rationale: {rationale}',
                'payload': {
                    'predicted_action': pred_act,
                    'rationale': rationale
                }
            },
            {
                'timestamp': fail_ts,
                'title': 'Stage 3: Intervention Selector (Governance Policy Gate)',
                'source': 'GOVERNANCE_GATE',
                'detail': f'Final Bounded Action: {final_act}. Override Rule: {override_rule}. Timing Window: {cooldown}.',
                'payload': {
                    'final_action': final_act,
                    'override_rule_fired': override_rule,
                    'cooldown_window': cooldown,
                    'full_reasoning_chain': reasoning_chain
                }
            }
        ]

        if p2p_info:
            timeline.append({
                'timestamp': fail_ts,
                'title': 'Stage 4: Promise-to-Pay State Tracking',
                'source': 'P2P_TRACKER',
                'detail': f"State: {p2p_info['promise_state']}. {p2p_info['p2p_detail']}",
                'payload': p2p_info
            })

        records.append({
            'record_id': rec_id,
            'customer_id': cust_id,
            'mandate_id': f'mnd_{rec_id[-6:]}',
            'subscription_id': f'sub_{cust_id[-6:]}',
            'failure_timestamp': fail_ts,
            'decline_reason_code': decline_code,
            'decline_explanation': decline_explanations.get(decline_code, 'Gateway decline.'),
            'subscription_amount_inr': sub_amt,
            'tenure_months': int(row['tenure_months']),
            'past_successful_payments': int(row['past_successful_payments']),
            'past_failed_payments': int(row['past_failed_payments']),
            'retry_count_so_far': int(row['retry_count_so_far']),
            'days_since_last_success': int(row['days_since_last_success']),
            'account_status': str(row['account_status']),
            'split': 'holdout',
            'status': status,
            'true_is_recoverable': is_rec,
            'true_best_action': best_act,
            'true_best_action_desc': action_descriptions.get(best_act, best_act),
            'true_recovery_probability': rec_prob,
            'true_recovered_amount_inr': rec_amt,
            'true_days_to_recovery': days_to_rec,
            'has_prediction': True,
            'predicted_is_recoverable': pred_rec,
            'predicted_recovery_probability': pred_prob,
            'predicted_action': pred_act,
            'diagnoser_rationale': rationale,
            'final_action': final_act,
            'override_rule_fired': override_rule,
            'cooldown_window': cooldown,
            'full_reasoning_chain': reasoning_chain,
            'pipeline_outcome': pipeline_outcome,
            'pipeline_recovered_amount': pipe_rec_amt,
            'p2p_tracked': bool(p2p_info is not None),
            'p2p_deadline': p2p_info['deadline'] if p2p_info else None,
            'p2p_grace_period_days': p2p_info['grace_period_days'] if p2p_info else None,
            'p2p_promise_state': p2p_info['promise_state'] if p2p_info else None,
            'p2p_stopping_rule_fired': p2p_info['stopping_rule_fired'] if p2p_info else None,
            'p2p_detail': p2p_info['p2p_detail'] if p2p_info else None,
            'is_exception': is_exc,
            'exception_type': exc_type,
            'timeline': timeline,
            'raw_payload': {
                'record_id': rec_id,
                'customer_id': cust_id,
                'mode': 'LIVE_AGENT_PREDICTIONS',
                'pipeline': {
                    'stage_1_risk_detector': {
                        'predicted_is_recoverable': pred_rec,
                        'predicted_recovery_probability': pred_prob
                    },
                    'stage_2_diagnoser': {
                        'predicted_action': pred_act,
                        'rationale': rationale
                    },
                    'stage_3_governance_selector': {
                        'final_action': final_act,
                        'override_rule_fired': override_rule,
                        'cooldown_window': cooldown,
                        'full_reasoning_chain': reasoning_chain
                    },
                    'stage_4_outcome_replay': {
                        'pipeline_outcome': pipeline_outcome,
                        'pipeline_recovered_amount': pipe_rec_amt,
                        'p2p_tracker': p2p_info
                    },
                    'exception_audit': {
                        'is_exception': is_exc,
                        'exception_type': exc_type
                    }
                },
                'ground_truth_benchmark': {
                    'true_is_recoverable': is_rec,
                    'true_best_action': best_act,
                    'true_recovery_probability': rec_prob,
                    'true_recovered_amount_inr': rec_amt
                }
            }
        })
        
    os.makedirs(os.path.join(REPO_ROOT, 'src', 'data'), exist_ok=True)
    with open(os.path.join(REPO_ROOT, 'src', 'data', 'dataset.json'), 'w', encoding='utf-8') as f:
        json.dump(records, f, indent=2)
        
    with open(os.path.join(REPO_ROOT, 'src', 'data', 'holdout_evaluation.json'), 'w', encoding='utf-8') as f:
        json.dump(holdout_eval, f, indent=2)
        
    with open(os.path.join(REPO_ROOT, 'src', 'data', 'diagnoser_evaluation.json'), 'w', encoding='utf-8') as f:
        json.dump(diagnoser_eval, f, indent=2)

    with open(os.path.join(REPO_ROOT, 'src', 'data', 'governance_evaluation.json'), 'w', encoding='utf-8') as f:
        json.dump(governance_eval, f, indent=2)

    with open(os.path.join(REPO_ROOT, 'src', 'data', 'pipeline_outcome_summary.json'), 'w', encoding='utf-8') as f:
        json.dump(pipeline_eval, f, indent=2)

    with open(os.path.join(REPO_ROOT, 'src', 'data', 'live_demo_traces.json'), 'w', encoding='utf-8') as f:
        json.dump(demo_traces, f, indent=2)
        
    print(f'Processed {len(records)} records with Phase 5 (Outcome Replay + P2P Tracker + Live Demo Traces).')

if __name__ == '__main__':
    process_datasets()
