/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createBlockDoc,
  createPageDoc,
  deleteBlockDoc,
  deletePageAndBlocks,
  ensureUserProfile,
  loadOwnerPages,
  loadOwnerSite,
  loadPageBlocks,
  reorderBlocksBatch,
  reorderPagesBatch,
  saveBlockDoc,
  savePageDoc,
  saveSiteConfig,
  seedStarterWorkspace,
} from './lib/cmsService';
import { createDefaultBlock, createStarterBundle } from './data/starterContent';
import { AppView, ContentBlockDoc, PageDoc, SiteConfig } from './types/cms';
import { parseFriendlyError } from './lib/sanitize';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PublicSiteView } from './components/PublicSiteView';
import { CmsEditor } from './components/CmsEditor';
import { TutorialView } from './components/TutorialView';
import { NewPageModal } from './components/NewPageModal';
import { ExportModal } from './components/ExportModal';

function buildInitialLocalState() {
  const bundle = createStarterBundle('local-demo');
  const blocksByPage: Record<string, ContentBlockDoc[]> = {};
  for (const b of bundle.blocks) {
    if (!blocksByPage[b.pageId]) blocksByPage[b.pageId] = [];
    blocksByPage[b.pageId].push(b);
  }
  return {
    site: bundle.site,
    pages: bundle.pages,
    blocksByPage,
    firstPageId: bundle.pages[0]?.id || '',
  };
}

function LamanCmsApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [hasCloudSite, setHasCloudSite] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [view, setView] = useState<AppView>('site');

  const [site, setSite] = useState<SiteConfig>(() => buildInitialLocalState().site);
  const [pages, setPages] = useState<PageDoc[]>(() => buildInitialLocalState().pages);
  const [blocksByPage, setBlocksByPage] = useState<Record<string, ContentBlockDoc[]>>(
    () => buildInitialLocalState().blocksByPage
  );
  const [activePageId, setActivePageId] = useState<string>(() => buildInitialLocalState().firstPageId);

  const [showNewPageModal, setShowNewPageModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  const notify = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  const loadUserWorkspace = useCallback(
    async (currentUser: User) => {
      setIsBusy(true);
      try {
        await ensureUserProfile(currentUser);
        const cloudSite = await loadOwnerSite(currentUser.uid);
        if (!cloudSite) {
          setHasCloudSite(false);
          // Keep interactive local demo loaded until user clicks "Muat Template Awal"
          return;
        }
        const cloudPages = await loadOwnerPages(currentUser.uid);
        const blockEntries = await Promise.all(
          cloudPages
            .filter((p) => p.pageType === 'builder')
            .map(async (p) => [p.id, await loadPageBlocks(p.id)] as const)
        );
        const mappedBlocks: Record<string, ContentBlockDoc[]> = {};
        for (const [pid, blks] of blockEntries) {
          mappedBlocks[pid] = blks;
        }

        setSite(cloudSite);
        setPages(cloudPages);
        setBlocksByPage(mappedBlocks);
        setHasCloudSite(true);
        if (cloudPages[0]) setActivePageId(cloudPages[0].id);
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
      } finally {
        setIsBusy(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (currentUser) {
        void loadUserWorkspace(currentUser);
      } else {
        setHasCloudSite(false);
        const local = buildInitialLocalState();
        setSite(local.site);
        setPages(local.pages);
        setBlocksByPage(local.blocksByPage);
        setActivePageId(local.firstPageId);
      }
    });
    return unsub;
  }, [loadUserWorkspace]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Berhasil masuk dengan akun Google.');
    } catch (err) {
      notify(parseFriendlyError(err), 'error');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setView('site');
      notify('Anda telah keluar dari akun.');
    } catch (err) {
      notify(parseFriendlyError(err), 'error');
    }
  };

  const isCloudMode = Boolean(user && hasCloudSite);

  const handleSeedCloud = async () => {
    if (!user) return;
    setIsBusy(true);
    try {
      const seeded = await seedStarterWorkspace(user.uid);
      setSite(seeded.site);
      setPages(seeded.pages);
      setBlocksByPage(seeded.blocksByPage);
      setActivePageId(seeded.pages[0]?.id || '');
      setHasCloudSite(true);
      notify('Template awal berhasil disimpan ke Firebase Firestore.');
    } catch (err) {
      notify(parseFriendlyError(err), 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveSite = async (nextSite: SiteConfig) => {
    if (isCloudMode && user) {
      setIsBusy(true);
      try {
        await saveSiteConfig(nextSite, user.uid);
        setSite(nextSite);
        notify('Pengaturan situs disimpan ke Firebase.');
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
      } finally {
        setIsBusy(false);
      }
    } else {
      setSite(nextSite);
      notify('Pengaturan situs diperbarui (mode lokal).');
    }
  };

  const handleCreatePage = async (newPage: PageDoc, withDefaultHero: boolean) => {
    setShowNewPageModal(false);
    const owner = isCloudMode && user ? user.uid : site.ownerId;
    const preparedPage: PageDoc = { ...newPage, siteId: owner, ownerId: owner };
    const starterBlock = withDefaultHero
      ? createDefaultBlock(preparedPage.id, owner, 'hero', 0)
      : null;

    if (isCloudMode && user) {
      setIsBusy(true);
      try {
        await createPageDoc(preparedPage, user.uid);
        if (starterBlock) {
          await createBlockDoc(starterBlock, user.uid);
        }
        setPages((prev) => [...prev, preparedPage]);
        if (starterBlock) {
          setBlocksByPage((prev) => ({ ...prev, [preparedPage.id]: [starterBlock] }));
        }
        setActivePageId(preparedPage.id);
        setView('editor');
        notify('Halaman baru berhasil disimpan ke Firebase.');
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
      } finally {
        setIsBusy(false);
      }
    } else {
      setPages((prev) => [...prev, preparedPage]);
      if (starterBlock) {
        setBlocksByPage((prev) => ({ ...prev, [preparedPage.id]: [starterBlock] }));
      }
      setActivePageId(preparedPage.id);
      setView('editor');
      notify('Halaman baru ditambahkan (mode lokal).');
    }
  };

  const handleSavePage = async (nextPage: PageDoc) => {
    if (isCloudMode) {
      setIsBusy(true);
      try {
        await savePageDoc(nextPage);
        setPages((prev) => prev.map((p) => (p.id === nextPage.id ? nextPage : p)));
        notify('Halaman disimpan ke Firebase.');
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
      } finally {
        setIsBusy(false);
      }
    } else {
      setPages((prev) => prev.map((p) => (p.id === nextPage.id ? nextPage : p)));
      notify('Halaman diperbarui (mode lokal).');
    }
  };

  const handleDeletePage = async (pageId: string) => {
    if (isCloudMode) {
      setIsBusy(true);
      try {
        await deletePageAndBlocks(pageId);
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
        setIsBusy(false);
        return;
      } finally {
        setIsBusy(false);
      }
    }
    setPages((prev) => {
      const remaining = prev.filter((p) => p.id !== pageId);
      if (activePageId === pageId && remaining[0]) {
        setActivePageId(remaining[0].id);
      }
      return remaining;
    });
    setBlocksByPage((prev) => {
      const next = { ...prev };
      delete next[pageId];
      return next;
    });
    notify('Halaman telah dihapus.');
  };

  const handleReorderPages = async (orderedPages: PageDoc[]) => {
    const previous = pages;
    setPages(orderedPages);
    if (isCloudMode) {
      try {
        await reorderPagesBatch(orderedPages);
        notify('Urutan menu navigasi diperbarui.');
      } catch (err) {
        setPages(previous);
        notify(parseFriendlyError(err), 'error');
      }
    }
  };

  const handleAddBlock = async (block: ContentBlockDoc) => {
    const owner = isCloudMode && user ? user.uid : site.ownerId;
    const prepared: ContentBlockDoc = { ...block, ownerId: owner };
    if (isCloudMode && user) {
      setIsBusy(true);
      try {
        await createBlockDoc(prepared, user.uid);
        setBlocksByPage((prev) => ({
          ...prev,
          [prepared.pageId]: [...(prev[prepared.pageId] || []), prepared],
        }));
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
      } finally {
        setIsBusy(false);
      }
    } else {
      setBlocksByPage((prev) => ({
        ...prev,
        [prepared.pageId]: [...(prev[prepared.pageId] || []), prepared],
      }));
    }
  };

  const handleSaveBlock = async (block: ContentBlockDoc) => {
    if (isCloudMode && user) {
      setIsBusy(true);
      try {
        await saveBlockDoc(block, user.uid);
        setBlocksByPage((prev) => ({
          ...prev,
          [block.pageId]: (prev[block.pageId] || []).map((b) => (b.id === block.id ? block : b)),
        }));
        notify('Blok konten disimpan ke Firebase.');
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
      } finally {
        setIsBusy(false);
      }
    } else {
      setBlocksByPage((prev) => ({
        ...prev,
        [block.pageId]: (prev[block.pageId] || []).map((b) => (b.id === block.id ? block : b)),
      }));
      notify('Blok konten diperbarui (mode lokal).');
    }
  };

  const handleDeleteBlock = async (pageId: string, blockId: string) => {
    if (isCloudMode) {
      setIsBusy(true);
      try {
        await deleteBlockDoc(pageId, blockId);
      } catch (err) {
        notify(parseFriendlyError(err), 'error');
        setIsBusy(false);
        return;
      } finally {
        setIsBusy(false);
      }
    }
    setBlocksByPage((prev) => ({
      ...prev,
      [pageId]: (prev[pageId] || []).filter((b) => b.id !== blockId),
    }));
    notify('Blok dihapus.');
  };

  const handleReorderBlocks = async (pageId: string, orderedBlocks: ContentBlockDoc[]) => {
    const previous = blocksByPage[pageId] || [];
    setBlocksByPage((prev) => ({ ...prev, [pageId]: orderedBlocks }));
    if (isCloudMode) {
      try {
        await reorderBlocksBatch(pageId, orderedBlocks);
        notify('Urutan blok disimpan.');
      } catch (err) {
        setBlocksByPage((prev) => ({ ...prev, [pageId]: previous }));
        notify(parseFriendlyError(err), 'error');
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-[61px] bg-white border-b border-slate-200 px-5 lg:px-8 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => setView('site')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          LamanCMS
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto" aria-label="Navigasi aplikasi">
          <button
            type="button"
            onClick={() => setView('site')}
            className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 py-4 ${
              view === 'site'
                ? 'border-[#1D4ED8] text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Situs
          </button>
          <button
            type="button"
            onClick={() => setView('editor')}
            className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 py-4 ${
              view === 'editor'
                ? 'border-[#1D4ED8] text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Editor CMS
          </button>
          <button
            type="button"
            onClick={() => setView('tutorial')}
            className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 py-4 ${
              view === 'tutorial'
                ? 'border-[#1D4ED8] text-slate-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Tutorial
          </button>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 border-b-2 border-transparent py-4"
          >
            Ekspor
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {!authReady ? (
            <div className="w-24 h-8 bg-slate-100 rounded-lg" />
          ) : user ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              title={`Keluar (${user.displayName || user.email || 'Pengguna'})`}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span className="max-w-[110px] truncate hidden sm:inline">
                {user.displayName?.split(' ')[0] || 'Akun'}
              </span>
              <LogOut className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Masuk Google
            </button>
          )}
        </div>
      </header>

      {/* Main View */}
      <div className="flex-1 flex flex-col">
        {view === 'site' && (
          <PublicSiteView
            site={site}
            pages={pages}
            blocksByPage={blocksByPage}
            activePageId={activePageId}
            onSelectPage={setActivePageId}
            onOpenEditor={(pid) => {
              if (pid) setActivePageId(pid);
              setView('editor');
            }}
            canEdit
          />
        )}

        {view === 'editor' && (
          <CmsEditor
            site={site}
            pages={pages}
            blocksByPage={blocksByPage}
            activePageId={activePageId}
            isAuthenticated={Boolean(user)}
            hasCloudSite={hasCloudSite}
            isBusy={isBusy}
            onSelectPage={setActivePageId}
            onOpenNewPage={() => setShowNewPageModal(true)}
            onOpenPreview={(pid) => {
              setActivePageId(pid);
              setView('site');
            }}
            onSeedCloud={() => void handleSeedCloud()}
            onSignIn={() => void handleSignIn()}
            onSaveSite={handleSaveSite}
            onSavePage={handleSavePage}
            onDeletePage={handleDeletePage}
            onReorderPages={handleReorderPages}
            onAddBlock={handleAddBlock}
            onSaveBlock={handleSaveBlock}
            onDeleteBlock={handleDeleteBlock}
            onReorderBlocks={handleReorderBlocks}
          />
        )}

        {view === 'tutorial' && <TutorialView onOpenEditor={() => setView('editor')} />}
      </div>

      {/* Modals */}
      {showNewPageModal && (
        <NewPageModal
          siteId={isCloudMode && user ? user.uid : site.id}
          ownerId={isCloudMode && user ? user.uid : site.ownerId}
          nextOrderIndex={pages.length}
          onClose={() => setShowNewPageModal(false)}
          onCreate={(p, hero) => void handleCreatePage(p, hero)}
        />
      )}

      {showExportModal && (
        <ExportModal
          site={site}
          pages={pages}
          blocksByPage={blocksByPage}
          activePageId={activePageId}
          onClose={() => setShowExportModal(false)}
        />
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg border transition-opacity max-w-sm ${
            toast.tone === 'error'
              ? 'bg-red-900 text-white border-red-800'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LamanCmsApp />
    </ErrorBoundary>
  );
}
