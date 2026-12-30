def compute_risk(ml_output: dict, transcript: str, scam_score: int = 0) -> dict:
    """Combine acoustic clone evidence and conversational scam evidence."""
    synthetic = max(0.0, min(1.0, float(ml_output.get("synthetic_probability", 0.5))))
    speaker_match = max(0.0, min(1.0, float(ml_output.get("speaker_match_probability", 0.5))))
    confidence = max(0.0, min(1.0, float(ml_output.get("confidence", 0.75))))
    scam = max(0, min(100, int(scam_score)))
    text = (transcript or "").lower()

    # Scale acoustic weight slightly by model confidence to avoid noisy dominance
    acoustic_weight = 52 + (confidence * 8)  # 52..60
    synthetic_component = synthetic * acoustic_weight
    mismatch_component = (1.0 - speaker_match) * 10
    scam_component = scam * 0.30

    financial_keywords = [
        "transfer", "bank", "account", "otp", "one time password", "password",
        "verification code", "lakh", "urgent", "immediately", "gift card",
        "crypto", "payment", "wire", "routing number", "pin", "passcode",
    ]
    keyword_hits = sum(1 for word in financial_keywords if word in text)
    # Subtle corroboration signal without heavily double-counting English keywords
    conversation_component = min(4, keyword_hits)

    # Compound-threat boost when both acoustic clone and scam intent are strong
    compound_boost = 0
    if synthetic >= 0.65 and scam >= 55:
        compound_boost = 8
    elif synthetic >= 0.55 and scam >= 75:
        compound_boost = 6

    risk_score = int(round(
        synthetic_component + mismatch_component + scam_component + conversation_component + compound_boost
    ))
    risk_score = max(0, min(100, risk_score))

    if risk_score <= 30:
        risk_level = "LOW"
    elif risk_score <= 60:
        risk_level = "MEDIUM"
    elif risk_score <= 80:
        risk_level = "HIGH"
    else:
        risk_level = "CRITICAL"

    risk_factors = []
    if synthetic >= 0.70:
        risk_factors.append("High synthetic voice probability")
    if speaker_match < 0.40:
        risk_factors.append("Speaker identity mismatch")
    if scam >= 60:
        risk_factors.append("High conversational scam likelihood")
    if keyword_hits:
        risk_factors.append("Suspicious financial or authentication language")
    if compound_boost:
        risk_factors.append("Combined synthetic voice and scam-intent escalation")

    return {
        "risk_score": risk_score,
        "risk_level": risk_level,
        "risk_factors": risk_factors,
    }
