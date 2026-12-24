import React, { useState } from 'react';
import { Bell, LogIn, Pin, Plus, Printer, Trash2, X } from 'lucide-react';
import { NoticeCategory, NoticePriority, NoticeRecord, UserRole } from '../types/admission';
import { NOTICE_CATEGORIES } from '../lib/constants';
import { formatDateDisplay } from '../lib/utils';

interface NoticesViewProps {
  isSignedIn: boolean;
  role: UserRole;
  notices: NoticeRecord[];
  onSignIn: () => void;
  onSaveNotice: (
    notice: Omit<NoticeRecord, 'authorId' | 'authorName' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  onDeleteNotice: (id: string) => Promise<void>;
}

export const NoticesView: React.FC<NoticesViewProps> = ({
  isSignedIn,
  role,
  notices,
  onSignIn,
  onSaveNotice,
  onDeleteNotice,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('General');
  const [audience, setAudience] = useState('All Classes & Staff');
  const [priority, setPriority] = useState<NoticePriority>('Normal');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const canPost = role === 'Admin' || role === 'Teacher';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    try {
      await onSaveNotice({
        title,
        body,
        category,
        audience,
        priority,
        pinned,
        publishDate: new Date().toISOString().slice(0, 10),
      });
      setTitle('');
      setBody('');
      setPinned(false);
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
          <Bell className="mx-auto mb-3 h-12 w-12 text-evergreen-800" />
          <h2 className="text-xl font-extrabold text-evergreen-900">Notices &amp; Circulars</h2>
          <p className="mt-2 text-sm text-stone-600">
            Sign in with your Google account to read and publish school announcements.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-evergreen-800 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-evergreen-900"
          >
            <LogIn className="h-4 w-4" /> Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-evergreen-950">
            School Notices &amp; Circulars
          </h1>
          <p className="text-xs text-stone-600">
            Post exam schedules, holiday circulars, fee reminders, and event announcements.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-evergreen-700 bg-evergreen-50 px-3 py-2 text-xs font-bold text-evergreen-900"
          >
            <Printer className="h-3.5 w-3.5" /> Print Board
          </button>
          {canPost && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-evergreen-800 px-4 py-2 text-xs font-bold text-white hover:bg-evergreen-900"
            >
              {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showForm ? 'Close' : 'Post Notice'}
            </button>
          )}
        </div>
      </div>

      {showForm && canPost && (
        <form
          onSubmit={handleSubmit}
          className="no-print space-y-3 rounded-xl border border-gold-500/40 bg-white p-5 shadow-sm"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Notice title / circular subject..."
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-bold"
          />
          <textarea
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write announcement details..."
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as NoticeCategory)}
              className="rounded-lg border border-stone-300 px-2.5 py-1.5"
            >
              {NOTICE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as NoticePriority)}
              className="rounded-lg border border-stone-300 px-2.5 py-1.5"
            >
              <option value="Normal">Normal Priority</option>
              <option value="Important">Important</option>
              <option value="Urgent" disabled={role !== 'Admin'}>
                Urgent {role !== 'Admin' ? '(Admin only)' : ''}
              </option>
            </select>
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Audience (e.g. Class XI & XII)"
              className="rounded-lg border border-stone-300 px-2.5 py-1.5"
            />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-stone-700">
              <input
                type="checkbox"
                disabled={role !== 'Admin'}
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="h-4 w-4 accent-evergreen-800 disabled:opacity-50"
              />
              Pin notice to top of board {role !== 'Admin' && '(Admin only)'}
            </label>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-evergreen-800 px-5 py-2 text-xs font-bold text-white"
            >
              {saving ? 'Publishing...' : 'Publish Notice'}
            </button>
          </div>
        </form>
      )}

      {notices.length === 0 ? (
        <div className="rounded-xl border border-stone-200 bg-white p-10 text-center text-sm text-stone-500">
          No notices published yet.
        </div>
      ) : (
        <div className="space-y-3">
          {notices.map((n) => (
            <article
              key={n.id}
              className={`rounded-xl border bg-white p-5 shadow-xs ${
                n.pinned ? 'border-gold-500/70 bg-gold-50/30' : 'border-stone-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {n.pinned && <Pin className="h-3.5 w-3.5 text-gold-600" />}
                    <h3 className="text-sm font-extrabold text-evergreen-950">{n.title}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        n.priority === 'Urgent'
                          ? 'bg-red-100 text-red-800'
                          : n.priority === 'Important'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-evergreen-100 text-evergreen-900'
                      }`}
                    >
                      {n.category} • {n.priority}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-stone-500">
                    {formatDateDisplay(n.publishDate)} • For: <strong>{n.audience}</strong> • By{' '}
                    {n.authorName}
                  </div>
                </div>
                {role === 'Admin' && n.id && (
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete notice "${n.title}"?`)) {
                        onDeleteNotice(n.id!);
                      }
                    }}
                    className="no-print rounded p-1.5 text-stone-400 hover:bg-red-100 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed text-stone-700 sm:text-sm">
                {n.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
