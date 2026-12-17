import Theatre from '@theatre/core'
const { getProject } = Theatre

// Distances are world units. One measure links each pair of resting compositions.
const cues = {
  // The camera does not reverse direction under the sheet. Each cut is
  // made only when its shot is entirely out of the viewport.
  dolly: [
    [0, 0],
    [0.916, 1.46],
    [0.99, 1.46],
    [1, 0],
    [1.98, 0.32],
    [2, 0],
  ],
  incoming: [
    [0, 0.84],
    [0.41, 0.84],
    [0.986, 0],
    [1, 0],
    [1.024, 0.58],
    [2, 0],
  ],
  roll: [
    [0, 0],
    [0.74, -0.006],
    [1, 0],
    [1.47, 0.004],
    [2, 0],
  ],
  brass: [
    [0, 0],
    [0.725, 2.67],
    [1, 2.67],
    [2, 0],
  ],
}
function compose() {
  const tracks = { trackIdByPropPath: {}, trackData: {} }
  for (const [key, points] of Object.entries(cues)) {
    tracks.trackIdByPropPath[JSON.stringify([key])] = key
    tracks.trackData[key] = {
      type: 'BasicKeyframedTrack',
      __debugName: 'Exhibition:' + key,
      keyframes: points.map(([position, value], i) => ({
        id: key + i,
        position,
        value,
        connectedRight: true,
        type: 'bezier',
        handles: [0.65, 1, 0.35, 0],
      })),
    }
  }
  return {
    definitionVersion: '0.4.0',
    revisionHistory: ['atelier-1'],
    sheetsById: {
      Folio: {
        staticOverrides: { byObject: {} },
        sequence: {
          type: 'PositionalSequence',
          length: 2,
          subUnitsPerUnit: 60,
          tracksByObject: { Lens: tracks },
        },
      },
    },
  }
}
export function makeScore() {
  const project = getProject('Everyday Inventions', { state: compose() })
  const sheet = project.sheet('Folio')
  const lens = sheet.object('Lens', Object.fromEntries(Object.keys(cues).map((k) => [k, cues[k][0][1]])))
  lens.onValuesChange(() => {}) // Keep the derivation hot while scrubbing.
  return (at) => {
    sheet.sequence.position = at
    return lens.value
  }
}
