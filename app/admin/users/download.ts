/**
 * Browser side of the admin CSV exports (Users and Audit log). The server builds the file from the
 * whole filtered result and says in headers how many rows it holds; this saves the file and hands
 * those numbers back so the screen can say exactly what was exported.
 */
export type CsvDownload = {
  /** Rows in the file. */
  rows: number
  /** Rows that matched on the server. More than `rows` when the export was cut short. */
  total: number
  truncated: boolean
  fileName: string
}

export async function downloadCsv(url: string, fallbackName: string): Promise<CsvDownload> {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as { error?: string }
    throw new Error(payload.error || `The export failed (status ${response.status}).`)
  }

  const blob = await response.blob()
  const rows = Number(response.headers.get('X-Export-Rows') ?? '0') || 0
  const total = Number(response.headers.get('X-Export-Total') ?? String(rows)) || rows
  const truncated = response.headers.get('X-Export-Truncated') === 'true'
  const fileName = /filename="([^"]+)"/.exec(response.headers.get('Content-Disposition') ?? '')?.[1] ?? fallbackName

  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoked a moment later: some browsers start the download after click() returns.
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)

  return { rows, total, truncated, fileName }
}
