
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


# Unity Vector3 measured in metres relative to the lab table.
class Vector3(BaseModel):
    x: float
    y: float
    z: float


# Lab events emitted by Unity.
class EventRecord(BaseModel):
    t_ms: int
    type: str
    subject: str
    detail: str


# Optional semantic fields also support older Unity payloads.
class LabObjectState(BaseModel):
    id: Optional[str] = None
    object_position: Vector3
    held_by_user: Optional[bool] = None
    attached_to: Optional[List[str]] = None
    status: Optional[str] = None


class RingState(LabObjectState):
    pass


class PulleyState(LabObjectState):
    angle_deg: float


class MassState(LabObjectState):
    mass_value: float  # Kilograms.


class ScaleState(LabObjectState):
    attached: Optional[bool] = None
    connection: Optional[str] = None
    angle_deg: Optional[float] = None
    reading_n: float  # Newtons.


class StepCheckState(BaseModel):
    id: str
    actual: float
    limit: float
    unit: str


class CheckDiagnosis(BaseModel):
    id: str
    object_id: str
    diagnosis: str


class CheckTarget(BaseModel):
    id: str
    case_value: float
    error: float
    unit: str


class StringState(BaseModel):
    id: str
    from_object: str = Field(alias="from")
    via: str
    to: str
    taut: bool
    tension_n: float


class PerfState(BaseModel):
    fps: float
    frame_ms_avg: float
    frame_ms_max: float


class UnityAskRequest(BaseModel):
    session_id: str
    request_id: int
    condition: Literal["question_only", "current_state", "state_and_history"]
    question_type: Literal[
        "what_next", "what_is_this", "why_happening", "how_affects_equation"
    ]
    question: str

    t_ms: int
    current_step: str
    previous_step: str
    previous_action: EventRecord
    held_object: str
    selected_object: str
    ring_position: Vector3
    pulleys: List[PulleyState]
    masses: List[MassState]
    spring_scale: ScaleState
    recent_events: List[EventRecord]
    perf: PerfState

    hint_level: Optional[int] = Field(default=None, ge=1, le=3)
    hint_policy: Optional[str] = None
    passed_checks: List[str] = Field(default_factory=list)
    check_diagnosis: List[CheckDiagnosis] = Field(default_factory=list)
    check_targets: List[CheckTarget] = Field(default_factory=list)
    case_id: Optional[str] = None
    step_stage: Optional[str] = None
    failed_checks: Optional[List[StepCheckState]] = None

    ring: Optional[RingState] = None
    strings: List[StringState] = Field(default_factory=list)
    step_completed: Optional[bool] = None
    step_index: Optional[int] = None
    step_count: Optional[int] = None
    step_elapsed_s: Optional[float] = None


class UnityAskResponse(BaseModel):
    answer: str
    retrieval_ms: float
    llm_ms: float
