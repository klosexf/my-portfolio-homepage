// The root page, the editable template and the single-file preview have
// different base URLs. The packed preview supplies its own documents.
const files = ATELIER_ASSETS
export function assetURL(key) {
  return new URL(files[key], document.documentElement.dataset.source || document.baseURI).href
}

export async function readDemo(key) {
  if (window.atelierFiles) return window.atelierFiles[key]
  const response = await fetch(assetURL(key))
  if (!response.ok) throw new Error('无法加载演示 ' + key + ' (' + response.status + ')')
  return response.text()
}

// Three sizes a texture from the image's intrinsic dimensions. Keep the
// decoded texture source independent of the CSS crop and the static fallback.
export async function painting(img) {
  const source = new Image()
  source.fetchPriority = img.fetchPriority
  source.src = img.dataset.src || img.src
  await source.decode()
  return source
}

export async function reveal(img) {
  if (img.dataset.src && (!img.getAttribute('src') || (img.complete && !img.naturalWidth)))
    img.src = img.dataset.src
  await img.decode()
}
