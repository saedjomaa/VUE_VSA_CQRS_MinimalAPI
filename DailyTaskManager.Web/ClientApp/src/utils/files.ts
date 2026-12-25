/** 512 → "512 B", 20480 → "20 KB", 1572864 → "1.5 MB". */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Saves bytes we already have in memory as a file in the user's Downloads folder. */
export function saveFile(content: Blob, fileName: string): void {
  // The browser has no "save this" function. The usual way: a temporary address for the bytes ("blob:..."),
  // and a link with "download" that we click ourselves.
  const url = URL.createObjectURL(content)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()

  // The address keeps the bytes in memory until we give it back. A moment later, so the download can start.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
