import * as XLSX from 'xlsx';
import type { Gender } from '../types';

export interface ParsedStudentRow {
  name: string;
  gender: Gender;
  rowIndex: number;
}

const NAME_HEADERS = ['姓名', '名字', '学生姓名', 'name', 'student'];
const GENDER_HEADERS = ['性别', 'gender', 'sex'];

export function parseGender(raw: unknown): Gender | null {
  if (raw == null) return null;
  const s = String(raw).trim().toLowerCase();
  if (!s) return null;
  if (['男', '男生', 'm', 'male', '1', 'boy'].includes(s)) return '男';
  if (['女', '女生', 'f', 'female', '2', 'girl'].includes(s)) return '女';
  if (s.includes('男')) return '男';
  if (s.includes('女')) return '女';
  return null;
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => String(h ?? '').trim().toLowerCase());
  for (const c of candidates) {
    const idx = normalized.findIndex((h) => h === c.toLowerCase() || h.includes(c.toLowerCase()));
    if (idx >= 0) return idx;
  }
  return -1;
}

function parseSheetRows(rows: unknown[][]): ParsedStudentRow[] {
  if (rows.length === 0) return [];

  const headerRow = rows[0].map((c) => String(c ?? '').trim());
  let nameCol = findColumnIndex(headerRow, NAME_HEADERS);
  let genderCol = findColumnIndex(headerRow, GENDER_HEADERS);
  let startRow = 1;

  if (nameCol < 0) {
    nameCol = 0;
    genderCol = genderCol >= 0 ? genderCol : 1;
    startRow = 0;
  }

  const result: ParsedStudentRow[] = [];
  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;
    const name = String(row[nameCol] ?? '').trim();
    if (!name || name === '姓名' || name.toLowerCase() === 'name') continue;
    const gender = parseGender(row[genderCol]) ?? '男';
    result.push({ name, gender, rowIndex: i + 1 });
  }
  return result;
}

export async function parseExcelFile(file: File): Promise<ParsedStudentRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' }) as unknown[][];
  return parseSheetRows(rows);
}

const NON_NAME_WORDS = new Set([
  '姓名',
  '名字',
  '序号',
  '学号',
  '班级',
  '学生',
  '男生',
  '女生',
  '男',
  '女',
  '合计',
  '总计',
  '备注',
  '人数',
  '编号',
  '名单',
  '花名册',
]);

/** OCR 常在中文字符间插入空格，先合并 */
function normalizeOcrText(text: string): string {
  let t = text.replace(/\r/g, '');
  for (let i = 0; i < 8; i++) {
    t = t.replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2');
  }
  return t;
}

function isLikelyName(token: string): boolean {
  if (!token || NON_NAME_WORDS.has(token)) return false;
  if (/^\d+$/.test(token)) return false;
  if (!/^[\u4e00-\u9fff·]{2,4}$/.test(token)) return false;
  return true;
}

function parseLine(line: string, rowIndex: number): ParsedStudentRow | null {
  const parts = line.split(/[\t|,，、|/\s]+/).filter(Boolean);
  if (parts.length === 0) return null;

  let name = '';
  let gender: Gender = '男';

  if (parts.length === 1) {
    const g = parseGender(parts[0]);
    if (g) return null;
    name = parts[0];
  } else {
    const last = parts[parts.length - 1];
    const gLast = parseGender(last);
    const gFirst = parseGender(parts[0]);
    if (gLast) {
      gender = gLast;
      name = parts.slice(0, -1).join('');
    } else if (gFirst && parts.length >= 2) {
      gender = gFirst;
      name = parts.slice(1).join('');
    } else {
      name = parts[0];
      gender = parseGender(parts[1]) ?? parseGender(parts[parts.length - 1]) ?? '男';
    }
  }

  name = name.replace(/^\d+[.、.)）\]\s]*/, '').trim();
  if (!isLikelyName(name)) return null;
  return { name, gender, rowIndex };
}

/** 从整段 OCR 文本中提取 2–4 字中文姓名（表格识别失败时的兜底） */
function parseNamesFallback(text: string): ParsedStudentRow[] {
  const tokens = text.match(/[\u4e00-\u9fff]{2,4}/g) ?? [];
  const result: ParsedStudentRow[] = [];
  const seen = new Set<string>();
  let rowIndex = 0;

  for (const token of tokens) {
    if (!isLikelyName(token)) continue;
    const key = token.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    rowIndex++;
    result.push({ name: token, gender: '男', rowIndex });
  }
  return result;
}

export function parseTextRoster(text: string): ParsedStudentRow[] {
  const normalized = normalizeOcrText(text);
  const lines = normalized
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const result: ParsedStudentRow[] = [];
  let rowIndex = 0;

  for (const line of lines) {
    rowIndex++;
    const row = parseLine(line, rowIndex);
    if (row) result.push(row);
  }

  const seen = new Set<string>();
  const deduped = result.filter((r) => {
    const key = r.name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  if (deduped.length >= 2) return deduped;
  const fallback = parseNamesFallback(normalized);
  if (fallback.length > deduped.length) return fallback;
  return deduped;
}

/** 供用户排查：截取 OCR 原文前几行 */
export function summarizeOcrText(text: string, maxLen = 120): string {
  const compact = normalizeOcrText(text).replace(/\n+/g, ' ').trim();
  if (compact.length <= maxLen) return compact;
  return `${compact.slice(0, maxLen)}…`;
}

export function downloadImportTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    ['姓名', '性别'],
    ['张三', '男'],
    ['李四', '女'],
  ]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '学生名单');
  XLSX.writeFile(wb, '宠物伴读-学生导入模板.xlsx');
}
