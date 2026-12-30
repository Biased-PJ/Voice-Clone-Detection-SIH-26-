"""
Train a 2D CNN voice-clone detector on log-mel spectrograms.

This upgrades the baseline 2-layer MLP to a compact convolutional architecture
that captures time-frequency vocoder artifacts far more effectively.

Expected dataset layout:
    dataset/
      real/   *.wav / *.mp3 / *.flac / *.ogg
      fake/   *.wav / *.mp3 / *.flac / *.ogg

Usage:
    python backend/scripts/train_cnn_detector.py --data-dir path/to/dataset --epochs 20
"""

import argparse
from pathlib import Path

import librosa
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models

SR = 16000
CLIP_SEC = 2.0
N_MELS = 40
N_FFT = 512
HOP_LENGTH = 256
AUDIO_EXTS = {".wav", ".mp3", ".flac", ".ogg", ".m4a"}


def extract_log_mel_2d(y: np.ndarray) -> np.ndarray:
    clip_len = int(CLIP_SEC * SR)
    if len(y) < clip_len:
        y = np.pad(y, (0, clip_len - len(y)))
    else:
        y = y[:clip_len]

    mel = librosa.feature.melspectrogram(
        y=y, sr=SR, n_fft=N_FFT, hop_length=HOP_LENGTH, n_mels=N_MELS
    )
    log_mel = librosa.power_to_db(mel, ref=np.max)
    log_mel = (log_mel - log_mel.mean()) / (log_mel.std() + 1e-8)
    return log_mel[..., np.newaxis].astype(np.float32)


def load_dataset(data_dir: Path):
    X, y = [], []
    for name, label in (("real", 0), ("fake", 1)):
        folder = data_dir / name
        if not folder.is_dir():
            continue
        for p in sorted(folder.rglob("*")):
            if p.suffix.lower() not in AUDIO_EXTS:
                continue
            try:
                wav, _ = librosa.load(str(p), sr=SR, mono=True)
                wav, _ = librosa.effects.trim(wav, top_db=28)
                X.append(extract_log_mel_2d(wav))
                y.append(label)
            except Exception as exc:
                print(f"Skipping {p.name}: {exc}")
    return np.array(X, dtype=np.float32), np.array(y, dtype=np.int32)


def build_cnn(input_shape):
    model = models.Sequential(
        [
            layers.Input(shape=input_shape),
            layers.Conv2D(32, (3, 3), padding="same", activation="relu"),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.2),

            layers.Conv2D(64, (3, 3), padding="same", activation="relu"),
            layers.BatchNormalization(),
            layers.MaxPooling2D((2, 2)),
            layers.Dropout(0.25),

            layers.Conv2D(128, (3, 3), padding="same", activation="relu"),
            layers.BatchNormalization(),
            layers.GlobalAveragePooling2D(),
            layers.Dropout(0.35),

            layers.Dense(64, activation="relu"),
            layers.Dense(1, activation="sigmoid"),
        ]
    )
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="binary_crossentropy",
        metrics=["accuracy", tf.keras.metrics.AUC(name="auc")],
    )
    return model


def main():
    parser = argparse.ArgumentParser(description="Train 2D CNN voice-clone detector.")
    parser.add_argument("--data-dir", required=True, help="Directory with real/ and fake/ folders")
    parser.add_argument("--epochs", type=int, default=20)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument(
        "--out",
        default="backend/app/ml_assets/voice_clone_cnn.keras",
        help="Output model path",
    )
    args = parser.parse_args()

    X, y = load_dataset(Path(args.data_dir))
    if len(X) < 10:
        raise SystemExit(f"Need at least 10 samples to train, found {len(X)}.")

    rng = np.random.default_rng(42)
    idx = rng.permutation(len(X))
    X, y = X[idx], y[idx]

    split = max(1, int(0.8 * len(X)))
    X_train, y_train = X[:split], y[:split]
    X_val, y_val = X[split:], y[split:]

    model = build_cnn(X.shape[1:])
    model.summary()

    callbacks = [
        tf.keras.callbacks.EarlyStopping(patience=5, restore_best_weights=True, monitor="val_auc", mode="max"),
        tf.keras.callbacks.ReduceLROnPlateau(patience=3, factor=0.5),
    ]
    model.fit(
        X_train,
        y_train,
        validation_data=(X_val, y_val),
        epochs=args.epochs,
        batch_size=args.batch_size,
        callbacks=callbacks,
    )
    model.save(args.out)
    print(f"Saved upgraded CNN model to {args.out}")


if __name__ == "__main__":
    main()
