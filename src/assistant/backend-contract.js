// backend-contract.js

export const REQUIRED_REQUEST_KEYS = [
  'session_id',
  'request_id',
  'condition',
  'question_type',
  'question',
  't_ms',
  'current_step',
  'previous_step',
  'previous_action',
  'held_object',
  'selected_object',
  'ring_position',
  'pulleys',
  'masses',
  'spring_scale',
  'recent_events',
  'perf',
];

export const CONDITIONS = ['question_only', 'current_state', 'state_and_history'];
export const QUESTION_TYPES = ['what_next', 'what_is_this', 'why_happening', 'how_affects_equation'];
