import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { useApp } from '../context/AppContext';
import AchievementWall, {
  getTotalBadgeEarned,
  getUnlockedBadgeTypeCount,
} from '../components/pet/AchievementWall';
import GrowthDiaryTimeline from '../components/pet/GrowthDiaryTimeline';
import GrowthStageGallery from '../components/pet/GrowthStageGallery';
import MessagePopup from '../components/pet/MessagePopup';
import PetGrowthRings from '../components/pet/PetGrowthRings';
import UnlockCelebration from '../components/pet/UnlockCelebration';
import PixelPet from '../components/pets/PixelPet';
import PetUpgradeIndicator from '../components/pets/PetUpgradeIndicator';
import { EditStudentForm, type StudentFormData } from '../components/modals/StudentForms';
import Modal, { Toast } from '../components/ui/Modal';
import { BEHAVIOR_ITEMS } from '../types';
import type { WeeklyBehavior } from '../types';
import { getDailyGreeting, isFirstVisitToday, markDailyVisit } from '../utils/engagement';
import { getStudentClassLabel, getTeacherClassLabel } from '../utils/session';
import {
  calcWeeklyFood,
  emptyWeeklyBehavior,
  getEffectiveBadgeCounts,
  getGrowthStage,
  getPetMessage,
  getStageProgress,
  getWeeklyBehaviorForWeek,
  getWeeklyFood,
  hasFedThisWeek,
  isWeeklyFeedLocked,
} from '../utils/petLogic';
import { playSound } from '../utils/sound';

const emptyBehavior = emptyWeeklyBehavior;

export default function PetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { students, updateStudent, deleteStudent, submitWeeklyFeed, markUpgradeSeen, weekState } = useApp();

  const student = students.find((s) => s.id === id);
  const pet = student?.pet;

  const [showEdit, setShowEdit] = useState(false);
  const [deleteConfirmOnOpen, setDeleteConfirmOnOpen] = useState(false);
  const [showFeed, setShowFeed] = useState(false);
  const [feedLocked, setFeedLocked] = useState(false);
  const [behavior, setBehavior] = useState<WeeklyBehavior>(emptyBehavior());
  const [toast, setToast] = useState<string | null>(null);
  const [messageKey, setMessageKey] = useState(0);
  const [messageVisible, setMessageVisible] = useState(true);
  const [showUpgradeAnim, setShowUpgradeAnim] = useState(false);
  const [dailyGreeting, setDailyGreeting] = useState<string | null>(null);
  const [unlockBadges, setUnlockBadges] = useState<string[]>([]);
  const [showUnlock, setShowUnlock] = useState(false);

  const progress = useMemo(() => (pet ? getStageProgress(pet.totalFood) : null), [pet]);
  const stage = useMemo(() => (pet ? getGrowthStage(pet.totalFood) : null), [pet]);
  const baseMessage = useMemo(() => {
    if (!pet) return '';
    void messageKey;
    return getPetMessage(pet, pet.nickname, weekState.currentWeek);
  }, [pet, messageKey, weekState.currentWeek]);
  const message = dailyGreeting ? `${dailyGreeting} ${baseMessage}` : baseMessage;

  useEffect(() => {
    if (!student || !pet) return;
    if (isFirstVisitToday(student.id)) {
      markDailyVisit(student.id);
      setDailyGreeting(getDailyGreeting(pet.nickname));
    }
  }, [student?.id, pet?.nickname]);

  useEffect(() => {
    if (!pet) return;
    setBehavior(getWeeklyBehaviorForWeek(pet, weekState.currentWeek) ?? emptyWeeklyBehavior());
    setFeedLocked(isWeeklyFeedLocked(pet, weekState.currentWeek, weekState.currentWeek));
  }, [pet, weekState.currentWeek]);

  useEffect(() => {
    if (pet?.pendingUpgrade && !pet.pendingUpgrade.seen) {
      setShowUpgradeAnim(true);
    } else {
      setShowUpgradeAnim(false);
    }
  }, [student?.id, pet?.pendingUpgrade?.seen]);

  if (!student || !pet || !progress || !stage) {
    return (
      <Layout mode="detail" backTo="/">
        <div className="rounded-3xl border border-white/60 bg-white/55 p-12 text-center backdrop-blur-md">
          <p className="text-xl text-ink-soft">找不到这位小伙伴</p>
        </div>
      </Layout>
    );
  }

  const weeklyFood = getWeeklyFood(pet, weekState.currentWeek);
  const fedThisWeek = hasFedThisWeek(pet, weekState.currentWeek, weekState.currentWeek);
  const previewFood = calcWeeklyFood(behavior);
  const badgeCounts = getEffectiveBadgeCounts(pet, weekState.currentWeek);
  const totalMedals = getTotalBadgeEarned(badgeCounts);
  const unlockedTypes = getUnlockedBadgeTypeCount(badgeCounts);

  const refreshMessage = () => {
    setMessageKey((k) => k + 1);
    setMessageVisible(false);
    setTimeout(() => setMessageVisible(true), 50);
  };

  const openFeedModal = () => {
    setBehavior(getWeeklyBehaviorForWeek(pet, weekState.currentWeek) ?? emptyWeeklyBehavior());
    setFeedLocked(isWeeklyFeedLocked(pet, weekState.currentWeek, weekState.currentWeek));
    setShowFeed(true);
  };

  const handleFeed = () => {
    const hasAnyCheck = Object.values(behavior).some(Boolean);
    if (!hasAnyCheck) {
      setToast('请至少勾选一项表现～');
      setTimeout(() => setToast(null), 2500);
      return;
    }
    const result = submitWeeklyFeed(student.id, behavior);
    if (!result) return;
    setFeedLocked(true);
    refreshMessage();
    setToast(`${pet.nickname} 本周获得 ${result.weeklyFood} 份成长粮！`);
    playSound('feed');
    if (result.stageUpgraded) setShowUpgradeAnim(true);
    if (result.newBadgeIds.length > 0) {
      setUnlockBadges(result.newBadgeIds);
      setShowUnlock(true);
    }
    setTimeout(() => setToast(null), 3500);
  };

  const behaviorItemClass = (checked: boolean, isProgress = false) => {
    if (feedLocked && checked) {
      return 'border-gray-200 bg-gray-100 text-ink-muted cursor-default';
    }
    if (checked) {
      return isProgress
        ? 'border-green-400 bg-green-50 cursor-pointer'
        : 'border-brand-400 bg-brand-50 cursor-pointer';
    }
    return feedLocked
      ? 'border-gray-100 bg-gray-50/80 cursor-default'
      : 'border-brand-100 bg-white cursor-pointer';
  };

  const editInitial: StudentFormData = {
    name: student.name,
    classLabel: getTeacherClassLabel() || getStudentClassLabel(student),
    gender: student.gender,
    petType: pet.type,
    nickname: pet.nickname,
  };

  return (
    <Layout mode="detail" backTo="/" actions={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={openFeedModal}
            className="rounded-xl bg-white/20 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm ring-1 ring-white/30 hover:bg-white/30"
          >
            录入加分
          </button>
          <button
            type="button"
            onClick={() => setShowEdit(true)}
            className="rounded-xl bg-white/20 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm ring-1 ring-white/30 hover:bg-white/30"
          >
            编辑信息
          </button>
        </div>
      }
    >
      <Toast message={toast} />

      <div className="overflow-hidden rounded-[28px] border border-white/60 bg-white/50 shadow-[0_12px_40px_rgba(255,112,32,0.1)] backdrop-blur-md">
        <div className="grid lg:grid-cols-[320px_1fr]">
          <div className="border-b border-white/50 p-6 lg:border-b-0 lg:border-r lg:border-white/50">
            <p className="text-sm font-medium text-brand-600">宠物昵称</p>
            <h2 className="mt-1 text-3xl font-bold text-ink">{pet.nickname}</h2>
            <p className="mt-1 text-ink-muted">
              {student.name} · {getStudentClassLabel(student)}
            </p>

            <div className="mt-4 flex items-center gap-2">
              <span className="rounded-full bg-brand-500/10 px-3 py-1 text-sm font-bold text-brand-600">
                {stage.label}
              </span>
            </div>

            <p className="mt-4 rounded-2xl bg-brand-50/80 px-4 py-3 text-sm text-ink-soft backdrop-blur-sm">
              累计成长粮 <strong className="text-xl text-brand-500">{pet.totalFood}</strong> 份
            </p>

            <PetGrowthRings
              key={student.id}
              fedThisWeek={fedThisWeek}
              weeklyFood={fedThisWeek ? weeklyFood : 0}
              stagePercent={progress.percent}
              upgradeRemaining={progress.remaining}
              nextStageLabel={progress.nextStage?.label ?? null}
              unlockedTypes={unlockedTypes}
              totalMedals={totalMedals}
            />
          </div>

          <div className="relative flex min-h-[360px] items-center justify-center bg-gradient-to-br from-brand-100/40 via-white/30 to-brand-200/30 p-8 backdrop-blur-sm">
            {pet.pendingUpgrade && !pet.pendingUpgrade.seen && (
              <div className="absolute left-6 top-6 z-10">
                <PetUpgradeIndicator toStage={pet.pendingUpgrade.toStage} />
              </div>
            )}
            {showUpgradeAnim && pet.pendingUpgrade && (
              <motion.p
                className="pointer-events-none absolute top-6 z-10 rounded-2xl bg-white/90 px-4 py-2 text-sm font-bold text-brand-600 shadow-md backdrop-blur-sm"
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.35 }}
              >
                恭喜升级为 {pet.pendingUpgrade.toStage}！
              </motion.p>
            )}
            <PixelPet
              pet={pet}
              size={180}
              showUpgrade={showUpgradeAnim}
              onClick={refreshMessage}
              onUpgradeComplete={() => {
                setShowUpgradeAnim(false);
                markUpgradeSeen(student.id);
              }}
            />
          </div>
        </div>
      </div>

      <MessagePopup
        message={message}
        petName={pet.nickname}
        visible={messageVisible}
        onRefresh={refreshMessage}
      />

      <section className="mt-8 px-1">
        <h3 className="mb-5 text-xl font-bold text-ink">荣誉墙</h3>
        <AchievementWall pet={pet} currentWeek={weekState.currentWeek} />
      </section>

      <GrowthStageGallery pet={pet} />

      <GrowthDiaryTimeline pet={pet} />

      <section className="mt-8 rounded-[24px] border border-white/60 bg-white/55 p-6 backdrop-blur-md">
        <h3 className="text-xl font-bold text-ink">学生档案</h3>
        <p className="mt-1 text-sm text-ink-muted">可修改姓名、宠物信息，或删除该学生的全部记录</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmOnOpen(false);
              setShowEdit(true);
            }}
            className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-brand-600"
          >
            修改学生信息
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmOnOpen(true);
              setShowEdit(true);
            }}
            className="rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-600 hover:bg-red-100"
          >
            删除学生档案
          </button>
        </div>
      </section>

      <UnlockCelebration
        open={showUnlock}
        badgeIds={unlockBadges}
        petNickname={pet.nickname}
        onClose={() => setShowUnlock(false)}
      />

      <Modal
        open={showEdit}
        onClose={() => {
          setShowEdit(false);
          setDeleteConfirmOnOpen(false);
        }}
        title={deleteConfirmOnOpen ? '删除学生档案' : '编辑学生信息'}
      >
        <EditStudentForm
          initial={editInitial}
          startWithDeleteConfirm={deleteConfirmOnOpen}
          onSubmit={(data) => {
            updateStudent(student.id, {
              name: data.name,
              classLabel: data.classLabel,
              gender: data.gender,
              petNickname: data.nickname,
              petType: data.petType,
            });
            setShowEdit(false);
            setDeleteConfirmOnOpen(false);
            setToast('信息已更新');
            setTimeout(() => setToast(null), 2500);
          }}
          onDelete={() => {
            deleteStudent(student.id);
            setShowEdit(false);
            setDeleteConfirmOnOpen(false);
            navigate('/');
          }}
        />
      </Modal>

      <Modal open={showFeed} onClose={() => setShowFeed(false)} title={`为 ${pet.nickname} 录入本周表现`}>
        {feedLocked && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-100 bg-gray-50/90 px-4 py-2.5">
            <p className="text-sm text-ink-muted">本周已提交，勾选为只读展示（灰色）</p>
            <button
              type="button"
              onClick={() => setFeedLocked(false)}
              className="rounded-xl bg-white px-4 py-1.5 text-sm font-bold text-brand-600 shadow-sm ring-1 ring-brand-200 hover:bg-brand-50"
            >
              编辑
            </button>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {BEHAVIOR_ITEMS.map((item) => (
            <label
              key={item.key}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${behaviorItemClass(behavior[item.key])}`}
            >
              <input
                type="checkbox"
                checked={behavior[item.key]}
                disabled={feedLocked}
                onChange={() =>
                  setBehavior({ ...behavior, [item.key]: !behavior[item.key] })
                }
                className={`h-5 w-5 ${feedLocked ? 'accent-gray-400 opacity-70' : 'accent-brand-500'}`}
              />
              <span>{item.label}</span>
            </label>
          ))}
          <label
            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 sm:col-span-2 ${behaviorItemClass(behavior.examProgress, true)}`}
          >
            <input
              type="checkbox"
              checked={behavior.examProgress}
              disabled={feedLocked}
              onChange={() => setBehavior({ ...behavior, examProgress: !behavior.examProgress })}
              className={`h-5 w-5 ${feedLocked ? 'accent-gray-400 opacity-70' : 'accent-green-600'}`}
            />
            <span>考试进步 ≥5 名</span>
            <span className="ml-auto text-xs text-green-600">解锁「进步之星」</span>
          </label>
        </div>
        <p className="mt-3 text-xs text-ink-muted">
          提示：考试进步项不计入成长粮份数，但会解锁专属荣誉。每周成长粮最多 6 份。
        </p>
        <p className={`mt-4 ${feedLocked ? 'text-ink-muted' : 'text-ink-muted'}`}>
          预计本周：
          <strong className={feedLocked ? 'text-ink-muted' : 'text-brand-500'}>{previewFood}</strong> / 6 份成长粮
        </p>
        {!feedLocked && (
          <button
            type="button"
            onClick={handleFeed}
            className="mt-4 w-full rounded-2xl bg-brand-500 py-3 font-bold text-white shadow-md"
          >
            提交并喂养
          </button>
        )}
      </Modal>
    </Layout>
  );
}
