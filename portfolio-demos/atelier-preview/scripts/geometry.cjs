const ort = require('onnxruntime-node'),
  fs = require('fs'),
  jpeg = require('jpeg-js')
const root = require('node:path').resolve(__dirname, '..')
async function sample() {
  const keys = process.argv.slice(2)
  if (
    !keys.length ||
    keys.some((key) => !['inventor', 'archivist', 'coder', 'overture', 'velvet', 'hours', 'proofs', 'council'].includes(key))
  ) {
    throw new Error('传入一个或多个画稿名 inventor、archivist、coder、overture、velvet、hours、proofs、council')
  }
  const model = await ort.InferenceSession.create(process.env.ATELIER_DEPTH_MODEL || 'distance.onnx', {
    intraOpNumThreads: 5,
  })
  const w = 896,
    h = 504,
    means = [0.485, 0.456, 0.406],
    sigma = [0.229, 0.224, 0.225]
  for (const key of keys) {
    const { width, height, data } = jpeg.decode(fs.readFileSync(root + '/art/' + key + '.jpg'))
    const input = new Float32Array(w * h * 3)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const x = ((i + 0.5) * width) / w - 0.5,
          y = ((j + 0.5) * height) / h - 0.5,
          a = x % 1,
          b = y % 1
        const p = (Math.floor(y) * width + Math.floor(x)) * 4
        for (let c = 0; c < 3; c++) {
          const t = p + c,
            s = t + 4 * width
          const v =
            (1 - b) * ((1 - a) * data[t] + a * data[t + 4]) + b * ((1 - a) * data[s] + a * data[s + 4])
          input[c * w * h + j * w + i] = (v / 255 - means[c]) / sigma[c]
        }
      }
    const {
      predicted_depth: { data: out },
    } = await model.run({ pixel_values: new ort.Tensor('float32', input, [1, 3, h, w]) })
    const sorted = out.slice().sort()
    const lo = sorted[Math.floor(0.005 * out.length)],
      hi = sorted[Math.floor(0.995 * out.length)]
    console.log(key, lo, hi)
    const grid = Buffer.alloc(224 * 126)
    for (let y = 0; y < 126; y++)
      for (let x = 0; x < 224; x++) {
        let z = 0
        for (let r = 0; r < 4; r++)
          for (let i = 0; i < 4; i++) z += out[(4 * y + r) * w + 4 * x + i] / 16
        grid[224 * y + x] = Math.round(255 * Math.min(1, Math.max(0, (z - lo) / (hi - lo))))
      }
    fs.writeFileSync(root + '/src/geometry/' + key + '.bin', grid)
  }
}
sample()
