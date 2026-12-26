"""Train only on synthetic entry observations. Run from the project root."""
import csv
import hashlib
import json
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.preprocessing import StandardScaler

source = Path(".relay-cache/benchmark/rows.json")
payload = json.loads(source.read_text(encoding="utf-8"))
rows = payload["rows"]
names = payload["names"]
out = Path("ml/artifacts")
out.mkdir(exist_ok=True)
version = "entry-v1"
splits = ["train", "validation", "test"]
groups = {s: [r for r in rows if r["split"] == s] for s in splits}
subjects = {s: {r["household"] for r in group} for s, group in groups.items()}
assert len({r["id"] for r in rows}) == len(rows)
assert sum(map(len, subjects.values())) == len(set.union(*subjects.values()))
assert all(r["day"] >= 28 and len(r["observations"]) <= 20 for r in rows)


def dataset(split, width):
    usable = [r for r in groups[split] if r["x"] is not None]
    return np.array([r["x"][:width] for r in usable]), np.array([r["label"] for r in usable])


def fit(width):
    x, y = dataset("train", width)
    vx, vy = dataset("validation", width)
    scaler = StandardScaler().fit(x)
    estimator = LogisticRegression(C=1.0, max_iter=1000, solver="lbfgs")
    estimator.fit(scaler.transform(x), y)
    scores = estimator.predict_proba(scaler.transform(vx))[:, 1]
    grid = [k / 100 for k in range(1, 100)]
    # Ties favour the cutoff nearest 0.5, then the smaller cutoff.
    cutoff = max(grid, key=lambda t: (f1_score(vy, scores >= t), -abs(t - 0.5)))
    return {
        "version": version if width == len(names) else version + "-without-routine",
        "names": names[:width], "mean": scaler.mean_.tolist(), "scale": scaler.scale_.tolist(),
        "weights": estimator.coef_[0].tolist(), "intercept": float(estimator.intercept_[0]),
        "threshold": cutoff,
    }, estimator, scaler


def write(name, data):
    (out / name).write_text(json.dumps(data, allow_nan=False, indent=2) + "\n", encoding="utf-8")


assert names[-2:] == ["entryFrequency", "livingFrequency"]
models = {"personalized": fit(len(names)), "withoutRoutine": fit(len(names)-2)}
# Freeze both artifacts before reading held-out feature vectors for evaluation.
for key, (model, _, _) in models.items():
    write(key + ".json", model)


def ratio(n, d):
    return n / d if d else None


def metrics(y, p):
    tp = int(((p == 1) & (y == 1)).sum())
    tn = int(((p == 0) & (y == 0)).sum())
    fp = int(((p == 1) & (y == 0)).sum())
    fn = int(((p == 0) & (y == 1)).sum())
    return dict(tp=tp, tn=tn, fp=fp, fn=fn, accuracy=ratio(tp+tn,len(y)),
                precision=ratio(tp,tp+fp), recall=ratio(tp,tp+fn), f1=ratio(2*tp,2*tp+fp+fn))


test = groups["test"]
eligible = [r for r in test if r["x"] is not None]
x, y = dataset("test", len(names))
predictions = {"fixed": np.array([r["baseline"] for r in eligible], dtype=int)}
probabilities = {}
for key, (model, estimator, scaler) in models.items():
    scores = estimator.predict_proba(scaler.transform(x[:, :len(model["names"])]))[:, 1]
    probabilities[key] = scores
    predictions[key] = (scores >= model["threshold"]).astype(int)

for i, r in enumerate(eligible):
    for key, values in predictions.items():
        r[key] = int(values[i])
    for key, scores in probabilities.items():
        r[key + "Score"] = float(scores[i])

fields = ["id", "household", "seed", "day", "hour", "label", "eligible",
          *predictions.keys(), "personalizedScore", "withoutRoutineScore"]
with (out / "predictions.csv").open("w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
    writer.writeheader()
    for r in test:
        writer.writerow({**r, "eligible": int(r["x"] is not None)})

write("parity.json", [{"id": r["id"], "x": r["x"], "score": r["personalizedScore"],
                       "ablationScore": r["withoutRoutineScore"]} for r in eligible])
results = {
    "version": version, "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
    "seeds": [8000,8059], "subjects": {s: len(subjects[s]) for s in splits},
    "windows": {s: len(groups[s]) for s in splits}, "observationsPerTrial": 20,
    "eligible": len(y), "excluded": len(test)-len(y), "excludedPositives": sum(r["label"] for r in test if r["x"] is None),
    "positive": int(y.sum()), "prevalence": float(y.mean()), "coverage": len(y)/len(test),
    "metrics": {key: metrics(y, p) for key, p in predictions.items()},
}
write("results.json", results)
print(json.dumps(results, indent=2))

# Compact held-out inspection fixture, independent of all presentation run IDs.
write("cases.json", [{
    "id": r["id"], "hour": r["hour"], "label": r["label"],
    "days": round(28*r["x"][-2]), "occupancyDays": round(28*r["x"][-1]),
    "predictions": {key: r[key] for key in predictions},
    "readings": [[o["seq"], o["doorOpen"], o["occupants"], o["entering"]] for o in r["observations"]]
} for r in eligible])
