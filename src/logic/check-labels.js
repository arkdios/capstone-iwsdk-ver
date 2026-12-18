// check-labels.js
// Short HUD text for one judge check, for example "Pulley 2 at 120° (now 135°)".
// Pure: no engine imports.

// "pulley-2" -> "Pulley 2"
function pulleyName(subject) {
  return subject.replace('pulley-', 'Pulley ');
}

// 0.15 kg -> "150 g"
function grams(kg) {
  return `${Math.round(kg * 1000)} g`;
}

// " (now 35°)" for a failed check, nothing for a passed one.
function nowNote(check, text) {
  return check.passed ? '' : ` (now ${text})`;
}

/**
 * @param {{id: string, passed: boolean, actual: number, limit: number, subject: string, target?: number}} check
 * @returns {string}
 */
export function checkLabel(check) {
  const { id } = check;
  if (id.endsWith('-clamped')) return `${pulleyName(check.subject)} clamped`;
  if (id.endsWith('-angle')) {
    return `${pulleyName(check.subject)} at ${check.target}°${nowNote(check, `${Math.round(check.actual)}°`)}`;
  }
  if (id.endsWith('-mass')) {
    const want = check.target > 0 ? `carries ${grams(check.target)}` : 'carries no mass';
    return `${pulleyName(check.subject)} ${want}${nowNote(check, grams(check.actual))}`;
  }
  switch (id) {
    case 'scale-attached':
      return 'Scale string tied to the ring';
    case 'scale-pulling':
      return `Spring scale pulling${nowNote(check, `${check.actual.toFixed(2)} N`)}`;
    case 'ring-centred':
      return `Ring on the post, within ${check.limit} mm${nowNote(check, `${Math.round(check.actual)} mm`)}`;
    case 'ring-stable':
      return 'Ring still for 1 second';
    case 'measurement-recorded':
      return 'Measurement recorded';
    default:
      return id;
  }
}
