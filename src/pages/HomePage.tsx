import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import AddStudentMenu from '../components/home/AddStudentMenu';
import ClassOverviewBanner from '../components/home/ClassOverviewBanner';
import PetCard from '../components/home/PetCard';
import QuickEntryFab from '../components/home/QuickEntryFab';
import QuickEntryTable from '../components/home/QuickEntryTable';
import BatchFeedReport from '../components/pet/BatchFeedReport';
import type { StudentFormData } from '../components/modals/StudentForms';
import { Toast } from '../components/ui/Modal';
import Modal from '../components/ui/Modal';
import { useApp, type BatchFeedSummary } from '../context/AppContext';
import { playSound } from '../utils/sound';
import { getTeacherClassLabel } from '../utils/session';
import type { ParsedStudentRow } from '../utils/studentImport';

export default function HomePage() {
  const { students, adoptStudent, adoptStudentsBatch } = useApp();
  const [showQuickEntry, setShowQuickEntry] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [celebrateMap, setCelebrateMap] = useState<Record<string, number>>({});
  const [upgradePulseIds, setUpgradePulseIds] = useState<string[]>([]);
  const [batchReport, setBatchReport] = useState<BatchFeedSummary | null>(null);
  const [showBatchReport, setShowBatchReport] = useState(false);
  const [manualTrigger, setManualTrigger] = useState(0);

  const existingNames = students.map((s) => s.name);

  useEffect(() => {
    if (Object.keys(celebrateMap).length === 0) return;
    const t = setTimeout(() => setCelebrateMap({}), 2500);
    return () => clearTimeout(t);
  }, [celebrateMap]);

  useEffect(() => {
    if (upgradePulseIds.length === 0) return;
    const t = setTimeout(() => setUpgradePulseIds([]), 3200);
    return () => clearTimeout(t);
  }, [upgradePulseIds]);

  const handleFeedComplete = (summary: BatchFeedSummary, message: string) => {
    const map: Record<string, number> = {};
    const upgrades: string[] = [];
    summary.results.forEach((r) => {
      if (r.weeklyFood > 0) map[r.studentId] = r.weeklyFood;
      if (r.stageUpgraded) upgrades.push(r.studentId);
    });
    setCelebrateMap(map);
    setUpgradePulseIds(upgrades);
    setShowQuickEntry(false);
    setToast(message);
    setTimeout(() => setToast(null), 3500);

    if (summary.fedCount > 0) {
      playSound('feed');
      const hasHighlights =
        upgrades.length > 0 || summary.results.some((r) => r.newBadgeIds.length > 0);
      if (hasHighlights) {
        setBatchReport(summary);
        setShowBatchReport(true);
      }
    }
  };

  const handleManualAdd = (data: StudentFormData) => {
    adoptStudent(data);
    setToast(`${data.name} 的小伙伴已加入班级宠物墙！`);
    setTimeout(() => setToast(null), 3000);
  };

  const handleBulkImport = (rows: ParsedStudentRow[]) => {
    const { added, skipped } = adoptStudentsBatch(rows);
    if (added === 0) {
      setToast('没有新同学被导入（可能已全部存在）');
    } else {
      setToast(
        `成功导入 ${added} 位同学${skipped > 0 ? `，${skipped} 人重复已跳过` : ''}，已同步云端`
      );
    }
    setTimeout(() => setToast(null), 3500);
  };

  return (
    <Layout
      actions={
        <AddStudentMenu
          existingNames={existingNames}
          onManualAdd={handleManualAdd}
          onBulkImport={handleBulkImport}
          externalManualTrigger={manualTrigger}
        />
      }
    >
      <Toast message={toast} />

      {students.length > 0 && <ClassOverviewBanner />}

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink">班级宠物墙</h2>
            <p className="mt-1 text-ink-muted">点击卡片查看宠物详情，右上角 + 可批量或手动添加学生</p>
          </div>
          <span className="rounded-full border border-white/70 bg-white/50 px-4 py-1 text-sm font-medium text-brand-600 backdrop-blur-sm">
            共 {students.length} 位小伙伴
          </span>
        </div>

        {students.length === 0 ? (
          <div className="rounded-[24px] border border-white/60 bg-white/55 p-16 text-center shadow-sm backdrop-blur-md">
            <p className="text-xl text-ink-soft">还没有小伙伴呢</p>
            <p className="mt-2 text-sm text-ink-muted">点击右上角 + ，可上传 Excel 或手动添加</p>
            <button
              type="button"
              onClick={() => setManualTrigger((n) => n + 1)}
              className="mt-6 rounded-xl bg-brand-500 px-8 py-3 font-bold text-white shadow-lg shadow-brand-500/30"
            >
              添加第一位学生
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {students.map((student, i) => (
              <PetCard
                key={student.id}
                student={student}
                index={i}
                celebrate={student.id in celebrateMap}
                celebrateFood={celebrateMap[student.id]}
                upgradePulse={upgradePulseIds.includes(student.id)}
              />
            ))}
          </div>
        )}
      </section>

      <QuickEntryFab onClick={() => setShowQuickEntry(true)} />

      <BatchFeedReport
        open={showBatchReport}
        summary={batchReport}
        onClose={() => setShowBatchReport(false)}
      />

      <Modal
        open={showQuickEntry}
        onClose={() => setShowQuickEntry(false)}
        title={
          getTeacherClassLabel()
            ? `${getTeacherClassLabel()} · 快速录入 · 本周表现`
            : '快速录入 · 本周表现'
        }
        wide
      >
        {students.length === 0 ? (
          <p className="text-center text-ink-muted">还没有学生，请先点击右上角 + 添加学生</p>
        ) : (
          <QuickEntryTable onComplete={handleFeedComplete} />
        )}
      </Modal>
    </Layout>
  );
}
