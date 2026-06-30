import { useState } from 'react';
import type { Gender, PetType } from '../../types';
import { PET_TYPES } from '../../types';
import { PixelPetAvatar } from '../pets/PixelPet';
import { createDefaultPet } from '../../utils/petLogic';
import { getSessionClassInfo } from '../../utils/session';

export interface StudentFormData {
  name: string;
  classLabel: string;
  gender: Gender;
  petType: PetType;
  nickname: string;
}

interface FormFieldsProps {
  form: StudentFormData;
  setForm: (form: StudentFormData) => void;
  lockedClassLabel?: string;
}

const lockedFieldClass =
  'w-full cursor-not-allowed rounded-2xl border-2 border-gray-200 bg-gray-100 px-4 py-3 text-gray-500';

function FormFields({ form, setForm, lockedClassLabel }: FormFieldsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-orange-800">姓名</span>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-2xl border-2 border-peach/50 bg-white px-4 py-3 focus:border-warm focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-orange-800">班级</span>
          {lockedClassLabel ? (
            <>
              <input
                value={lockedClassLabel}
                readOnly
                disabled
                tabIndex={-1}
                className={lockedFieldClass}
              />
              <p className="mt-1 text-xs text-gray-400">已在登录时设定，不可修改</p>
            </>
          ) : (
            <input
              value={form.classLabel}
              onChange={(e) => setForm({ ...form, classLabel: e.target.value })}
              placeholder="例如：302"
              className="w-full rounded-2xl border-2 border-peach/50 bg-white px-4 py-3 focus:border-warm focus:outline-none"
            />
          )}
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-semibold text-orange-800">性别</span>
          <div className="flex gap-2">
            {(['男', '女'] as Gender[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setForm({ ...form, gender: g })}
                className={`flex-1 rounded-2xl py-3 font-semibold ${
                  form.gender === g ? 'bg-warm text-white' : 'bg-white text-orange-700'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-orange-800">宠物昵称</span>
        <input
          value={form.nickname}
          onChange={(e) => setForm({ ...form, nickname: e.target.value })}
          className="w-full rounded-2xl border-2 border-peach/50 bg-white px-4 py-3 focus:border-warm focus:outline-none"
        />
      </label>

      <div>
        <span className="mb-2 block text-sm font-semibold text-orange-800">宠物类型</span>
        <div className="grid grid-cols-3 gap-2">
          {PET_TYPES.map((opt) => (
            <button
              key={opt.type}
              type="button"
              onClick={() => setForm({ ...form, petType: opt.type })}
              className={`rounded-2xl p-2 text-center transition ${
                form.petType === opt.type ? 'bg-peach/60 ring-2 ring-warm' : 'bg-white hover:bg-peach/30'
              }`}
            >
              <PixelPetAvatar pet={createDefaultPet(opt.type, '')} size={44} />
              <span className="mt-1 block text-xs font-medium text-orange-800">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function createInitialForm(lockedClassLabel?: string): StudentFormData {
  return {
    name: '',
    classLabel: lockedClassLabel ?? '',
    gender: '男',
    petType: 'cat',
    nickname: '',
  };
}

export function AddStudentForm({ onSubmit }: { onSubmit: (data: StudentFormData) => void }) {
  const lockedClass = getSessionClassInfo();
  const lockedClassLabel = lockedClass?.label;
  const [form, setForm] = useState<StudentFormData>(() => createInitialForm(lockedClassLabel));
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const classLabel = lockedClassLabel ?? form.classLabel.trim();

    if (!form.name.trim() || !classLabel || !form.nickname.trim()) {
      setError('请填写姓名和宠物昵称');
      return;
    }
    onSubmit({
      ...form,
      name: form.name.trim(),
      classLabel,
      nickname: form.nickname.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <FormFields form={form} setForm={setForm} lockedClassLabel={lockedClassLabel} />
      {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        className="w-full rounded-2xl bg-gradient-to-r from-warm to-orange-400 py-3 text-lg font-bold text-white shadow-lg"
      >
        添加到班级宠物墙
      </button>
    </form>
  );
}

export function EditStudentForm({
  initial,
  onSubmit,
  onDelete,
  startWithDeleteConfirm = false,
}: {
  initial: StudentFormData;
  onSubmit: (data: StudentFormData) => void;
  onDelete: () => void;
  startWithDeleteConfirm?: boolean;
}) {
  const lockedClass = getSessionClassInfo();
  const lockedClassLabel = lockedClass?.label;
  const [form, setForm] = useState(initial);
  const [confirmDelete, setConfirmDelete] = useState(startWithDeleteConfirm);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...form,
      name: form.name.trim(),
      classLabel: lockedClassLabel ?? form.classLabel.trim(),
      nickname: form.nickname.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {!confirmDelete && <FormFields form={form} setForm={setForm} lockedClassLabel={lockedClassLabel} />}
      {!confirmDelete && (
        <button type="submit" className="w-full rounded-2xl bg-warm py-3 font-bold text-white shadow-md">
          保存修改
        </button>
      )}
      {!confirmDelete ? (
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          className="w-full rounded-2xl bg-red-50 py-3 font-bold text-red-600"
        >
          删除该学生
        </button>
      ) : (
        <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4">
          <p className="text-red-700">确定删除吗？此操作不可恢复。</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={onDelete} className="flex-1 rounded-xl bg-red-500 py-2 font-bold text-white">
              确认删除
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="flex-1 rounded-xl bg-white py-2 font-bold text-orange-700"
            >
              取消
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
