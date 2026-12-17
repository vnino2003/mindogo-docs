// The four documentation statuses. Every badge on the site uses one of these.
// Use them to say how much of a statement is real today, not as decoration.

export const statuses = {
  existing: {
    label: 'Existing prototype',
    short: 'Existing',
    text: 'Built and documented from the prototype\'s firmware, PCB, casing files and photos.',
  },
  proposed: {
    label: 'Proposed for MindoGo',
    short: 'Proposed',
    text: 'Part of the MindoGo design. Not built or tested yet.',
  },
  verify: {
    label: 'Needs verification',
    short: 'Verify',
    text: 'An estimate, assumption or open item that still has to be measured, tested or confirmed.',
  },
  future: {
    label: 'Future concept',
    short: 'Future',
    text: 'An idea for a later phase. Not part of the first MindoGo release.',
  },
}

export const statusOrder = ['existing', 'proposed', 'verify', 'future']
