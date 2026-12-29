// Opens correctly in Excel; text that looks like a formula is neutralised.
export function downloadCsv(name, headings, rows) {
  const cell = (v) => `"${String(v ?? '').replace(/^([=+@]|-(?!\d))/, "'$1").replace(/"/g, '""')}"`
  const text = '\ufeff' + [headings, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${name}-${new Date().toLocaleDateString('en-CA')}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
