import { useRef, useState } from 'react';
import type { ParsedStudentRow } from '../../utils/studentImport';
import { parseTextRoster, summarizeOcrText } from '../../utils/studentImport';
import { isSupportedRosterImage, recognizeRosterText, type OcrProgress } from '../../utils/ocrRoster';

interface PhotoRosterImportFormProps {
  existingNames: string[];
  onImport: (rows: ParsedStudentRow[]) => void;
  onCancel: () => void;
}

export default function PhotoRosterImportForm({
  existingNames,
  onImport,
  onCancel,
}: PhotoRosterImportFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ParsedStudentRow[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<OcrProgress | null>(null);
  const [ocrSnippet, setOcrSnippet] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const existingSet = new Set(existingNames.map((n) => n.trim()));

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setError('');
    setPreview([]);
    setOcrSnippet('');
    setProgress(null);

    const supported = isSupportedRosterImage(file);
    if (!supported.ok) {
      setError(supported.reason);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setLoading(true);

    try {
      const text = await recognizeRosterText(file, setProgress);
      setProgress({ stage: 'parsing', message: '正在解析姓名…', progress: 1 });

      const rows = parseTextRoster(text);
      if (rows.length === 0) {
        setOcrSnippet(summarizeOcrText(text));
        setError(
          '未能从照片中识别到学生姓名。请尽量拍正、光线充足，或改用 Excel 导入。'
        );
        return;
      }
      setPreview(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : '识别失败，请换一张更清晰的名单照片重试');
    } finally {
      setLoading(false);
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const newRows = preview.filter((r) => !existingSet.has(r.name));
  const duplicateCount = preview.length - newRows.length;
  const progressPercent = Math.round((progress?.progress ?? 0) * 100);

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">
        拍摄或上传<strong>纸质花名册、屏幕截图</strong>，自动识别姓名（首次需联网下载中文模型，约 10–30 秒）。
      </p>

      <ul className="list-inside list-disc space-y-1 text-xs text-ink-muted">
        <li>推荐 JPG / PNG，文字尽量大、清晰、少反光</li>
        <li>名单尽量拍正，一行一个学生效果最好</li>
        <li>识别后可核对预览，有误可导入后手动改</li>
      </ul>

      <div
        className="cursor-pointer rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/70"
        onClick={() => !loading && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
        <p className="text-3xl">📷</p>
        <p className="mt-2 font-semibold text-ink">
          {loading ? progress?.message ?? '正在识别名单…' : '拍照 / 选择图片'}
        </p>
        <p className="mt-1 text-xs text-ink-muted">尽量拍正、文字清晰</p>
      </div>

      {previewUrl && (
        <img
          src={previewUrl}
          alt="上传预览"
          className="mx-auto max-h-40 rounded-xl border border-brand-100 object-contain"
        />
      )}

      {loading && (
        <div className="space-y-2">
          <div className="h-2 overflow-hidden rounded-full bg-brand-100">
            <div
              className="h-full bg-brand-400 transition-all duration-300"
              style={{ width: `${Math.max(8, progressPercent)}%` }}
            />
          </div>
          <p className="text-center text-xs text-ink-muted">
            {progress?.message ?? '处理中…'}
            {progress?.progress != null && progress.progress > 0 ? ` ${progressPercent}%` : ''}
          </p>
        </div>
      )}

      {error && (
        <div className="space-y-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">
          <p>{error}</p>
          {ocrSnippet && (
            <p className="text-xs text-red-500/90">
              识别到的文字片段：「{ocrSnippet}」— 若完全不对，请换更清晰的照片或改用 Excel。
            </p>
          )}
        </div>
      )}

      {preview.length > 0 && (
        <div className="rounded-2xl border border-brand-100 bg-white/80 p-3">
          <p className="mb-2 text-sm font-bold text-ink">
            识别预览 · 共 {preview.length} 人
            {duplicateCount > 0 && (
              <span className="ml-2 font-normal text-ink-muted">（{duplicateCount} 人已存在将跳过）</span>
            )}
          </p>
          <p className="mb-2 text-xs text-amber-700">请核对识别结果，有误可在导入后手动编辑</p>
          <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-ink-muted">
                  <th className="pb-2 pr-2">姓名</th>
                  <th className="pb-2">性别</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row) => (
                  <tr key={`${row.name}-${row.rowIndex}`} className="border-t border-brand-50">
                    <td className="py-1.5 pr-2 font-medium text-ink">{row.name}</td>
                    <td className="py-1.5">{row.gender}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 rounded-2xl bg-brand-50 py-3 font-bold text-brand-700"
        >
          取消
        </button>
        <button
          type="button"
          disabled={newRows.length === 0 || loading}
          onClick={() => onImport(newRows)}
          className="flex-1 rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 py-3 font-bold text-white shadow-md disabled:opacity-40"
        >
          导入 {newRows.length} 人
        </button>
      </div>
    </div>
  );
}
