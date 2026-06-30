import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import Modal from '../ui/Modal';
import { AddStudentForm, type StudentFormData } from '../modals/StudentForms';
import BulkExcelImportForm from '../modals/BulkExcelImportForm';
import PhotoRosterImportForm from '../modals/PhotoRosterImportForm';
import type { ParsedStudentRow } from '../../utils/studentImport';

type ImportMode = 'manual' | 'excel' | 'photo' | null;

interface AddStudentMenuProps {
  existingNames: string[];
  onManualAdd: (data: StudentFormData) => void;
  onBulkImport: (rows: ParsedStudentRow[]) => void;
  externalManualTrigger?: number;
}

export default function AddStudentMenu({
  existingNames,
  onManualAdd,
  onBulkImport,
  externalManualTrigger = 0,
}: AddStudentMenuProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ImportMode>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [menuPos, setMenuPos] = useState({ top: 0, right: 0 });

  useEffect(() => {
    if (externalManualTrigger > 0) setMode('manual');
  }, [externalManualTrigger]);

  useEffect(() => {
    if (!open) return;

    const updatePos = () => {
      const rect = btnRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    };

    updatePos();
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);

    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target)) return;
      const menu = document.getElementById('add-student-menu-dropdown');
      if (menu?.contains(target)) return;
      setOpen(false);
    };

    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  const pick = (next: ImportMode) => {
    setOpen(false);
    setMode(next);
  };

  const closeModal = () => setMode(null);

  const dropdown =
    open && typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            <motion.div
              id="add-student-menu-dropdown"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="fixed z-[180] w-56 overflow-hidden rounded-2xl border border-white/70 bg-white/95 py-1 shadow-xl backdrop-blur-md"
              style={{ top: menuPos.top, right: menuPos.right }}
            >
              <button
                type="button"
                onClick={() => pick('excel')}
                className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-brand-50"
              >
                <span className="text-xl">📊</span>
                <span>
                  <span className="block text-sm font-bold text-ink">表格批量导入</span>
                  <span className="block text-xs text-ink-muted">上传 Excel 识别姓名性别</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => pick('photo')}
                className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-brand-50"
              >
                <span className="text-xl">📷</span>
                <span>
                  <span className="block text-sm font-bold text-ink">拍照识别导入</span>
                  <span className="block text-xs text-ink-muted">拍摄名单自动 OCR</span>
                </span>
              </button>
              <div className="mx-3 border-t border-brand-100" />
              <button
                type="button"
                onClick={() => pick('manual')}
                className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-brand-50"
              >
                <span className="text-xl">✏️</span>
                <span>
                  <span className="block text-sm font-bold text-ink">手动添加学生</span>
                  <span className="block text-xs text-ink-muted">逐个填写宠物信息</span>
                </span>
              </button>
            </motion.div>
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-2xl font-bold leading-none text-white shadow-sm backdrop-blur-sm ring-1 ring-white/30 transition hover:bg-white/30"
        aria-label="添加学生"
        aria-expanded={open}
      >
        +
      </button>

      {dropdown}

      <Modal open={mode === 'manual'} onClose={closeModal} title="手动添加学生">
        <AddStudentForm
          onSubmit={(data) => {
            onManualAdd(data);
            closeModal();
          }}
        />
      </Modal>

      <Modal open={mode === 'excel'} onClose={closeModal} title="表格批量导入" wide>
        <BulkExcelImportForm
          existingNames={existingNames}
          onImport={(rows) => {
            onBulkImport(rows);
            closeModal();
          }}
          onCancel={closeModal}
        />
      </Modal>

      <Modal open={mode === 'photo'} onClose={closeModal} title="拍照识别导入" wide>
        <PhotoRosterImportForm
          existingNames={existingNames}
          onImport={(rows) => {
            onBulkImport(rows);
            closeModal();
          }}
          onCancel={closeModal}
        />
      </Modal>
    </>
  );
}
