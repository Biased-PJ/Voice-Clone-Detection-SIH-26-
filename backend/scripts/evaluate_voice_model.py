"""
Evaluate the voice-clone detector on a labeled directory of audio files.

Expected directory layout:
    dataset/
      real/   *.wav / *.mp3 / *.flac / *.ogg
      fake/   *.wav / *.mp3 / *.flac / *.ogg

Usage:
    python backend/scripts/evaluate_voice_model.py --data-dir path/to/dataset
"""

import argparse
import os
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from app.services.ml_service import analyze_voice  # noqa: E402

AUDIO_EXTS = {".wav", ".mp3", ".flac", ".ogg", ".m4a", ".webm"}


def compute_eer(y_true: np.ndarray, y_scores: np.ndarray) -> float:
    """Compute Equal Error Rate (EER) without requiring scikit-learn."""
    thresholds = np.linspace(0.0, 1.0, 1001)
    best_diff = 1.0
    eer = 0.5
    positives = max(1, int(np.sum(y_true == 1)))
    negatives = max(1, int(np.sum(y_true == 0)))

    for t in thresholds:
        preds = (y_scores >= t).astype(np.int32)
        fnr = np.sum((preds == 0) & (y_true == 1)) / positives
        fpr = np.sum((preds == 1) & (y_true == 0)) / negatives
        diff = abs(fnr - fpr)
        if diff < best_diff:
            best_diff = diff
            eer = 0.5 * (fnr + fpr)
    return float(eer)


def compute_auc(y_true: np.ndarray, y_scores: np.ndarray) -> float:
    """Compute ROC-AUC using the rank-sum (Mann-Whitney U) formula."""
    pos = y_scores[y_true == 1]
    neg = y_scores[y_true == 0]
    if len(pos) == 0 or len(neg) == 0:
        return 0.5
    order = np.argsort(y_scores)
    ranks = np.empty_like(order, dtype=np.float64)
    ranks[order] = np.arange(1, len(y_scores) + 1)
    pos_ranks = ranks[y_true == 1]
    return float((np.sum(pos_ranks) - len(pos) * (len(pos) + 1) / 2.0) / (len(pos) * len(neg)))


def main():
    parser = argparse.ArgumentParser(description="Evaluate voice-clone detector.")
    parser.add_argument("--data-dir", required=True, help="Directory with real/ and fake/ subfolders")
    parser.add_argument("--threshold", type=float, default=0.5, help="Classification threshold")
    args = parser.parse_args()

    data_dir = Path(args.data_dir)
    samples = []
    for label_name, label in (("real", 0), ("fake", 1)):
        folder = data_dir / label_name
        if not folder.is_dir():
            print(f"Warning: missing folder {folder}")
            continue
        for p in sorted(folder.rglob("*")):
            if p.suffix.lower() in AUDIO_EXTS:
                samples.append((p, label))

    if not samples:
        print("No audio samples found.")
        sys.exit(1)

    y_true, y_scores = [], []
    for path, label in samples:
        try:
            result = analyze_voice(path.read_bytes(), "", "auto")
            y_true.append(label)
            y_scores.append(float(result["synthetic_probability"]))
        except Exception as exc:
            print(f"Skipping {path.name}: {exc}")

    y_true_arr = np.array(y_true, dtype=np.int32)
    y_scores_arr = np.array(y_scores, dtype=np.float64)
    y_pred = (y_scores_arr >= args.threshold).astype(np.int32)

    tp = int(np.sum((y_pred == 1) & (y_true_arr == 1)))
    tn = int(np.sum((y_pred == 0) & (y_true_arr == 0)))
    fp = int(np.sum((y_pred == 1) & (y_true_arr == 0)))
    fn = int(np.sum((y_pred == 0) & (y_true_arr == 1)))

    acc = (tp + tn) / max(1, len(y_true_arr))
    prec = tp / max(1, tp + fp)
    rec = tp / max(1, tp + fn)
    f1 = 2 * prec * rec / max(1e-8, prec + rec)
    eer = compute_eer(y_true_arr, y_scores_arr)
    auc = compute_auc(y_true_arr, y_scores_arr)

    print(f"Samples evaluated : {len(y_true_arr)}")
    print(f"Threshold         : {args.threshold:.2f}")
    print(f"Accuracy          : {acc * 100:.2f}%")
    print(f"Precision         : {prec * 100:.2f}%")
    print(f"Recall            : {rec * 100:.2f}%")
    print(f"F1 Score          : {f1 * 100:.2f}%")
    print(f"ROC-AUC           : {auc:.4f}")
    print(f"EER               : {eer * 100:.2f}%")
    print(f"Confusion Matrix  : TP={tp}  FP={fp}  FN={fn}  TN={tn}")


if __name__ == "__main__":
    main()
