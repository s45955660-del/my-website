import workerUrl from 'tesseract.js/dist/worker.min.js?url';
import coreUrl from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';

export type OcrProgress = {
  stage: 'loading' | 'recognizing' | 'parsing';
  message: string;
  progress?: number;
};

function describeOcrError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/fetch|network|failed to load|load/i.test(msg)) {
    return '识别模型下载失败，请检查网络后重试（首次使用需联网下载中文模型）';
  }
  if (/worker/i.test(msg)) {
    return '识别引擎启动失败，请刷新页面后重试';
  }
  return `识别失败：${msg || '未知错误'}`;
}

export async function recognizeRosterText(
  file: File | Blob,
  onProgress?: (p: OcrProgress) => void
): Promise<string> {
  onProgress?.({
    stage: 'loading',
    message: '正在加载识别引擎（首次约 10–30 秒，需联网）…',
    progress: 0,
  });

  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('chi_sim', 1, {
    workerPath: workerUrl,
    corePath: coreUrl,
    logger: (m) => {
      if (m.status === 'loading tesseract core') {
        onProgress?.({
          stage: 'loading',
          message: '加载识别引擎…',
          progress: m.progress,
        });
      } else if (m.status === 'loading language traineddata') {
        onProgress?.({
          stage: 'loading',
          message: '下载中文模型…',
          progress: m.progress,
        });
      } else if (m.status === 'recognizing text') {
        onProgress?.({
          stage: 'recognizing',
          message: '正在识别名单文字…',
          progress: m.progress,
        });
      }
    },
  });

  try {
    const {
      data: { text },
    } = await worker.recognize(file);
    return text;
  } catch (err) {
    throw new Error(describeOcrError(err));
  } finally {
    await worker.terminate();
  }
}

export function isSupportedRosterImage(file: File): { ok: true } | { ok: false; reason: string } {
  if (file.type.startsWith('image/')) return { ok: true };
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (['heic', 'heif'].includes(ext)) {
    return { ok: false, reason: 'HEIC 格式暂不支持，请在相册里「存储为 JPEG」或截图后再上传' };
  }
  if (['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif'].includes(ext)) return { ok: true };
  return { ok: false, reason: '请上传 JPG、PNG 等常见图片格式' };
}
