// narratorQuips.js
// Snarky one-liners shown as a caption under the reveal image. Pure data + a
// random picker, mirroring the shape of prompts.js. All original.

const quips = [
  'The people have spoken, and they should be ashamed.',
  'Democracy has failed us all once again.',
  'A bold choice that somehow paid off.',
  'Future historians will have questions.',
  'And the crowd goes... mildly concerned.',
  'This is why the aliens won’t talk to us.',
  'Somewhere, a teacher just gave up.',
  'Truly the answer no one needed.',
  'A masterpiece, if you squint and forget your standards.',
  'The votes are in and so are the regrets.',
  'We asked for comedy and got a cry for help.',
  'Bold. Wrong. But bold.',
  'That one’s going on the fridge of shame.',
  'Science cannot explain this, and neither can we.',
  'A decision was made. That is all we can confirm.',
  'The room has spoken; the room is not okay.',
  'Honestly? We respect the commitment to the bit.',
  'And THAT is how legends are forgotten.',
  'Proof that voting should require a license.',
  'Chef’s kiss, if the chef had given up entirely.',
];

function pickQuip() {
  return quips[Math.floor(Math.random() * quips.length)];
}

module.exports = { quips, pickQuip };
