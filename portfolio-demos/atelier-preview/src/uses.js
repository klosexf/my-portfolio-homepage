// Short task names connect the cover, the running title and the directory.
// The directory and the paintings follow this order, independent of the gallery.
export const uses = {
  uipicks:  { task: '找设计参考', next: '看她收藏设计参考' },
  repaste:  { task: '找回复制记录', next: '看他找回地址' },
  wtd:      { task: '管理桌面待办', next: '试着勾掉待办' },
  timeglow: { task: '统计应用用时', next: '查看用时明细' },
  readless: { task: '朗读选中文字', next: '体验选文朗读' },
  mindmap:  { task: '文档转导图', next: '看议事录变成导图' },
}

export function exhibitionCatalog(products) {
  return Object.fromEntries(Object.entries(uses).map(([key, use]) => [key, { ...products[key], ...use }]))
}
