"""
DrowsiGuard — Automated QA Suite: ML Pipeline & Edge ONNX Inference
Covers: Normalization leakage prevention, boundary/single-class safety,
LSTM tensor contracts, and quantized ONNX inference parity & latency.
"""

import json
import sys
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
import pandas as pd
import pytest
import torch

ROOT = Path(__file__).resolve().parents[2]
ML_DIR = ROOT / "ml-pipeline"
if str(ML_DIR) not in sys.path:
    sys.path.insert(0, str(ML_DIR))

from train_lstm import DrowsinessLSTM, DrowsinessSequenceDataset  # noqa: E402


def _write_csv(path: Path, rows: list[dict]):
    pd.DataFrame(rows).to_csv(path, index=False)


# ─── 1. Regression Test: No Val/Test Normalization Leakage ───────────────────
def test_dataset_reuses_training_normalization_stats(tmp_path):
    train_csv = tmp_path / "train.csv"
    val_csv = tmp_path / "val.csv"

    train_rows = [{"ear_avg": 0.30, "mar": 0.15, "label": 0} for _ in range(35)] + [
        {"ear_avg": 0.12, "mar": 0.70, "label": 1} for _ in range(35)
    ]
    # Deliberately shifted validation distribution
    val_rows = [{"ear_avg": 0.25, "mar": 0.20, "label": 0} for _ in range(35)] + [
        {"ear_avg": 0.18, "mar": 0.55, "label": 1} for _ in range(35)
    ]
    _write_csv(train_csv, train_rows)
    _write_csv(val_csv, val_rows)

    train_ds = DrowsinessSequenceDataset(str(train_csv), seq_len=30)
    val_ds = DrowsinessSequenceDataset(
        str(val_csv),
        seq_len=30,
        feature_mean=train_ds.feature_mean,
        feature_std=train_ds.feature_std,
    )

    assert np.allclose(val_ds.feature_mean, train_ds.feature_mean)
    assert np.allclose(val_ds.feature_std, train_ds.feature_std)


# ─── 2. Boundary & Single-Class / NaN Robustness Tests ───────────────────────
def test_dataset_handles_single_class_padding_and_nans(tmp_path):
    csv_path = tmp_path / "single_class.csv"
    # Only 5 alert rows (< seq_len=30) + 1 NaN row that must be dropped
    rows = [{"ear_avg": 0.31, "mar": 0.14, "label": 0} for _ in range(5)]
    rows.append({"ear_avg": np.nan, "mar": 0.14, "label": 0})
    _write_csv(csv_path, rows)

    ds = DrowsinessSequenceDataset(str(csv_path), seq_len=30)
    assert len(ds) == 1
    seq, label = ds[0]
    assert tuple(seq.shape) == (30, 2)
    assert float(label) == 0.0


def test_empty_dataset_raises_clear_value_error(tmp_path):
    csv_path = tmp_path / "empty.csv"
    pd.DataFrame(columns=["ear_avg", "mar", "label"]).to_csv(csv_path, index=False)

    with pytest.raises(ValueError):
        DrowsinessSequenceDataset(str(csv_path), seq_len=30)


# ─── 3. PyTorch Model Forward Pass Contract ──────────────────────────────────
def test_lstm_forward_pass_shape_and_finite_outputs():
    model = DrowsinessLSTM(input_size=2, hidden_size=64, num_layers=2, bidirectional=True)
    model.eval()
    x = torch.randn(4, 30, 2)
    with torch.no_grad():
        logits = model(x)
    assert tuple(logits.shape) == (4, 1)
    probs = torch.sigmoid(logits)
    assert torch.all(torch.isfinite(probs))
    assert torch.all((probs >= 0.0) & (probs <= 1.0))


# ─── 4. Production ONNX Model Verification & Latency Benchmark ───────────────
def test_production_onnx_model_contract_and_latency():
    onnx_path = ROOT / "apps" / "web" / "public" / "models" / "drowsiness_lstm.onnx"
    meta_path = ROOT / "apps" / "web" / "public" / "models" / "inference_metadata.json"

    assert onnx_path.exists(), f"Missing ONNX model: {onnx_path}"
    assert meta_path.exists(), f"Missing metadata: {meta_path}"

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    mean = np.array(meta["feature_mean"], dtype=np.float32)
    std = np.array(meta["feature_std"], dtype=np.float32)

    session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name
    output_name = session.get_outputs()[0].name

    assert input_name == meta["input_name"]
    assert output_name == meta["output_name"]

    # Alert sample: wide eyes (EAR=0.33), closed mouth (MAR=0.14)
    alert_raw = np.tile(np.array([[0.33, 0.14]], dtype=np.float32), (30, 1))
    alert_norm = ((alert_raw - mean) / std)[None, :, :]
    alert_prob = float(session.run([output_name], {input_name: alert_norm})[0][0][0])

    # Drowsy sample: closed eyes (EAR=0.10), yawning mouth (MAR=0.72)
    drowsy_raw = np.tile(np.array([[0.10, 0.72]], dtype=np.float32), (30, 1))
    drowsy_norm = ((drowsy_raw - mean) / std)[None, :, :]
    drowsy_prob = float(session.run([output_name], {input_name: drowsy_norm})[0][0][0])

    assert 0.0 <= alert_prob <= 1.0
    assert 0.0 <= drowsy_prob <= 1.0
    assert drowsy_prob > alert_prob
    assert drowsy_prob >= meta["threshold"]

    # Edge latency benchmark across 100 consecutive frames
    latencies_ms = []
    for _ in range(100):
        t0 = time.perf_counter()
        session.run([output_name], {input_name: drowsy_norm})
        latencies_ms.append((time.perf_counter() - t0) * 1000.0)

    p95_ms = sorted(latencies_ms)[94]
    assert p95_ms < 15.0, f"ONNX inference p95 exceeded 15ms budget: {p95_ms:.2f}ms"
