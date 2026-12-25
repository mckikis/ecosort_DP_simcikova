// ocr textu z obalu (baterie, ziarovky, recyklacne symboly); kniznica sa nacita az ked ju pouzivatel pouzije
export async function readText(canvas: HTMLCanvasElement, lang = 'slk+eng'): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(lang)
  try {
    const { data } = await worker.recognize(canvas)
    return data.text.trim()
  } finally {
    await worker.terminate()
  }
}
