
"""
DNN-based voice-clone detector with browser-audio decoding support.

Supports normal uploaded audio as well as browser MediaRecorder audio
such as WebM/Opus.

Browser audio flow:

    WebM/Opus
        ↓
    FFmpeg
        ↓
    16 kHz mono WAV
        ↓
    librosa
        ↓
    DNN
        ↓
    probability
"""

import io
import logging
import os
import shutil
import subprocess
import threading

import h5py
import numpy as np

logger = logging.getLogger(__name__)

try:
    import librosa
    import tensorflow as tf
    from tensorflow.keras import layers, models

    ML_AVAILABLE = True

except ImportError:
    ML_AVAILABLE = False

    logger.warning(
        "librosa/tensorflow/h5py not installed - "
        "falling back to a neutral placeholder score."
    )

SR = 16000
CLIP_SEC = 2.0
N_MELS = 40
N_FFT = 512
HOP_LENGTH = 256

_ASSETS_DIR = os.path.abspath(
    os.path.join(
        os.path.dirname(__file__),
        "..",
        "ml_assets",
    )
)

WEIGHTS_PATH = os.path.join(
    _ASSETS_DIR,
    "ai_vs_real_voice_dnn_weights.h5",
)

REPLAY_PATH = os.path.join(
    _ASSETS_DIR,
    "replay_buffer.npz",
)

HIGH_CONF_FAKE = 0.95
HIGH_CONF_REAL = 0.05
UPDATE_LR = 1e-5
UPDATE_EPOCHS = 1
REPLAY_BATCH_FRACTION = 0.5

ENABLE_SELF_UPDATE = (
    os.getenv(
        "ENABLE_SELF_UPDATE",
        "false",
    ).lower()
    == "true"
)

def _find_ffmpeg():
    """
    Find the FFmpeg executable.

    FFmpeg should normally be available through PATH.
    """

    ffmpeg_path = shutil.which("ffmpeg")

    if ffmpeg_path:
        return ffmpeg_path

    if os.name == "nt":
        possible_paths = [
            r"C:\ffmpeg\bin\ffmpeg.exe",
            r"C:\Program Files\ffmpeg\bin\ffmpeg.exe",
            r"C:\Program Files (x86)\ffmpeg\bin\ffmpeg.exe",
        ]

        for path in possible_paths:
            if os.path.isfile(path):
                return path

    return None

FFMPEG_PATH = _find_ffmpeg()

if FFMPEG_PATH:
    logger.info(
        "FFmpeg found: %s",
        FFMPEG_PATH,
    )
else:
    logger.warning(
        "FFmpeg was not found in PATH. "
        "Browser WebM/Opus audio may fail to decode."
    )

def _decode_audio_with_ffmpeg(audio_bytes: bytes) -> bytes:
    """
    Convert browser audio into WAV PCM.

    Output:
        - mono
        - 16 kHz
        - signed 16-bit PCM
        - WAV container

    This is required because MediaRecorder commonly produces WebM/Opus,
    which soundfile/librosa may not decode directly.
    """

    if not audio_bytes:
        raise ValueError("Audio data is empty.")

    ffmpeg = FFMPEG_PATH or _find_ffmpeg()

    if not ffmpeg:
        raise RuntimeError(
            "FFmpeg was not found. "
            "Install FFmpeg and make sure it is available in PATH."
        )

    try:
        process = subprocess.run(
            [
                ffmpeg,
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                "pipe:0",
                "-ac",
                "1",
                "-ar",
                str(SR),
                "-c:a",
                "pcm_s16le",
                "-f",
                "wav",
                "pipe:1",
            ],
            input=audio_bytes,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            check=False,
        )

    except FileNotFoundError as exc:
        raise RuntimeError(
            "FFmpeg executable could not be started."
        ) from exc

    except Exception as exc:
        raise RuntimeError(
            f"Could not run FFmpeg: {exc}"
        ) from exc

    if process.returncode != 0:
        error_message = (
            process.stderr.decode(
                "utf-8",
                errors="replace",
            ).strip()
        )

        logger.warning(
            "FFmpeg audio conversion failed: %s",
            error_message,
        )

        raise ValueError(
            f"FFmpeg could not decode the audio: {error_message}"
        )

    if not process.stdout:
        raise ValueError(
            "FFmpeg returned empty audio."
        )

    return process.stdout

def _load_audio(audio_bytes: bytes):
    """
    Decode audio and return a mono 16 kHz float32 waveform.

    First attempt direct librosa decoding so existing WAV/MP3/FLAC
    uploads continue to work.

    If that fails, use FFmpeg. This handles WebM/Opus browser audio.
    """

    if not audio_bytes:
        raise ValueError(
            "Audio file is empty."
        )

    try:
        y, _ = librosa.load(
            io.BytesIO(audio_bytes),
            sr=SR,
            mono=True,
        )

        if y is not None and y.size > 0:
            return y.astype(
                np.float32,
                copy=False,
            )

    except Exception as direct_error:
        logger.debug(
            "Direct audio decoding failed: %s. "
            "Trying FFmpeg.",
            direct_error,
        )

    wav_bytes = _decode_audio_with_ffmpeg(
        audio_bytes
    )

    try:
        y, _ = librosa.load(
            io.BytesIO(wav_bytes),
            sr=SR,
            mono=True,
        )

    except Exception as exc:
        logger.warning(
            "librosa could not read FFmpeg-converted WAV: %s",
            exc,
        )

        raise ValueError(
            "Converted audio could not be read."
        ) from exc

    if y is None or y.size == 0:
        raise ValueError(
            "Audio contained no samples."
        )

    return y.astype(
        np.float32,
        copy=False,
    )

if ML_AVAILABLE:

    class _VoiceCloneDNN:
        """
        Loaded once per process.

        Thread-safe around inference and optional self-update.
        """

        def __init__(self):

            self._lock = threading.Lock()

            dummy = np.zeros(
                int(CLIP_SEC * SR),
                dtype=np.float32,
            )

            dummy_mel = librosa.feature.melspectrogram(
                y=dummy,
                sr=SR,
                n_fft=N_FFT,
                hop_length=HOP_LENGTH,
                n_mels=N_MELS,
            )

            input_dim = dummy_mel.flatten().shape[0]

            self.model = models.Sequential(
                [
                    layers.Input(
                        shape=(input_dim,),
                    ),

                    layers.Dense(
                        64,
                        activation="relu",
                        name="dense_1",
                    ),

                    layers.Dropout(
                        0.3,
                    ),

                    layers.Dense(
                        32,
                        activation="relu",
                        name="dense_2",
                    ),

                    layers.Dropout(
                        0.2,
                    ),

                    layers.Dense(
                        1,
                        activation="sigmoid",
                        name="output",
                    ),
                ]
            )

            if not os.path.exists(WEIGHTS_PATH):
                raise FileNotFoundError(
                    f"DNN weights file not found: {WEIGHTS_PATH}"
                )

            with h5py.File(
                WEIGHTS_PATH,
                "r",
            ) as f:

                self.model.get_layer(
                    "dense_1"
                ).set_weights(
                    [
                        f["layers/dense/vars/0"][:],
                        f["layers/dense/vars/1"][:],
                    ]
                )

                self.model.get_layer(
                    "dense_2"
                ).set_weights(
                    [
                        f["layers/dense_1/vars/0"][:],
                        f["layers/dense_1/vars/1"][:],
                    ]
                )

                self.model.get_layer(
                    "output"
                ).set_weights(
                    [
                        f["layers/dense_2/vars/0"][:],
                        f["layers/dense_2/vars/1"][:],
                    ]
                )

            logger.info(
                "DNN weights loaded successfully."
            )

            self.model.compile(
                optimizer=tf.keras.optimizers.Adam(
                    learning_rate=UPDATE_LR
                ),
                loss="binary_crossentropy",
                metrics=["accuracy"],
            )

            if not os.path.exists(REPLAY_PATH):
                raise FileNotFoundError(
                    f"Replay buffer not found: {REPLAY_PATH}"
                )

            replay = np.load(
                REPLAY_PATH
            )

            self.X_replay = replay["X_replay"]
            self.y_replay = replay["y_replay"]

            logger.info(
                "Loaded voice-clone DNN. "
                "input_dim=%s replay=%s",
                input_dim,
                self.X_replay.shape,
            )

        @staticmethod
        def _split_into_2s_clips(y):
            """Trim silence and slice voiced audio into overlapping 2s windows."""
            clip_len = int(CLIP_SEC * SR)
            hop_len = max(1, clip_len // 2)  # 50% overlap for boundary artifacts

            # Remove DC offset and trim leading/trailing silence
            y = np.asarray(y, dtype=np.float32)
            y = y - float(np.mean(y))
            try:
                y_trimmed, _ = librosa.effects.trim(y, top_db=28)
                if y_trimmed.size >= SR // 2:
                    y = y_trimmed
            except Exception:
                pass

            total_len = len(y)
            if total_len <= clip_len:
                padded = np.zeros(clip_len, dtype=np.float32)
                padded[:total_len] = y
                return [padded], np.array([float(np.sqrt(np.mean(y * y)) + 1e-6)], dtype=np.float32)

            clips = []
            energies = []
            for start in range(0, total_len - clip_len + 1, hop_len):
                seg = y[start : start + clip_len]
                rms = float(np.sqrt(np.mean(seg * seg)))
                clips.append(seg)
                energies.append(rms)

            # Ensure the tail is covered
            if (total_len - clip_len) % hop_len != 0:
                seg = y[total_len - clip_len : total_len]
                clips.append(seg)
                energies.append(float(np.sqrt(np.mean(seg * seg))))

            energies_arr = np.array(energies, dtype=np.float32)
            # Filter out near-silent clips if at least one voiced clip exists
            max_rms = float(energies_arr.max()) if energies_arr.size else 0.0
            if max_rms > 0.0:
                keep = energies_arr >= max(0.002, max_rms * 0.15)
                if np.any(keep):
                    clips = [c for c, k in zip(clips, keep) if k]
                    energies_arr = energies_arr[keep]

            return clips, energies_arr + 1e-6

        @staticmethod
        def _extract_features(clip):

            mel = librosa.feature.melspectrogram(
                y=clip,
                sr=SR,
                n_fft=N_FFT,
                hop_length=HOP_LENGTH,
                n_mels=N_MELS,
            )

            log_mel = librosa.power_to_db(
                mel,
                ref=np.max,
            )

            mean = log_mel.mean()
            std = log_mel.std()

            log_mel = (
                log_mel - mean
            ) / (
                std + 1e-8
            )

            return log_mel.flatten()

        def predict(
            self,
            audio_bytes: bytes,
        ):

            y = _load_audio(
                audio_bytes
            )

            if y.size == 0:
                raise ValueError(
                    "Uploaded audio contained no samples."
                )

            clips, clip_energies = self._split_into_2s_clips(
                y
            )

            feats = np.array(
                [
                    self._extract_features(
                        clip
                    )
                    for clip in clips
                ],
                dtype=np.float32,
            )

            if feats.size == 0:
                raise ValueError(
                    "Could not extract audio features."
                )

            with self._lock:

                clip_probs = self.model.predict(
                    feats,
                    verbose=0,
                ).flatten()

            if clip_probs.size == 0:
                raise ValueError(
                    "DNN returned no predictions."
                )

            clip_probs = np.clip(
                clip_probs,
                0.0,
                1.0,
            )

            # Energy-weighted mean blended with median for outlier robustness
            weights = clip_energies / float(clip_energies.sum())
            weighted_mean = float(np.sum(clip_probs * weights))
            if clip_probs.size >= 4:
                avg_score = float(0.70 * weighted_mean + 0.30 * float(np.median(clip_probs)))
            else:
                avg_score = weighted_mean

            if ENABLE_SELF_UPDATE:

                with self._lock:

                    if avg_score >= HIGH_CONF_FAKE:

                        self._self_update(
                            feats,
                            pseudo_label=1,
                        )

                    elif avg_score <= HIGH_CONF_REAL:

                        self._self_update(
                            feats,
                            pseudo_label=0,
                        )

            return (
                avg_score,
                clip_probs,
                feats,
            )

        def _self_update(
            self,
            feats,
            pseudo_label,
        ):

            n_new = feats.shape[0]

            y_new = np.full(
                (n_new,),
                pseudo_label,
                dtype=np.int32,
            )

            if len(self.X_replay) == 0:
                return

            n_replay = max(
                1,
                int(
                    n_new
                    * REPLAY_BATCH_FRACTION
                    / (
                        1
                        - REPLAY_BATCH_FRACTION
                    )
                ),
            )

            n_replay = min(
                n_replay,
                len(self.X_replay),
            )

            replay_choice = np.random.choice(
                len(self.X_replay),
                size=n_replay,
                replace=False,
            )

            X_batch = np.concatenate(
                [
                    feats,
                    self.X_replay[
                        replay_choice
                    ],
                ],
                axis=0,
            )

            y_batch = np.concatenate(
                [
                    y_new,
                    self.y_replay[
                        replay_choice
                    ],
                ],
                axis=0,
            )

            perm = np.random.permutation(
                len(X_batch)
            )

            self.model.fit(
                X_batch[perm],
                y_batch[perm],
                epochs=UPDATE_EPOCHS,
                batch_size=16,
                verbose=0,
            )

            logger.info(
                "Self-update applied in memory "
                "(pseudo_label=%s, n_new=%s, n_replay=%s)",
                pseudo_label,
                n_new,
                n_replay,
            )

else:

    _VoiceCloneDNN = None

_dnn = None

if ML_AVAILABLE:

    try:

        _dnn = _VoiceCloneDNN()

    except Exception as exc:

        logger.exception(
            "Failed to load voice-clone DNN: %s",
            exc,
        )

        ML_AVAILABLE = False

def analyze_voice(
    audio_bytes: bytes,
    transcript: str,
    language: str,
) -> dict:
    """
    Analyze an audio recording using the trained DNN.

    Used by:
        1. Recorded analysis
        2. Live WebSocket analysis

    Returns:
        synthetic_probability
        speaker_match_probability
        ai_voice_percent
        confidence
        features.per_clip_scores
    """

    if not ML_AVAILABLE or _dnn is None:

        return {
            "synthetic_probability": 0.5,
            "speaker_match_probability": 0.5,
            "ai_voice_percent": 50.0,
            "confidence": 0.0,
            "features": {
                "per_clip_scores": [],
            },
        }

    try:

        (
            avg_score,
            clip_probs,
            _feats,
        ) = _dnn.predict(
            audio_bytes
        )

    except Exception as exc:

        logger.exception(
            "DNN inference failed."
        )

        raise ValueError(
            f"unsupported or malformed audio: {exc}"
        ) from exc

    synthetic_probability = round(
        float(avg_score),
        4,
    )

    speaker_match_probability = round(
        1.0 - synthetic_probability,
        4,
    )

    if len(clip_probs) > 1:

        confidence = round(
            max(
                0.0,
                min(
                    1.0,
                    1.0
                    - float(
                        np.std(
                            clip_probs
                        )
                    ),
                ),
            ),
            4,
        )

    else:

        confidence = 0.75

    return {
        "synthetic_probability": (
            synthetic_probability
        ),

        "speaker_match_probability": (
            speaker_match_probability
        ),

        "ai_voice_percent": round(
            synthetic_probability * 100,
            2,
        ),

        "confidence": confidence,

        "features": {
            "per_clip_scores": [
                round(
                    float(probability),
                    4,
                )
                for probability in clip_probs
            ]
        },
    }

