import { useRef, useState } from 'react';
import type { Gender } from '../../types';
import type { ParsedStudentRow } from '../../utils/studentImport';
import { downloadImportTemplate, parseExcelFile } from '../../utils/studentImport';

interface BulkExcelImportFormProps {
  existingNames: string[];
  onImport: (rows: ParsedStudentRow[]) => void;
  onCancel: () => void;
}

export default function BulkExcelImportForm({
  existingNames,
  onImport,
  onCancel,
}: BulkExcelImportFormProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<ParsedStudentRow[]>([]);
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');

  const existingSet = new Set(existingNames.map((n) => n.trim()));

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setError('');
    setPreview([]);
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext ?? '')) {
      setError('请上传 Excel 文件（.xlsx / .xls / .csv）');
      return;
    }
    try {
      const rows = await parseExcelFile(file);
      if (rows.length === 0) {
        setError('未识别到学生，请确认表头包含「姓名」「性别」列');
        return;
      }
      setFileName(file.name);
      setPreview(rows);
    } catch {
      setError('文件解析失败，请检查格式后重试');
    }
  };

  const newRows = preview.filter((r) => !existingSet.has(r.name));
  const duplicateCount = preview.length - newRows.length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-muted">
        上传班级花名册，自动识别 <strong>姓名</strong> 与 <strong>性别</strong>。宠物类型与昵称将自动分配。
      </p>

      <button
        type="button"
        onClick={downloadImportTemplate}
        className="text-sm font-semibold text-brand-600 underline-offset-2 hover:underline"
      >
        下载 Excel 模板
      </button>

      <div
        className="cursor-pointer rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/40 px-4 py-8 text-center transition hover:border-brand-400 hover:bg-brand-50/70"
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
        />
        <p className="text-3xl">📊</p>
        <p className="mt-2 font-semibold text-ink">点击上传 Excel 表格</p>
        <p className="mt-1 text-xs text-ink-muted">支持 .xlsx / .xls / .csv</p>
        {fileName && <p className="mt-2 text-sm text-brand-600">已选：{fileName}</p>}
      </div>

      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      {preview.length > 0 && (
        <div className="rounded-2xl border border-brand-100 bg-white/80 p-3">
          <p className="mb-2 text-sm font-bold text-ink">
            识别预览 · 共 {preview.length} 人
            {duplicateCount > 0 && (
              <span className="ml-2 font-normal text-ink-muted">（{duplicateCount} 人已存在将跳过）</span>
            )}
          </p>
          <div className="max-h-48 overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-ink-muted">
                  <th className="pb-2 pr-2">姓名</th>
                  <th className="pb-2">性别</th>
                  <th className="pb-2">状态</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row) => {
                  const dup = existingSet.has(row.name);
                  return (
                    <tr key={`${row.name}-${row.rowIndex}`} className="border-t border-brand-50">
                      <td className="py-1.5 pr-2 font-medium text-ink">{row.name}</td>
                      <td className="py-1.5">{row.gender as Gender}</td>
                      <td className="py-1.5 text-xs text-ink-muted">{dup ? '已存在' : '将添加'}</td>
                    </tr>
                  );
                })}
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
          disabled={newRows.length === 0}
          onClick={() => onImport(newRows)}
          className="flex-1 rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 py-3 font-bold text-white shadow-md disabled:opacity-40"
        >
          导入 {newRows.length} 人
        </button>
      </div>
    </div>
  );
}
