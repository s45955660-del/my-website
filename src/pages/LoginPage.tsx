import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PixelPet from '../components/pets/PixelPet';
import { createDefaultPet } from '../utils/petLogic';
import { loadSession, saveSession } from '../utils/session';

export default function LoginPage() {
  const navigate = useNavigate();
  const [teacherName, setTeacherName] = useState('');
  const [classLabel, setClassLabel] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (loadSession()) navigate('/', { replace: true });
  }, [navigate]);

  const demoPet = createDefaultPet('cat', '咪咪');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim() || !classLabel.trim()) {
      setError('请填写老师姓名和班级名称');
      return;
    }
    saveSession({ teacherName: teacherName.trim(), classLabel: classLabel.trim() });
    navigate('/');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-brand-50 via-[#FFF9F4] to-brand-100/70" />
      <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-brand-300/30 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-10 h-72 w-72 rounded-full bg-orange-300/25 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-4 flex justify-center">
            <PixelPet pet={demoPet} size={120} interactive={false} />
          </div>
          <h1 className="bg-gradient-to-r from-brand-500 to-[#FF8C42] bg-clip-text text-4xl font-bold tracking-tight text-transparent">
            宠物伴读
          </h1>
          <p className="mt-3 text-base text-ink-muted">陪伴学习 · 快乐成长</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-white/70 bg-white/60 p-8 shadow-[0_20px_50px_rgba(255,112,32,0.12)] backdrop-blur-xl"
        >
          <label className="mb-4 block">
            <span className="mb-2 block text-sm font-semibold text-ink-soft">老师姓名</span>
            <input
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              placeholder="请输入您的姓名"
              className="w-full rounded-2xl border border-brand-100 bg-white/70 px-4 py-3 text-ink outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            />
          </label>

          <label className="mb-6 block">
            <span className="mb-2 block text-sm font-semibold text-ink-soft">班级名称</span>
            <input
              value={classLabel}
              onChange={(e) => setClassLabel(e.target.value)}
              placeholder="例如：302 或 102"
              className="w-full rounded-2xl border border-brand-100 bg-white/70 px-4 py-3 text-ink outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-200"
            />
          </label>

          {error && <p className="mb-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            className="w-full rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 py-3.5 text-lg font-bold text-white shadow-lg shadow-brand-500/30 transition hover:scale-[1.01] active:scale-[0.99]"
          >
            进入班级 →
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-ink-muted">
          登录后数据将同步至云端，换设备使用相同老师姓名与班级即可恢复
        </p>
      </div>
    </div>
  );
}
