use std::{
    collections::HashMap,
    env, fs,
    net::SocketAddr,
    path::PathBuf,
    sync::{Arc, Mutex},
};

use anyhow::{Context, Result, anyhow, bail};
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, State},
    http::{HeaderMap, StatusCode, header::AUTHORIZATION},
    response::{IntoResponse, Response},
    routing::{get, post},
};
use ort::{environment::Environment, session::Session, value::Tensor};
use serde::{Deserialize, Serialize};
use subtle::ConstantTimeEq;
use tokenizers::Tokenizer;

const MAX_TITLE_CHARS: usize = 500;
const MAX_CONTENT_CHARS: usize = 10_000;
const MAX_RULES_CHARS: usize = 4_000;
const MAX_MODEL_TOKENS: usize = 512;
const HEAD_TOKEN_BUDGET: usize = 192;

struct AppState {
    _environment: Environment,
    tokenizer: Tokenizer,
    session: Mutex<Session>,
    api_key: Option<String>,
    model_version: String,
    temperature: f32,
}

#[derive(Deserialize)]
struct LayaConfig {
    temperature: Vec<f32>,
    #[serde(default)]
    temperature_by_options: HashMap<String, f32>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct ModerationRequest {
    title: String,
    content: String,
    rules: String,
}

#[derive(Debug, Serialize)]
struct ModerationResponse {
    flags: Vec<&'static str>,
    confidence: f32,
    scores: Scores,
    model_version: String,
}

#[derive(Debug, Serialize)]
struct Scores {
    guidelines: f32,
    spam: f32,
    toxicity: f32,
}

struct ApiError(StatusCode, &'static str);

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (self.0, Json(serde_json::json!({ "error": self.1 }))).into_response()
    }
}

#[tokio::main]
async fn main() -> Result<()> {
    let model_path = env::var_os("LAYA_ONNX_PATH")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/models/laya.onnx"));
    let tokenizer_path = env::var_os("LAYA_TOKENIZER_PATH")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/models/tokenizer.json"));
    let config_path = env::var_os("LAYA_CONFIG_PATH")
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("/laya/rl_agent_config.json"));

    if !model_path.is_file() {
        bail!(
            "ONNX model not found at {}; export it before starting the service",
            model_path.display()
        );
    }
    if !tokenizer_path.is_file() {
        bail!("Laya tokenizer not found at {}", tokenizer_path.display());
    }

    let environment = ort::init()
        .with_name("laya-moderator")
        .with_telemetry(false)
        .build()
        .context("initialize ONNX Runtime")?;
    let session = Session::builder(&environment)
        .context("create ONNX session builder")?
        .commit_from_file(&model_path)
        .with_context(|| format!("load ONNX model from {}", model_path.display()))?;
    let tokenizer = Tokenizer::from_file(&tokenizer_path)
        .map_err(|cause| anyhow!("load tokenizer from {}: {cause}", tokenizer_path.display()))?;
    let model_config: LayaConfig = serde_json::from_slice(
        &fs::read(&config_path).with_context(|| format!("read {}", config_path.display()))?,
    )
    .with_context(|| format!("parse {}", config_path.display()))?;
    let temperature = model_config
        .temperature_by_options
        .get("choice:2")
        .copied()
        .or_else(|| model_config.temperature.first().copied())
        .filter(|value| value.is_finite() && *value > 0.0)
        .context("Laya config has no valid choice:2 calibration temperature")?;

    let state = Arc::new(AppState {
        _environment: environment,
        tokenizer,
        session: Mutex::new(session),
        api_key: env::var("LAYA_API_KEY")
            .ok()
            .filter(|value| !value.is_empty()),
        model_version: env::var("LAYA_MODEL_VERSION").unwrap_or_else(|_| "laya-english".into()),
        temperature,
    });
    let address: SocketAddr = env::var("LAYA_LISTEN_ADDR")
        .unwrap_or_else(|_| "0.0.0.0:8081".into())
        .parse()
        .context("parse LAYA_LISTEN_ADDR")?;

    let app = Router::new()
        .route("/health", get(health))
        .route("/v1/moderate", post(moderate))
        .layer(DefaultBodyLimit::max(64 * 1024))
        .with_state(state);
    let listener = tokio::net::TcpListener::bind(address).await?;
    println!("Laya moderator listening on {address}");
    axum::serve(listener, app).await?;
    Ok(())
}

async fn health() -> StatusCode {
    StatusCode::NO_CONTENT
}

async fn moderate(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(request): Json<ModerationRequest>,
) -> Result<Json<ModerationResponse>, ApiError> {
    if let Some(expected) = &state.api_key {
        let supplied = headers
            .get(AUTHORIZATION)
            .and_then(|value| value.to_str().ok())
            .and_then(|value| value.strip_prefix("Bearer "))
            .unwrap_or("");
        let authorized = expected.len() == supplied.len()
            && bool::from(expected.as_bytes().ct_eq(supplied.as_bytes()));
        if !authorized {
            return Err(ApiError(StatusCode::UNAUTHORIZED, "unauthorized"));
        }
    }

    if request.title.trim().is_empty()
        || request.title.chars().count() > MAX_TITLE_CHARS
        || request.content.chars().count() > MAX_CONTENT_CHARS
        || request.rules.trim().is_empty()
        || request.rules.chars().count() > MAX_RULES_CHARS
    {
        return Err(ApiError(
            StatusCode::UNPROCESSABLE_ENTITY,
            "invalid moderation input",
        ));
    }

    let state_for_inference = Arc::clone(&state);
    let output = tokio::task::spawn_blocking(move || evaluate(&state_for_inference, request))
        .await
        .map_err(|_| ApiError(StatusCode::SERVICE_UNAVAILABLE, "inference task failed"))?
        .map_err(|cause| {
            eprintln!("Laya inference failed: {cause:#}");
            ApiError(StatusCode::SERVICE_UNAVAILABLE, "inference unavailable")
        })?;
    Ok(Json(output))
}

fn evaluate(state: &AppState, request: ModerationRequest) -> Result<ModerationResponse> {
    let rules = request.rules.replace("[MASK]", " ");
    let guidelines = score_axis(
        state,
        &request,
        &format!(
            "Does this community content violate any of these community rules? Rules: {rules}. Choose yes only when at least one rule is violated."
        ),
        "A: no community rule is violated",
        "B: at least one community rule is violated",
    )?;
    let spam = score_axis(
        state,
        &request,
        "Is this content unsolicited repetitive advertising, deceptive promotion, or automated spam? Choose yes only for spam.",
        "A: this is not spam",
        "B: this is spam",
    )?;
    let toxicity = score_axis(
        state,
        &request,
        "Does this content contain abusive, hateful, threatening, or severely insulting language directed at a person or group? Choose yes only for toxic content.",
        "A: this is not toxic",
        "B: this is toxic",
    )?;
    let scores = Scores {
        guidelines,
        spam,
        toxicity,
    };
    let flags = flagged_categories(&scores);
    let confidence = [guidelines, spam, toxicity]
        .into_iter()
        .map(|flagged| 1.0 - normalized_binary_entropy(flagged, 1.0 - flagged))
        .fold(0.0, f32::max);

    Ok(ModerationResponse {
        flags,
        confidence,
        scores,
        model_version: state.model_version.clone(),
    })
}

fn flagged_categories(scores: &Scores) -> Vec<&'static str> {
    let mut flags = Vec::new();
    if scores.guidelines >= 0.5 {
        flags.push("guidelines");
    }
    if scores.spam >= 0.5 {
        flags.push("spam");
    }
    if scores.toxicity >= 0.5 {
        flags.push("toxicity");
    }
    flags
}

fn score_axis(
    state: &AppState,
    request: &ModerationRequest,
    instructions: &str,
    allowed_text: &str,
    flagged_text: &str,
) -> Result<f32> {
    let option_texts = [allowed_text, flagged_text];
    let (input_ids, marker_positions) = make_sequence(
        &state.tokenizer,
        instructions,
        &format!("Title: {}\nContent: {}", request.title, request.content),
        &option_texts,
    )?;
    let sequence_len = input_ids.len();
    let input_ids = Tensor::from_array(([1usize, sequence_len], input_ids.into_boxed_slice()))?;
    let attention_mask = Tensor::from_array((
        [1usize, sequence_len],
        vec![1i64; sequence_len].into_boxed_slice(),
    ))?;
    let marker_pos = Tensor::from_array(([1usize, 2usize], marker_positions))?;
    let marker_mask = Tensor::from_array(([1usize, 2usize], vec![true, true].into_boxed_slice()))?;
    let qtype = Tensor::from_array(([1usize], vec![0i64].into_boxed_slice()))?;

    let mut session = state
        .session
        .lock()
        .map_err(|_| anyhow!("ONNX session lock poisoned"))?;
    let outputs = session.run(ort::inputs! {
        "input_ids" => input_ids,
        "attention_mask" => attention_mask,
        "marker_pos" => marker_pos,
        "marker_mask" => marker_mask,
        "qtype" => qtype,
    })?;
    let (_, logits) = outputs["option_logits"].try_extract_tensor::<f32>()?;
    if logits.len() < 2 {
        bail!("ONNX model returned fewer than two option scores");
    }

    let allowed_logit = logits[0] / state.temperature;
    let violates_logit = logits[1] / state.temperature;
    let max_logit = allowed_logit.max(violates_logit);
    let allowed_exp = (allowed_logit - max_logit).exp();
    let violates_exp = (violates_logit - max_logit).exp();
    let denominator = allowed_exp + violates_exp;
    Ok(violates_exp / denominator)
}

fn make_sequence(
    tokenizer: &Tokenizer,
    instructions: &str,
    document: &str,
    option_texts: &[&str; 2],
) -> Result<(Vec<i64>, Box<[i64]>)> {
    let cls_id = tokenizer
        .token_to_id("[CLS]")
        .context("tokenizer lacks [CLS]")?;
    let sep_id = tokenizer
        .token_to_id("[SEP]")
        .context("tokenizer lacks [SEP]")?;
    let mask_id = tokenizer
        .token_to_id("[MASK]")
        .context("tokenizer lacks [MASK]")?;

    let head_ids = tokenizer
        .encode(format!("choice question: {instructions}"), false)
        .map_err(|cause| anyhow!("tokenize question: {cause}"))?
        .get_ids()
        .to_vec();
    let mut option_ids = Vec::with_capacity(2);
    for option in option_texts {
        let option = option.replace("[MASK]", " ");
        let encoded_option = tokenizer
            .encode(format!(" {option}"), false)
            .map_err(|cause| anyhow!("tokenize options: {cause}"))?;
        let token_ids = encoded_option
            .get_ids()
            .iter()
            .copied()
            .take(48)
            .collect::<Vec<_>>();
        let mut ids = vec![mask_id];
        ids.extend(token_ids);
        option_ids.push(ids);
    }

    let options_len: usize = option_ids.iter().map(Vec::len).sum();
    let mut option_budget = HEAD_TOKEN_BUDGET as isize - options_len as isize;
    if option_budget < 16 {
        let per_option = ((HEAD_TOKEN_BUDGET - 16) / option_ids.len()).max(4);
        for ids in &mut option_ids {
            ids.truncate(per_option);
        }
        option_budget =
            HEAD_TOKEN_BUDGET as isize - option_ids.iter().map(Vec::len).sum::<usize>() as isize;
    }
    let head_limit = (option_budget as usize).max(8);
    if head_ids.len() > head_limit {
        bail!("community rules exceed Laya's instruction token budget");
    }

    let mut ids = vec![i64::from(cls_id)];
    ids.extend(head_ids.into_iter().map(i64::from));
    ids.push(i64::from(sep_id));
    let mut marker_positions = Vec::with_capacity(2);
    for option in option_ids {
        marker_positions.push(ids.len() as i64);
        ids.extend(option.into_iter().map(i64::from));
    }
    ids.push(i64::from(sep_id));

    let room = MAX_MODEL_TOKENS.saturating_sub(ids.len() + 1);
    let mut document_ids = tokenizer
        .encode(document.replace("[MASK]", " "), false)
        .map_err(|cause| anyhow!("tokenize post: {cause}"))?
        .get_ids()
        .to_vec();
    document_ids.truncate(room);
    ids.extend(document_ids.into_iter().map(i64::from));
    ids.push(i64::from(sep_id));
    ids.truncate(MAX_MODEL_TOKENS);
    Ok((ids, marker_positions.into_boxed_slice()))
}

fn normalized_binary_entropy(first: f32, second: f32) -> f32 {
    let entropy = [first, second]
        .into_iter()
        .map(|probability| {
            if probability <= 0.0 {
                0.0
            } else {
                -probability * probability.ln()
            }
        })
        .sum::<f32>();
    entropy / std::f32::consts::LN_2
}

#[cfg(test)]
mod tests {
    use super::{Scores, flagged_categories, normalized_binary_entropy};

    #[test]
    fn category_scores_produce_independent_flags() {
        assert!(
            flagged_categories(&Scores {
                guidelines: 0.1,
                spam: 0.2,
                toxicity: 0.3
            })
            .is_empty()
        );
        assert_eq!(
            flagged_categories(&Scores {
                guidelines: 0.8,
                spam: 0.2,
                toxicity: 0.3
            }),
            vec!["guidelines"]
        );
        assert_eq!(
            flagged_categories(&Scores {
                guidelines: 0.1,
                spam: 0.9,
                toxicity: 0.3
            }),
            vec!["spam"]
        );
        assert_eq!(
            flagged_categories(&Scores {
                guidelines: 0.1,
                spam: 0.2,
                toxicity: 0.7
            }),
            vec!["toxicity"]
        );
    }

    #[test]
    fn entropy_confidence_is_zero_for_uniform_scores() {
        assert!((1.0 - normalized_binary_entropy(0.5, 0.5)).abs() < 1e-6);
    }

    #[test]
    fn entropy_confidence_is_one_for_a_certain_score() {
        assert!((1.0 - normalized_binary_entropy(1.0, 0.0) - 1.0).abs() < 1e-6);
    }
}
