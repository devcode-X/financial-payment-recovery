"""
Vasuli — Phase 2: Risk Detector
================================
Predicts whether a failed payment is recoverable (true_is_recoverable),
using only features an agent would actually have at decision time
(the VISIBLE columns — never the ground-truth columns).

Trains on train_batch.csv with cross-validation, then evaluates ONCE on
holdout_batch_visible.csv joined against holdout_batch_ground_truth.csv.
The holdout is touched exactly once, at the end, to produce the reported
metrics -- no peeking, no re-tuning after seeing holdout results.
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.model_selection import cross_val_score, StratifiedKFold
from sklearn.preprocessing import OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.metrics import (
    precision_score, recall_score, f1_score, confusion_matrix,
    classification_report, roc_auc_score
)
import joblib
import json
import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(SCRIPT_DIR) if os.path.basename(SCRIPT_DIR) == 'risk_detector' else SCRIPT_DIR
DATA_DIR = os.path.join(REPO_ROOT, 'data')
OUTDIR = os.path.join(REPO_ROOT, 'risk_detector')
os.makedirs(OUTDIR, exist_ok=True)

CATEGORICAL_FEATURES = ["decline_reason_code", "account_status"]
NUMERIC_FEATURES = [
    "subscription_amount_inr", "tenure_months", "past_successful_payments",
    "past_failed_payments", "retry_count_so_far", "days_since_last_success",
]
TARGET = "true_is_recoverable"


def build_pipeline():
    preprocessor = ColumnTransformer(transformers=[
        ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
        ("num", "passthrough", NUMERIC_FEATURES),
    ])
    model = GradientBoostingClassifier(
        n_estimators=150, max_depth=3, learning_rate=0.08, random_state=42
    )
    return Pipeline([("preprocess", preprocessor), ("model", model)])


def main():
    train_csv = os.path.join(DATA_DIR, "train_batch.csv") if os.path.exists(os.path.join(DATA_DIR, "train_batch.csv")) else "train_batch.csv"
    train_df = pd.read_csv(train_csv)

    X_train = train_df[CATEGORICAL_FEATURES + NUMERIC_FEATURES]
    y_train = train_df[TARGET].astype(bool)

    pipeline = build_pipeline()

    # --- Cross-validated dev metrics (train batch only, for model selection) ---
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_f1 = cross_val_score(pipeline, X_train, y_train, cv=skf, scoring="f1")
    cv_auc = cross_val_score(pipeline, X_train, y_train, cv=skf, scoring="roc_auc")

    print("=== Cross-validation on train_batch.csv (5-fold) ===")
    print(f"F1:  mean={cv_f1.mean():.3f}  std={cv_f1.std():.3f}  folds={np.round(cv_f1, 3).tolist()}")
    print(f"AUC: mean={cv_auc.mean():.3f}  std={cv_auc.std():.3f}  folds={np.round(cv_auc, 3).tolist()}")

    # --- Fit final model on all of train_batch.csv ---
    pipeline.fit(X_train, y_train)
    joblib.dump(pipeline, os.path.join(OUTDIR, "risk_detector.joblib"))

    # --- ONE-TIME holdout evaluation ---
    h_vis_path = os.path.join(DATA_DIR, "holdout_batch_visible.csv") if os.path.exists(os.path.join(DATA_DIR, "holdout_batch_visible.csv")) else "holdout_batch_visible.csv"
    h_gt_path = os.path.join(DATA_DIR, "holdout_batch_ground_truth.csv") if os.path.exists(os.path.join(DATA_DIR, "holdout_batch_ground_truth.csv")) else "holdout_batch_ground_truth.csv"
    
    holdout_visible = pd.read_csv(h_vis_path)
    holdout_truth = pd.read_csv(h_gt_path)
    holdout = holdout_visible.merge(holdout_truth, on="record_id", how="left")

    X_holdout = holdout[CATEGORICAL_FEATURES + NUMERIC_FEATURES]
    y_holdout = holdout[TARGET].astype(bool)

    y_pred = pipeline.predict(X_holdout)
    y_prob = pipeline.predict_proba(X_holdout)[:, 1]

    precision = precision_score(y_holdout, y_pred)
    recall = recall_score(y_holdout, y_pred)
    f1 = f1_score(y_holdout, y_pred)
    auc = roc_auc_score(y_holdout, y_prob)
    cm = confusion_matrix(y_holdout, y_pred)  # [[TN, FP], [FN, TP]]
    tn, fp, fn, tp = cm.ravel()

    # False positive cost framing
    missed_recoverable_value = holdout.loc[
        (y_holdout == True) & (pd.Series(y_pred, index=holdout.index) == False),
        "true_recovered_amount_inr"
    ].sum()
    wasted_effort_count = int(fp)

    holdout_report = {
        "n_holdout_records": int(len(holdout)),
        "precision": round(float(precision), 4),
        "recall": round(float(recall), 4),
        "f1_score": round(float(f1), 4),
        "roc_auc": round(float(auc), 4),
        "confusion_matrix": {
            "true_negative": int(tn), "false_positive": int(fp),
            "false_negative": int(fn), "true_positive": int(tp),
        },
        "false_positive_cost": {
            "description": "Predicted recoverable but wasn't -- wasted retry/nudge effort",
            "count": wasted_effort_count,
        },
        "false_negative_cost": {
            "description": "Predicted not-recoverable but was -- revenue left on the table",
            "count": int(fn),
            "revenue_missed_inr": round(float(missed_recoverable_value), 2),
        },
        "cross_validation_train": {
            "f1_mean": round(float(cv_f1.mean()), 4),
            "f1_std": round(float(cv_f1.std()), 4),
            "auc_mean": round(float(cv_auc.mean()), 4),
            "auc_std": round(float(cv_auc.std()), 4),
        },
    }

    with open(os.path.join(OUTDIR, "holdout_evaluation.json"), "w") as f:
        json.dump(holdout_report, f, indent=2)

    print("\n=== ONE-TIME Holdout Evaluation (holdout_batch, 100 records) ===")
    print(classification_report(y_holdout, y_pred, target_names=["not_recoverable", "recoverable"]))
    print(f"ROC-AUC: {auc:.4f}")
    print(f"Confusion matrix [[TN={tn}, FP={fp}], [FN={fn}, TP={tp}]]")
    print(f"False positives (wasted effort): {fp}")
    print(f"False negatives (missed revenue): {fn}  -> INR {missed_recoverable_value:,.2f} left on the table")

    # --- Per-record predictions ---
    holdout_out = holdout[["record_id", "decline_reason_code", "account_status",
                            "subscription_amount_inr", TARGET, "true_best_action"]].copy()
    holdout_out["predicted_is_recoverable"] = y_pred
    holdout_out["predicted_recovery_probability"] = np.round(y_prob, 4)
    holdout_out["is_exception"] = holdout_out[TARGET] != holdout_out["predicted_is_recoverable"]
    holdout_out.to_csv(os.path.join(OUTDIR, "holdout_predictions.csv"), index=False)

    print(f"\nSaved: {OUTDIR}/risk_detector.joblib")
    print(f"Saved: {OUTDIR}/holdout_evaluation.json")
    print(f"Saved: {OUTDIR}/holdout_predictions.csv  ({holdout_out['is_exception'].sum()} exceptions)")


if __name__ == "__main__":
    main()
