// Editable companion to the fixed walkthrough. Edits live only in this page.
(() => {
  const launch = document.querySelector('[data-map-example]')
  const example = document.createElement('dialog')
  example.id = 'map-example'
  example.setAttribute('aria-labelledby', 'example-title')
  example.innerHTML = `
    <div class="example-header">
      <h2 id="example-title">体验示例导图</h2>
      <button type="button" aria-label="关闭示例" autofocus>×</button>
    </div>
    <p>点击分支可以收起或展开，点文字直接修改。</p>
    <form>
      <h3>产品经理的工作系统</h3>
      <div class="branches"></div>
      <div class="example-footer">
        <span>修改仅在本页保留，刷新后恢复。</span>
        <button type="reset" disabled>重置示例</button>
      </div>
    </form>`
  document.body.append(example)
  const form = example.querySelector('form')
  const reset = form.querySelector('[type=reset]')
  const branches = [
    ['现实挑战', '责任与权力错配', '信息与会议过载'],
    ['工作方法', '异步沟通', '当场完成行动项'],
    ['长期积累', '保护专注时间', '沉淀可复用流程'],
  ]
  const groups = branches.map(([title, ...leaves]) => {
    const branch = document.createElement('details')
    branch.open = true
    const label = document.createElement('summary')
    label.textContent = title
    branch.append(label)
    leaves.forEach((text, i) => {
      const input = document.createElement('input')
      input.setAttribute('aria-label', title + '，节点 ' + (i + 1))
      input.maxLength = 20
      input.defaultValue = text
      input.addEventListener('focus', () => input.select())
      input.addEventListener('blur', () => {
        input.value = input.value.trim() || input.defaultValue
        sync()
      })
      branch.append(input)
    })
    form.querySelector('.branches').append(branch)
    return branch
  })
  function sync() {
    reset.disabled = groups.every(group => group.open) &&
      [...form.querySelectorAll('input')].every(field => field.value === field.defaultValue)
  }
  for (const group of groups) group.addEventListener('toggle', sync)
  form.oninput = sync
  form.onreset = () => {
    groups.forEach(group => { group.open = true })
    reset.disabled = true
  }
  form.onsubmit = event => event.preventDefault()
  form.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && event.target.matches('input')) {
      event.preventDefault()
      event.target.blur()
    }
  }
  launch.onclick = () => example.showModal()
  example.querySelector('.example-header button').onclick = () => example.close()
})()
