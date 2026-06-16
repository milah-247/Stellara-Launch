use crate::types::BondingCurve;

/// tokens_out = virtual_tokens - k / (virtual_xlm + xlm_in)
/// where k = virtual_xlm * virtual_tokens
pub fn calc_buy(curve: &BondingCurve, xlm_in: i128) -> i128 {
    assert!(xlm_in > 0, "xlm_in must be positive");
    let k = curve.virtual_xlm.checked_mul(curve.virtual_tokens).expect("overflow");
    let new_xlm = curve.virtual_xlm.checked_add(xlm_in).expect("overflow");
    let new_tokens = k.checked_div(new_xlm).expect("div by zero");
    curve.virtual_tokens - new_tokens
}

/// xlm_out = virtual_xlm - k / (virtual_tokens + tokens_in)
pub fn calc_sell(curve: &BondingCurve, tokens_in: i128) -> i128 {
    assert!(tokens_in > 0, "tokens_in must be positive");
    let k = curve.virtual_xlm.checked_mul(curve.virtual_tokens).expect("overflow");
    let new_tokens = curve.virtual_tokens.checked_add(tokens_in).expect("overflow");
    let new_xlm = k.checked_div(new_tokens).expect("div by zero");
    curve.virtual_xlm - new_xlm
}
