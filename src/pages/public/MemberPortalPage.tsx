import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookOpen, LogIn, LogOut, NotebookPen, Trash2 } from 'lucide-react';
import { LangCode } from '../../utils/bilingual.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { MemberBookmarkRecord, MemberNoteRecord } from '../../lib/supabase.ts';

export function MemberPortalPage({ lang }: { lang: LangCode }) {
  const {
    user,
    loading: authLoading,
    isConfigured,
    authError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
    getIdToken,
  } = useAuth();

  const [dataLoading, setDataLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [bookmarks, setBookmarks] = useState<MemberBookmarkRecord[]>([]);
  const [notes, setNotes] = useState<MemberNoteRecord[]>([]);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteRef, setNoteRef] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadMemberData = useCallback(async () => {
    const token = await getIdToken();
    if (!token) {
      setBookmarks([]);
      setNotes([]);
      return;
    }
    setDataLoading(true);
    setErrorMsg(null);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [bmRes, noteRes] = await Promise.all([
        fetch('/api/member/bookmarks', { headers }),
        fetch('/api/member/notes', { headers }),
      ]);
      if (!bmRes.ok || !noteRes.ok) {
        throw new Error('Unable to load member notebook.');
      }
      const [bms, ns] = await Promise.all([bmRes.json(), noteRes.json()]);
      setBookmarks(Array.isArray(bms) ? bms : []);
      setNotes(Array.isArray(ns) ? ns : []);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load member notebook.');
    } finally {
      setDataLoading(false);
    }
  }, [getIdToken]);

  useEffect(() => {
    if (user) {
      void loadMemberData();
    } else {
      setBookmarks([]);
      setNotes([]);
    }
  }, [user, loadMemberData]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || authSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setAuthSubmitting(true);
    try {
      if (authMode === 'signin') {
        await signInWithEmail(email, password);
      } else {
        const res = await signUpWithEmail(email, password);
        if (res.ok && res.message) {
          setInfoMsg(res.message);
        }
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !noteTitle.trim() || !noteContent.trim() || savingNote) return;
    setSavingNote(true);
    setErrorMsg(null);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Please sign in again.');
      const res = await fetch('/api/member/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: noteTitle.trim(),
          bibleReference: noteRef.trim() || undefined,
          content: noteContent.trim(),
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Unable to save note.');
      }
      setNoteTitle('');
      setNoteRef('');
      setNoteContent('');
      await loadMemberData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/member/notes/${noteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setNotes((prev) => prev.filter((item) => item.id !== noteId));
    }
  };

  const handleRemoveBookmark = async (bookmarkId: string) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/member/bookmarks/${bookmarkId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setBookmarks((prev) => prev.filter((item) => item.id !== bookmarkId));
    }
  };

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    user?.email ||
    'Member';

  return (
    <>
      <SeoSync
        lang={lang}
        title={
          lang === 'ta'
            ? 'உறுப்பினர் குறிப்பேடு | ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்'
            : "Member Notebook & Bookmarks | E.C.I St. Matthew's Church"
        }
        description={
          lang === 'ta'
            ? 'சேமிக்கப்பட்ட பிரசங்கங்கள், தினசரி தியானக் குறிப்புகள் மற்றும் உங்கள் தனிப்பட்ட வேத ஆய்வுக் குறிப்பேடு.'
            : 'Access your saved sermons, devotionals, and personal scripture reflection notes.'
        }
      />

      <section className="bg-[#17365D] text-white py-14 border-b border-[#C8A45D]/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#C8A45D] uppercase tracking-wider">
              {lang === 'ta' ? 'தனிப்பட்ட ஆவிக்குரிய குறிப்பேடு' : 'Congregation Member Portal'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold">
              {lang === 'ta'
                ? 'சேமிக்கப்பட்டவை & தியானக் குறிப்புகள்'
                : 'Saved Study & Reflection Notebook'}
            </h1>
          </div>

          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/25 text-sm font-semibold hover:bg-white/20 cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'ta' ? 'வெளியேறு' : 'Sign Out'}</span>
            </button>
          )}
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {(errorMsg || authError) && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {errorMsg || authError}
          </div>
        )}
        {infoMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800">
            {infoMsg}
          </div>
        )}

        {authLoading ? (
          <div className="h-48 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
        ) : !user ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-8 sm:p-10 max-w-md mx-auto space-y-5">
            <div className="text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] border border-[#E5E7EB] flex items-center justify-center mx-auto text-[#17365D]">
                <NotebookPen className="w-6 h-6 text-[#C8A45D]" />
              </div>
              <h2 className="font-display text-2xl font-semibold text-[#17365D]">
                {lang === 'ta'
                  ? 'உங்கள் தனிப்பட்ட குறிப்பேட்டில் உள்நுழையுங்கள்'
                  : 'Sign In to Your Parish Notebook'}
              </h2>
              <p className="text-sm text-[#6B7280] leading-relaxed">
                {lang === 'ta'
                  ? 'பிரசங்கங்கள் மற்றும் வேத தியானங்களைச் சேமிக்கவும், தனிப்பட்ட ஜெபக் குறிப்புகளைப் பாதுகாப்பாக எழுதவும்.'
                  : 'Bookmark sermons and devotionals and keep private Bible study notes synced to your Supabase account.'}
              </p>
            </div>

            {!isConfigured && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
                Supabase Auth is not configured yet. Add{' '}
                <span className="font-mono font-semibold">VITE_SUPABASE_URL</span> and{' '}
                <span className="font-mono font-semibold">VITE_SUPABASE_ANON_KEY</span>.
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-3">
              <div>
                <label htmlFor="member-email" className="block text-xs font-medium text-[#202938] mb-1">
                  {lang === 'ta' ? 'மின்னஞ்சல்' : 'Email'}
                </label>
                <input
                  id="member-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="member-password"
                  className="block text-xs font-medium text-[#202938] mb-1"
                >
                  {lang === 'ta' ? 'கடவுச்சொல்' : 'Password'}
                </label>
                <input
                  id="member-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={!isConfigured || authSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px] disabled:opacity-50 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#C8A45D]" />
                <span>
                  {authMode === 'signin'
                    ? lang === 'ta'
                      ? 'மின்னஞ்சல் மூலம் உள்நுழைக'
                      : 'Sign in with Email'
                    : lang === 'ta'
                      ? 'கணக்கை உருவாக்கவும்'
                      : 'Create Account'}
                </span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setAuthMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                setInfoMsg(null);
              }}
              className="w-full text-xs text-[#17365D] hover:underline cursor-pointer"
            >
              {authMode === 'signin'
                ? lang === 'ta'
                  ? 'புதிய உறுப்பினரா? கணக்கு உருவாக்கவும்'
                  : 'New member? Create an account'
                : lang === 'ta'
                  ? 'ஏற்கனவே கணக்கு உள்ளதா? உள்நுழைக'
                  : 'Already have an account? Sign in'}
            </button>

            <button
              type="button"
              disabled={!isConfigured}
              onClick={() => void signInWithGoogle(`/${lang}/member`)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#D1D5DB] bg-white text-[#202938] text-sm font-semibold hover:bg-[#FAF9F6] min-h-[44px] disabled:opacity-50 cursor-pointer"
            >
              {lang === 'ta' ? 'Google மூலம் தொடரவும்' : 'Continue with Google'}
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#17365D] text-white flex items-center justify-center font-semibold">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-[#17365D]">{displayName}</p>
                <p className="text-xs text-[#6B7280]">{user.email}</p>
              </div>
            </div>

            {dataLoading ? (
              <div className="h-64 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Reflection Notes */}
                <div className="lg:col-span-7 space-y-6">
                  <form
                    onSubmit={handleCreateNote}
                    className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#17365D]">
                      {lang === 'ta' ? 'புதிய வேத தியானக் குறிப்பு' : 'Add Personal Reflection Note'}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        maxLength={180}
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        placeholder={lang === 'ta' ? 'தலைப்பு' : 'Note title'}
                        className="px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-sm"
                      />
                      <input
                        type="text"
                        maxLength={120}
                        value={noteRef}
                        onChange={(e) => setNoteRef(e.target.value)}
                        placeholder={
                          lang === 'ta' ? 'வசனம் (உதா: சங்கீதம் 23:1)' : 'Bible ref (e.g., Psalm 23:1)'
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-sm"
                      />
                    </div>
                    <textarea
                      required
                      rows={4}
                      maxLength={5000}
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder={
                        lang === 'ta'
                          ? 'உங்கள் பிரசங்க அல்லது தியானக் குறிப்புகளை இங்கே எழுதுங்கள்...'
                          : 'Write your sermon takeaways or prayer reflections...'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#D1D5DB] text-sm"
                    />
                    <button
                      type="submit"
                      disabled={savingNote}
                      className="px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px] disabled:opacity-50 cursor-pointer"
                    >
                      {savingNote
                        ? lang === 'ta'
                          ? 'சேமிக்கிறது...'
                          : 'Saving...'
                        : lang === 'ta'
                          ? 'குறிப்பைச் சேமி'
                          : 'Save Note'}
                    </button>
                  </form>

                  <div className="space-y-3">
                    {notes.length === 0 ? (
                      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 text-sm text-[#6B7280]">
                        {lang === 'ta'
                          ? 'இன்னும் தனிப்பட்ட குறிப்புகள் எதுவும் சேமிக்கப்படவில்லை.'
                          : 'No personal study notes saved yet.'}
                      </div>
                    ) : (
                      notes.map((n) => (
                        <div
                          key={n.id}
                          className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-semibold text-[#17365D]">{n.title}</h3>
                              {n.bibleReference && (
                                <p className="text-xs text-[#C8A45D] font-medium">
                                  {n.bibleReference}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteNote(n.id)}
                              aria-label="Delete note"
                              className="p-2 rounded-lg text-[#6B7280] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-sm text-[#202938] whitespace-pre-wrap leading-relaxed">
                            {n.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right Column: Saved Bookmarks */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-semibold text-[#17365D] flex items-center gap-2">
                        <Bookmark className="w-4 h-4 text-[#C8A45D]" />
                        <span>
                          {lang === 'ta' ? 'சேமிக்கப்பட்டவை' : 'Saved Sermons & Devotionals'}
                        </span>
                      </h2>
                    </div>

                    {bookmarks.length === 0 ? (
                      <div className="text-xs text-[#6B7280] space-y-2">
                        <p>
                          {lang === 'ta'
                            ? 'பிரசங்கம் அல்லது தியானப் பக்கத்தில் “சேமி” பொத்தானை அழுத்தினால் இங்கே தோன்றும்.'
                            : 'Click Save on any Sermon or Devotional page to bookmark it here.'}
                        </p>
                        <div className="flex gap-3 pt-1">
                          <Link
                            to={`/${lang}/sermons`}
                            className="font-semibold text-[#17365D] hover:underline"
                          >
                            {lang === 'ta' ? 'பிரசங்கங்கள் →' : 'Browse Sermons →'}
                          </Link>
                          <Link
                            to={`/${lang}/devotion`}
                            className="font-semibold text-[#17365D] hover:underline"
                          >
                            {lang === 'ta' ? 'தியானங்கள் →' : 'Browse Devotionals →'}
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E5E7EB]">
                        {bookmarks.map((bm) => (
                          <div
                            key={bm.id}
                            className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                          >
                            <Link to={bm.url} className="space-y-0.5 hover:underline">
                              <p className="text-sm font-semibold text-[#17365D] flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-[#C8A45D] shrink-0" />
                                <span>{bm.title}</span>
                              </p>
                              {bm.subtitle && (
                                <p className="text-xs text-[#6B7280]">{bm.subtitle}</p>
                              )}
                            </Link>
                            <button
                              type="button"
                              onClick={() => void handleRemoveBookmark(bm.id)}
                              aria-label="Remove bookmark"
                              className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-700 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
