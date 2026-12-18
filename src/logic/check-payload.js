// check-payload.js
// Turns the checks of one stage into the lists that go to the backend, ported from the Unity build
// (CheckPayloadBuilder.cs). The snake_case names are the backend wire format (FastAPI schema): keep them.
// A step that is done reports no failed checks, even when a check of an earlier moment failed
// (the equilibrium step stays done once a measurement was held).

// The checks that do not pass, in their original order.
function failedOnly(checks) {
  return checks.filter((check) => !check.passed);
}

// failed_checks: one entry for each failed check. Empty when the step is done.
export function failedChecks(checks, stepDone = false) {
  if (stepDone) return [];
  return failedOnly(checks).map((check) => ({
    id: check.id,
    actual: check.actual,
    limit: check.limit,
    unit: check.unit,
  }));
}

// passed_checks: the ids of the checks that pass.
export function passedIds(checks) {
  return checks.filter((check) => check.passed).map((check) => check.id);
}

// check_diagnosis: for each failed check, the part and what is wrong, as codes. No numbers. Hint level 2 and 3.
export function diagnosis(checks, stepDone = false) {
  if (stepDone) return [];
  return failedOnly(checks).map((check) => ({
    id: check.id,
    object_id: check.subject ?? '',
    diagnosis: check.diagnosis ?? '',
  }));
}

// check_targets: for each failed check that has a case value, the value and the signed error. Hint level 3 only.
export function targets(checks, stepDone = false) {
  if (stepDone) return [];
  return failedOnly(checks)
    .filter((check) => check.target !== undefined)
    .map((check) => ({
      id: check.id,
      case_value: check.target,
      error: check.error,
      unit: check.unit,
    }));
}
