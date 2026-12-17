// guide-pages.js
// The text of the lab guide on the front wall, and the controller notes on the other walls

export const LAB_GUIDE_PAGES = [
  {
    step: 'WELCOME',
    title: 'Vector Addition of Forces',
    body:
      'PHYS 124, Experiment 5.\n' +
      'You balance several pulls on one ring. Hang masses on strings that run over pulleys, ' +
      'then pull with a spring scale until the ring sits around the post.\n' +
      'Use Next and Prev below to read this guide.',
  },
  {
    step: 'CONTROLS (DESKTOP)',
    title: 'Mouse and keys',
    body:
      'Left-drag a part to move it.\n' +
      'Hold Shift while you drag to lift a part up or down.\n' +
      'Arrow keys or the arrow buttons turn the view. The mouse wheel or + and - zoom.\n' +
      'Case A to D (top left) sets up a case. Reset parts puts every part back.',
  },
  {
    step: 'EQUIPMENT 1 OF 4',
    title: 'The force table',
    body:
      'The table is marked every 0.5 degrees. The post stands in the exact centre.\n' +
      'Angles: 0° is toward you, 90° is on your left, 180° is away from you and 270° is on your right.\n' +
      'The table is already level.',
  },
  {
    step: 'EQUIPMENT 2 OF 4',
    title: 'The ring and the strings',
    body:
      'The black nylon string has several arms. One end of each arm is tied to the common ring ' +
      'around the post. The other end has a loop for a hooked mass.\n' +
      'The post is exactly at the centre of the ring when the pulls on the ring add up to 0 N.',
  },
  {
    step: 'EQUIPMENT 3 OF 4',
    title: 'The pulleys',
    body:
      'Up to three pulleys clamp to the table rim, at any angle. Drag a pulley along the rim. ' +
      'It snaps every 5 degrees.\n' +
      'Make sure each pulley is at the correct angle.\n' +
      'The string runs over the wheel, so the tension in an arm stays the same.',
  },
  {
    step: 'EQUIPMENT 4 OF 4',
    title: 'Hooked masses and the spring scale',
    body:
      'Hooked masses are 50 g, 100 g and 200 g. A hanging mass pulls on its string with a force ' +
      'equal to its weight. Each case uses a mix: 150 g is 100 g + 50 g.\n' +
      'The spring scale reads the pull directly in N, from 0 to 6 N. Read the mark under the ' +
      'centre line of the black tab. Here the scale is already set to 0 N.',
  },
  {
    step: 'DATA',
    title: 'Table 1: the four cases',
    body:
      'A:  30° with 200 g, and 120° with 200 g\n' +
      'B:  30° with 200 g, and 80° with 150 g\n' +
      'C:  5° with 200 g, and 95° with 150 g\n' +
      'D:  40° with 100 g, 100° with 200 g, and 235° with 300 g\n' +
      'You need data from all four cases.',
  },
  {
    step: 'CASE A, STEP 1',
    title: 'Set the pulleys',
    body:
      'Press Case A (top left).\n' +
      'Drag pulley 1 to 30° and pulley 2 to 120°. Read the angle on the marks of the table.',
  },
  {
    step: 'CASE A, STEP 2',
    title: 'Hang the masses',
    body:
      'Take a 200 g mass from the bench. Drop it next to the hook of a pulley and it snaps on. ' +
      'Do the same for the second pulley.\n' +
      'The masses pull the ring toward the pulleys, so the ring slides away from the post.',
  },
  {
    step: 'CASE A, STEP 3',
    title: 'Pull with the spring scale',
    body:
      'Press and hold the left button on the spring scale and drag it. Its hook clips onto the third ' +
      'string, and it lifts to table height.\n' +
      'Pull it away from the table, on the side opposite to where the ring slid.\n' +
      'The string cannot stretch. Once it is tight, more pulling stretches the spring and the ' +
      'tab moves. Keep going until the ring sits around the post.',
  },
  {
    step: 'CASE A, STEP 4',
    title: 'Read and record',
    body:
      'When the ring is centred on the post, read the scale to the nearest mark. Write the force ' +
      'and the angle in Table 1.\n' +
      'The ring may move a little, and the tab may too. That is normal.\n' +
      'Then do Cases B, C and D the same way.',
  },
  {
    step: 'HELP',
    title: 'If something goes wrong',
    body:
      'Reset parts puts every part back.\n' +
      'The scale shows 6 N at most. You cannot pull the string longer than it is.\n' +
      'If a pulley will not move, another pulley is too close. Keep 10 degrees between pulleys.\n' +
      'Let go of the scale and the string pulls it back in. The reading drops to 0 N.',
  },
];

// Notes for the side and back walls. They only show inside a VR session.
export const WALL_NOTES = {
  left: {
    title: 'Controllers: pointing',
    body:
      'Point a controller at the guide on the front wall. A beam shows where you point.\n' +
      'Pull the trigger (index finger) to press Next or Prev.\n' +
      'Moving the lab parts in VR is not finished in this build. Use the desktop version for the lab work.',
  },
  right: {
    title: 'Controllers: moving',
    body:
      'Left thumbstick: walk around the room.\n' +
      'Right thumbstick, left or right: turn.\n' +
      'Right thumbstick pulled back: aim a teleport. Let go to jump to the spot.\n' +
      'Right A button: jump.',
  },
  back: {
    title: 'Hands and leaving',
    body:
      'Hand tracking: put the controllers down and show your hands. They appear as blue gloves. ' +
      'Pinch your thumb and index finger to press, like the trigger.\n' +
      'To leave VR, press Exit to Browser on the panel by the front wall, or use the Meta button ' +
      'on your controller.',
  },
};

/** Keeps a page number inside the guide. */
export function clampPage(page) {
  return Math.min(Math.max(page, 0), LAB_GUIDE_PAGES.length - 1);
}
