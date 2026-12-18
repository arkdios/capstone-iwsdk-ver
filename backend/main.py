# Changes for the web lab:
# - CORS, so the lab page (another origin, for example https://arkdios.github.io) can POST JSON.
# - Access-Control-Allow-Private-Network on every response. Chrome asks for it when a public
#   HTTPS page calls this server on http://127.0.0.1:8000.
# - GET /health: is the server up, how many chunks are indexed, which model, is a key set.
# - POST /ask returns HTTP 503 with a short "detail" when the language model cannot answer.
#   The page then shows its own rule-based hint.
# The request and reply fields (UnityAskRequest, UnityAskResponse) and build_context are John's.

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from schemas import UnityAskRequest, UnityAskResponse
from rag_answer import (
    LLMUnavailableError,
    generate_answer_with_metrics,
    get_index_status,
    get_model_name,
    has_openai_key,
)

app = FastAPI()

# CORS (cross-origin resource sharing): tells the browser that pages on other origins may call us.
# No cookies or logins are used, so credentials stay off and "*" is allowed.
# allow_private_network: without it, Starlette 0.51+ answers Chrome's private-network
# preflight with 400, and Chrome blocks the call.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    allow_credentials=False,
    allow_private_network=True,
)


# Added after CORS, so it wraps it and also sees the preflight (OPTIONS) replies.
@app.middleware("http")
async def allow_private_network(request, call_next):
    response = await call_next(request)
    response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


# Format table-relative positions as readable values.
def format_position(position):
    return f"x={position.x:.3f}, y={position.y:.3f}, z={position.z:.3f} m"


# Format physical-object information without assuming missing fields are false.
def format_object_state(obj):
    parts = [f"position: {format_position(obj.object_position)}"]
    if obj.status is not None:
        parts.append(f"Unity status: {obj.status}")
    if obj.held_by_user is not None:
        parts.append(f"held by user: {obj.held_by_user}")
    if obj.attached_to is not None:
        parts.append(f"attached to IDs: {', '.join(obj.attached_to) or 'none'}")
    return "; ".join(parts)


# Format an event for the history-only condition.
def format_event(event):
    if not event.type:
        return "None"
    return f"{event.type}; object: {event.subject}; detail: {event.detail}"


# Build each experiment condition without mixing in hidden history.
def build_context(request: UnityAskRequest):
    if request.condition == "question_only":
        return ""

    parts = [
        "The following fields are observed/simulated lab state, not verified experiment correctness.",
        "Unity statuses: held=user is holding; free=ring not held; clamped=pulley fixed to a table slot;",
        "loose=not clamped or no string; hanging=mass with taut string;",
        "connected=spring scale with taut string; slack=loose string.",
        "Step completion reports Unity progress. Equilibrium readings can be retained after the ring moves.",
        f"Current step: {request.current_step or 'unknown'}",
        f"Held object ID: {request.held_object or 'none'}",
        f"Last selected/hovered object ID: {request.selected_object or 'none'}",
    ]

    scale = request.spring_scale
    if scale.attached is not None:
        parts.append(f"Spring scale string attached: {scale.attached}")
    if scale.connection:
        parts.append(f"Spring scale connection: {scale.connection}")
    if request.passed_checks:
        parts.append("Passed checks: " + ", ".join(request.passed_checks))
    if request.hint_level in (2, 3):
        for item in request.check_diagnosis:
            parts.append(f"Unity diagnosis {item.id} ({item.object_id}): {item.diagnosis}")
    if request.hint_level == 3:
        for target in request.check_targets:
            parts.append(f"Assigned target {target.id}: {target.case_value:g} {target.unit}; "
                         f"signed error {target.error:g} {target.unit}")

    if request.case_id:
        parts.append(f"Lab case: {request.case_id}")
    if request.step_stage:
        parts.append(f"Current stage: {request.step_stage}")
    if request.spring_scale.angle_deg is not None:
        parts.append(f"Spring scale string angle: {request.spring_scale.angle_deg:.1f} degrees")
    if request.failed_checks is not None:
        parts.append("Address reported failures before advising the student to advance or record.")
        if not request.failed_checks:
            parts.append("Unity reported no failed checks for this step.")
        for check in request.failed_checks:
            if check.id.endswith(("-angle", "-mass")):
                rule = "allowed deviation from the assigned case value"
            elif check.id == "scale-pulling":
                rule = "minimum pulling force"
            else:
                rule = "check limit"
            parts.append(f"Failed check {check.id}: actual {check.actual:g} {check.unit}, "
                         f"{rule} {check.limit:g} {check.unit}.")

    if request.step_index is not None and request.step_count is not None:
        parts.append(f"Step index (zero-based): {request.step_index} of {request.step_count}")
    if request.step_completed is not None:
        parts.append(f"Current step flagged complete by Unity: {request.step_completed}")
    if request.step_elapsed_s is not None:
        parts.append(f"Time in current step: {request.step_elapsed_s:.1f} s")

    if request.ring is not None:
        parts.append(f"Ring {request.ring.id}: {format_object_state(request.ring)}")
    else:
        parts.append(f"Ring position (table-relative): {format_position(request.ring_position)}")

    for pulley in request.pulleys:
        parts.append(
            f"Pulley {pulley.id}: angle {pulley.angle_deg:.1f} degrees; "
            f"{format_object_state(pulley)}"
        )

    for mass in request.masses:
        parts.append(
            f"Mass {mass.id}: {mass.mass_value:.3f} kg ({mass.mass_value * 1000:.0f} g); "
            f"{format_object_state(mass)}"
        )

    parts.append(
        f"Spring scale {request.spring_scale.id}: reading {request.spring_scale.reading_n:.2f} N; "
        f"{format_object_state(request.spring_scale)}"
    )

    for string in request.strings:
        parts.append(
            f"String {string.id}: from {string.from_object}, via {string.via or 'none'}, "
            f"to {string.to}; taut={string.taut}; tension={string.tension_n:.2f} N"
        )

    if request.condition == "state_and_history":
        parts.append(f"Previous step: {request.previous_step or 'none'}")
        parts.append(f"Previous action: {format_event(request.previous_action)}")
        for event in request.recent_events:
            parts.append(f"Recent event: {format_event(event)}")

    return "\n".join(parts)


@app.get("/")
def root():
    return {"status": "WebXR RAG backend running"}


# Health check for people and for the page. It never raises: problems go in index_error.
@app.get("/health")
def health():
    chunks, index_error = get_index_status()
    return {
        "status": "ok",
        "chunks": chunks,
        "model": get_model_name(),
        "has_key": has_openai_key(),
        "index_error": index_error,
    }


@app.post("/ask", response_model=UnityAskResponse)
def ask(request: UnityAskRequest):
    state_context = build_context(request)
    table_case = None
    if request.condition != "question_only" and request.hint_level in (None, 3) and any(
        check.id.startswith("pulley-") and check.id.endswith(("-angle", "-mass"))
        for check in request.failed_checks or []
    ):
        table_case = request.case_id
    try:
        result = generate_answer_with_metrics(
            question=request.question,
            state_context=state_context,
            table_case=table_case,
            hint_level=request.hint_level,
        )
    except LLMUnavailableError as error:
        # 503 = service unavailable. The page shows its own rule-based hint instead.
        raise HTTPException(status_code=503, detail=str(error)) from error
    return UnityAskResponse(**result)
