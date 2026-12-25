"""Fit only on train, then verify portable inference against scikit-learn."""
import json
import math
from pathlib import Path
import pandas as pd
from train_risk_detector import build_pipeline, CATEGORICAL_FEATURES, NUMERIC_FEATURES, TARGET

root = Path(__file__).resolve().parent
train, holdout = [pd.read_csv(root.parent / "data" / name)
                  for name in ("train_batch.csv", "holdout_batch_visible.csv")]
features = CATEGORICAL_FEATURES + NUMERIC_FEATURES
pipeline = build_pipeline().fit(train[features], train[TARGET].astype(bool))
est = pipeline.named_steps["model"]
cats = pipeline.named_steps["preprocess"].named_transformers_["cat"].categories_
trees = []
for item in est.estimators_.ravel():
    t = item.tree_
    trees.append([[-1, float(t.value[i, 0, 0])] if f < 0 else
                  [int(f), float(t.threshold[i]), int(t.children_left[i]), int(t.children_right[i])]
                  for i, f in enumerate(t.feature)])
data = dict(categories=[c.tolist() for c in cats], trees=trees, rate=est.learning_rate,
            base=math.log(est.init_.class_prior_[1] / est.init_.class_prior_[0]))
(root / "ensemble.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
from vasuli_api import score, Scenario
rows = pd.concat([train, holdout], ignore_index=True)[features]
for values, expected in zip(rows.itertuples(index=False, name=None), pipeline.predict_proba(rows)[:, 1]):
    case = Scenario.model_validate(dict(zip(Scenario.model_fields, values)), strict=False)
    assert abs(score(case) - expected) < 1e-10
print(f"Portable model matches sklearn on {len(rows)} synthetic rows.")
