import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Bookmark,
  BookOpen,
  LogIn,
  LogOut,
  NotebookPen,
  Trash2,
} from 'lucide-react';
import { LangCode } from '../../utils/bilingual.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import {
  auth,
  createReflectionNote,
  deleteReflectionNote,
  ensureMemberProfile,
  googleAuthProvider,
  listBookmarks,
  listReflectionNotes,
  MemberBookmarkDoc,
  MemberNoteDoc,
  removeBookmark,
} from '../../lib/firebase.ts';

export function MemberPortalPage({ lang }: { lang: LangCode }) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [bookmarks, setBookmarks] = useState<MemberBookmarkDoc[]>([]);
  const [notes, setNotes] = useState<MemberNoteDoc[]>([]);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteRef, setNoteRef] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadMemberData = useCallback(
    async (currentUser: User) => {
      setDataLoading(true);
      setErrorMsg(null);
      try {
        await ensureMemberProfile(currentUser, lang);
        const [bms, ns] = await Promise.all([
          listBookmarks(currentUser.uid),
          listReflectionNotes(currentUser.uid),
        ]);
        setBookmarks(bms);
        setNotes(ns);
      } catch (err: any) {
        setErrorMsg(err?.message || 'Unable to load member notebook.');
      } finally {
        setDataLoading(false);
      }
    },
    [lang]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (nextUser) {
        void loadMemberData(nextUser);
      } else {
        setBookmarks([]);
        setNotes([]);
      }
    });
    return unsub;
  }, [loadMemberData]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Google sign-in was cancelled or blocked.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !noteTitle.trim() || !noteContent.trim() || savingNote) return;
    setSavingNote(true);
    setErrorMsg(null);
    try {
      await createReflectionNote(user, {
        title: noteTitle.trim(),
        bibleReference: noteRef.trim() || undefined,
        content: noteContent.trim(),
      });
      setNoteTitle('');
      setNoteRef('');
      setNoteContent('');
      await loadMemberData(user);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save note.');
    } finally {
      setSavingNote(false);
    }
  };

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
              {lang === 'ta' ? 'சேமிக்கப்பட்டவை & தியானக் குறிப்புகள்' : 'Saved Study & Reflection Notebook'}
            </h1>
          </div>

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/25 text-sm font-semibold hover:bg-white/20 cursor-pointer self-start sm:self-auto"
            >
              <LogOut className="w-4 h-4" />
              <span>{lang === 'ta' ? 'வெளியேறு' : 'Sign Out'}</span>
            </button>
          )}
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {authLoading ? (
          <div className="h-48 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
        ) : !user ? (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-8 sm:p-12 max-w-2xl mx-auto text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] border border-[#E5E7EB] flex items-center justify-center mx-auto text-[#17365D]">
              <NotebookPen className="w-6 h-6 text-[#C8A45D]" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#17365D]">
              {lang === 'ta'
                ? 'உங்கள் தனிப்பட்ட குறிப்பேட்டில் உள்நுழையுங்கள்'
                : 'Sign In to Your Personal Parish Notebook'}
            </h2>
            <p className="text-sm text-[#6B7280] leading-relaxed">
              {lang === 'ta'
                ? 'Google கணக்கின் மூலம் உள்நுழைந்து பிரசங்கங்கள் மற்றும் வேத தியானங்களைச் சேமிக்கவும், உங்கள் தனிப்பட்ட ஜெப/வேத ஆய்வுக் குறிப்புகளைப் பாதுகாப்பாக எழுதவும்.'
                : 'Sign in securely with Google to bookmark favorite sermons and devotionals and keep private Bible study notes across devices.'}
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px] cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-[#C8A45D]" />
              <span>{lang === 'ta' ? 'Google மூலம் உள்நுழைக' : 'Continue with Google'}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Signed-In Profile Banner */}
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Member'}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full border border-[#E5E7EB]"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-[#17365D] text-white flex items-center justify-center font-semibold">
                    {(user.displayName || user.email || 'M')[0].toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-semibold text-sm text-[#17365D]">
                    {user.displayName || 'Parish Member'}
                  </p>
                  <p className="text-xs text-[#6B7280]">{user.email}</p>
                </div>
              </div>
              <div className="text-xs text-[#6B7280] flex items-center gap-4">
                <span>
                  {bookmarks.length} {lang === 'ta' ? 'சேமிப்புகள்' : 'Bookmarks'}
                </span>
                <span>
                  {notes.length} {lang === 'ta' ? 'குறிப்புகள்' : 'Notes'}
                </span>
              </div>
            </div>

            {dataLoading ? (
              <div className="h-56 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Column: Reflection Notes Composer & List */}
                <div className="lg:col-span-7 space-y-6">
                  <form
                    onSubmit={handleCreateNote}
                    className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-lg font-semibold text-[#17365D] flex items-center gap-2">
                      <NotebookPen className="w-4 h-4 text-[#C8A45D]" />
                      <span>
                        {lang === 'ta' ? 'புதிய வேத ஆய்வுக் குறிப்பு' : 'Write a Reflection Note'}
                      </span>
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        placeholder={lang === 'ta' ? 'தலைப்பு...' : 'Note title...'}
                        className="px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
                      />
                      <input
                        type="text"
                        value={noteRef}
                        onChange={(e) => setNoteRef(e.target.value)}
                        placeholder={
                          lang === 'ta' ? 'வேத பகுதி (எ.கா. யோவான் 3:16)' : 'Scripture (e.g. Matthew 5:14)'
                        }
                        className="px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
                      />
                    </div>

                    <textarea
                      rows={4}
                      required
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      placeholder={
                        lang === 'ta'
                          ? 'இன்றைய தியானம் அல்லது ஜெபக் குறிப்பை எழுதுங்கள்...'
                          : 'Write your personal study takeaway or prayer reflection...'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
                    />

                    <button
                      type="submit"
                      disabled={savingNote || !noteTitle.trim() || !noteContent.trim()}
                      className="px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[42px] cursor-pointer"
                    >
                      {savingNote
                        ? lang === 'ta'
                          ? 'சேமிக்கப்படுகிறது...'
                          : 'Saving...'
                        : lang === 'ta'
                          ? 'குறிப்பைச் சேமி'
                          : 'Save Note'}
                    </button>
                  </form>

                  <div className="space-y-3">
                    <h3 className="font-display text-lg font-semibold text-[#17365D]">
                      {lang === 'ta' ? 'உங்கள் குறிப்புகள்' : 'Your Personal Notes'}
                    </h3>
                    {notes.length === 0 ? (
                      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 text-sm text-[#6B7280]">
                        {lang === 'ta'
                          ? 'நீங்கள் இன்னும் எந்தக் குறிப்பையும் சேமிக்கவில்லை.'
                          : 'No personal reflection notes yet. Write your first note above.'}
                      </div>
                    ) : (
                      notes.map((n) => (
                        <div
                          key={n.id}
                          className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="font-semibold text-base text-[#17365D]">{n.title}</h4>
                              {n.bibleReference && (
                                <p className="text-xs font-medium text-[#C8A45D]">
                                  {n.bibleReference}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteReflectionNote(user.uid, n.id);
                                setNotes((prev) => prev.filter((item) => item.id !== n.id));
                              }}
                              aria-label="Delete note"
                              className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-sm text-[#202938] leading-relaxed whitespace-pre-line">
                            {n.content}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right Column: Saved Bookmarks & Studio Prompt History */}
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
                              onClick={async () => {
                                await removeBookmark(user.uid, bm.id);
                                setBookmarks((prev) => prev.filter((item) => item.id !== bm.id));
                              }}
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
