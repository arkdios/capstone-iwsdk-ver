// panel-buttons.test.js
// Checks that a 3D panel button gets blue, green or light blue colours, with hover and pressed shades.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUTTON_COLORS, paintButton } from '../src/panel-buttons.js';

function fakeButton() {
  return { props: null, setProperties(props) { this.props = props; } };
}

test('paintButton sets rest, hover and pressed colours', () => {
  const button = fakeButton();
  paintButton(button, 'green');
  assert.equal(button.props.backgroundColor, BUTTON_COLORS.green.rest);
  assert.equal(button.props.hover.backgroundColor, BUTTON_COLORS.green.hover);
  assert.equal(button.props.active.backgroundColor, BUTTON_COLORS.green.pressed);
  assert.equal(button.props.color, '#ffffff');
});

test('an off button is grey and does not light up on hover', () => {
  const button = fakeButton();
  paintButton(button, 'off');
  assert.equal(button.props.backgroundColor, BUTTON_COLORS.off.rest);
  assert.equal(button.props.hover.backgroundColor, BUTTON_COLORS.off.rest);
  assert.equal('disabled' in button.props, false); // Horizon's disabled is not used (see panel-buttons.js)
});

test('no gold left, and a missing button or unknown kind does nothing', () => {
  for (const colors of Object.values(BUTTON_COLORS)) {
    assert.ok(!Object.values(colors).includes('#f5d90a'));
  }
  assert.doesNotThrow(() => paintButton(null, 'blue'));
  const button = fakeButton();
  paintButton(button, 'gold');
  assert.equal(button.props, null);
});
