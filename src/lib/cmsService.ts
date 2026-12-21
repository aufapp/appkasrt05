import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  CMS_LIMITS,
  ContentBlockDoc,
  PageDoc,
  SiteConfig,
} from '../types/cms';
import {
  clampNumber,
  clampString,
  isValidButtonUrl,
  isValidHttpOrAssetUrl,
  slugify,
} from './sanitize';
import { createStarterBundle } from '../data/starterContent';

export async function ensureUserProfile(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: clampString(user.displayName || 'Pengguna LamanCMS', 120),
        photoURL: clampString(user.photoURL || '', 500),
        role: 'user',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: clampString(user.displayName || snap.data().displayName || 'Pengguna LamanCMS', 120),
        photoURL: clampString(user.photoURL || '', 500),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadOwnerSite(uid: string): Promise<SiteConfig | null> {
  const path = `sites/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'sites', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<SiteConfig, 'id'>;
    return { id: snap.id, ...data };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function loadOwnerPages(uid: string): Promise<PageDoc[]> {
  const path = 'pages';
  try {
    const q = query(
      collection(db, 'pages'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<PageDoc, 'id'>) }))
      .sort((a, b) => a.orderIndex - b.orderIndex);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function loadPageBlocks(pageId: string): Promise<ContentBlockDoc[]> {
  const path = `pages/${pageId}/blocks`;
  try {
    const q = query(
      collection(db, 'pages', pageId, 'blocks'),
      orderBy('orderIndex', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ContentBlockDoc, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function seedStarterWorkspace(uid: string): Promise<{
  site: SiteConfig;
  pages: PageDoc[];
  blocksByPage: Record<string, ContentBlockDoc[]>;
}> {
  const path = `sites/${uid}`;
  const bundle = createStarterBundle(uid);
  try {
    // Single atomic batch: 1 site + 3 pages + 6 blocks = 10 writes (quota efficient!)
    const batch = writeBatch(db);

    batch.set(doc(db, 'sites', bundle.site.id), {
      ownerId: uid,
      siteName: clampString(bundle.site.siteName, CMS_LIMITS.siteNameMax),
      tagline: clampString(bundle.site.tagline, CMS_LIMITS.taglineMax),
      accentColor: bundle.site.accentColor,
      footerText: clampString(bundle.site.footerText, CMS_LIMITS.footerTextMax),
      customCss: clampString(bundle.site.customCss, CMS_LIMITS.customCssMax),
      visibility: bundle.site.visibility,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const p of bundle.pages) {
      batch.set(doc(db, 'pages', p.id), {
        siteId: uid,
        ownerId: uid,
        title: clampString(p.title, CMS_LIMITS.pageTitleMax),
        slug: slugify(p.slug),
        navLabel: clampString(p.navLabel, CMS_LIMITS.navLabelMax),
        seoDescription: clampString(p.seoDescription, CMS_LIMITS.seoDescriptionMax),
        pageType: p.pageType,
        status: p.status,
        showInNav: p.showInNav,
        orderIndex: clampNumber(p.orderIndex, 0, 10000),
        iframeMode: p.iframeMode,
        iframeUrl: isValidHttpOrAssetUrl(p.iframeUrl) ? clampString(p.iframeUrl, CMS_LIMITS.iframeUrlMax) : '',
        iframeCode: clampString(p.iframeCode, CMS_LIMITS.iframeCodeMax),
        iframeShowBar: p.iframeShowBar,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const blocksByPage: Record<string, ContentBlockDoc[]> = {};
    for (const b of bundle.blocks) {
      if (!blocksByPage[b.pageId]) blocksByPage[b.pageId] = [];
      blocksByPage[b.pageId].push(b);

      batch.set(doc(db, 'pages', b.pageId, 'blocks', b.id), sanitizeBlockPayload(b, uid));
    }

    await batch.commit();
    return { site: bundle.site, pages: bundle.pages, blocksByPage };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveSiteConfig(site: SiteConfig, uid: string): Promise<void> {
  const path = `sites/${uid}`;
  try {
    await updateDoc(doc(db, 'sites', uid), {
      siteName: clampString(site.siteName.trim() || 'Situs Tanpa Nama', CMS_LIMITS.siteNameMax),
      tagline: clampString(site.tagline.trim(), CMS_LIMITS.taglineMax),
      accentColor: site.accentColor,
      footerText: clampString(site.footerText.trim(), CMS_LIMITS.footerTextMax),
      customCss: clampString(site.customCss, CMS_LIMITS.customCssMax),
      visibility: site.visibility,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createPageDoc(page: PageDoc, uid: string): Promise<void> {
  const path = `pages/${page.id}`;
  try {
    await setDoc(doc(db, 'pages', page.id), {
      siteId: uid,
      ownerId: uid,
      title: clampString(page.title.trim() || 'Halaman Baru', CMS_LIMITS.pageTitleMax),
      slug: slugify(page.slug || page.title),
      navLabel: clampString(page.navLabel.trim() || page.title.trim() || 'Halaman', CMS_LIMITS.navLabelMax),
      seoDescription: clampString(page.seoDescription.trim(), CMS_LIMITS.seoDescriptionMax),
      pageType: page.pageType,
      status: page.status,
      showInNav: Boolean(page.showInNav),
      orderIndex: clampNumber(page.orderIndex, 0, 10000),
      iframeMode: page.iframeMode,
      iframeUrl: isValidHttpOrAssetUrl(page.iframeUrl)
        ? clampString(page.iframeUrl.trim(), CMS_LIMITS.iframeUrlMax)
        : '',
      iframeCode: clampString(page.iframeCode, CMS_LIMITS.iframeCodeMax),
      iframeShowBar: Boolean(page.iframeShowBar),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function savePageDoc(page: PageDoc): Promise<void> {
  const path = `pages/${page.id}`;
  try {
    await updateDoc(doc(db, 'pages', page.id), {
      title: clampString(page.title.trim() || 'Halaman Baru', CMS_LIMITS.pageTitleMax),
      slug: slugify(page.slug || page.title),
      navLabel: clampString(page.navLabel.trim() || page.title.trim() || 'Halaman', CMS_LIMITS.navLabelMax),
      seoDescription: clampString(page.seoDescription.trim(), CMS_LIMITS.seoDescriptionMax),
      pageType: page.pageType,
      status: page.status,
      showInNav: Boolean(page.showInNav),
      orderIndex: clampNumber(page.orderIndex, 0, 10000),
      iframeMode: page.iframeMode,
      iframeUrl: isValidHttpOrAssetUrl(page.iframeUrl)
        ? clampString(page.iframeUrl.trim(), CMS_LIMITS.iframeUrlMax)
        : '',
      iframeCode: clampString(page.iframeCode, CMS_LIMITS.iframeCodeMax),
      iframeShowBar: Boolean(page.iframeShowBar),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePageAndBlocks(pageId: string): Promise<void> {
  const path = `pages/${pageId}`;
  try {
    const blocksSnap = await getDocs(query(collection(db, 'pages', pageId, 'blocks'), limit(100)));
    const batch = writeBatch(db);
    blocksSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'pages', pageId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function reorderPagesBatch(orderedPages: PageDoc[]): Promise<void> {
  const path = 'pages';
  try {
    const batch = writeBatch(db);
    orderedPages.forEach((p, index) => {
      batch.update(doc(db, 'pages', p.id), {
        orderIndex: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

function sanitizeBlockPayload(block: ContentBlockDoc, ownerId: string) {
  const safeCards = (block.cards || []).slice(0, CMS_LIMITS.maxCards).map((c) => ({
    title: clampString(c.title || '', CMS_LIMITS.cardTitleMax),
    description: clampString(c.description || '', CMS_LIMITS.cardDescriptionMax),
  }));

  return {
    pageId: block.pageId,
    ownerId,
    type: block.type,
    orderIndex: clampNumber(block.orderIndex, 0, 10000),
    title: clampString(block.title || '', CMS_LIMITS.blockTitleMax),
    subtitle: clampString(block.subtitle || '', CMS_LIMITS.blockSubtitleMax),
    body: clampString(block.body || '', CMS_LIMITS.blockBodyMax),
    imageUrl: isValidHttpOrAssetUrl(block.imageUrl || '')
      ? clampString((block.imageUrl || '').trim(), CMS_LIMITS.imageUrlMax)
      : '',
    imageAlt: clampString(block.imageAlt || '', CMS_LIMITS.imageAltMax),
    caption: clampString(block.caption || '', CMS_LIMITS.captionMax),
    buttonLabel: clampString(block.buttonLabel || '', CMS_LIMITS.buttonLabelMax),
    buttonUrl: isValidButtonUrl(block.buttonUrl || '')
      ? clampString((block.buttonUrl || '').trim(), CMS_LIMITS.buttonUrlMax)
      : '',
    htmlContent: clampString(block.htmlContent || '', CMS_LIMITS.htmlContentMax),
    cssContent: clampString(block.cssContent || '', CMS_LIMITS.cssContentMax),
    iframeUrl: isValidHttpOrAssetUrl(block.iframeUrl || '')
      ? clampString((block.iframeUrl || '').trim(), CMS_LIMITS.iframeUrlMax)
      : '',
    iframeHeight: clampNumber(
      Number(block.iframeHeight) || 400,
      CMS_LIMITS.iframeHeightMin,
      CMS_LIMITS.iframeHeightMax
    ),
    align: block.align || 'left',
    cards: safeCards,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function createBlockDoc(block: ContentBlockDoc, uid: string): Promise<void> {
  const path = `pages/${block.pageId}/blocks/${block.id}`;
  try {
    await setDoc(doc(db, 'pages', block.pageId, 'blocks', block.id), sanitizeBlockPayload(block, uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveBlockDoc(block: ContentBlockDoc, uid: string): Promise<void> {
  const path = `pages/${block.pageId}/blocks/${block.id}`;
  try {
    const full = sanitizeBlockPayload(block, uid);
    await updateDoc(doc(db, 'pages', block.pageId, 'blocks', block.id), {
      type: full.type,
      orderIndex: full.orderIndex,
      title: full.title,
      subtitle: full.subtitle,
      body: full.body,
      imageUrl: full.imageUrl,
      imageAlt: full.imageAlt,
      caption: full.caption,
      buttonLabel: full.buttonLabel,
      buttonUrl: full.buttonUrl,
      htmlContent: full.htmlContent,
      cssContent: full.cssContent,
      iframeUrl: full.iframeUrl,
      iframeHeight: full.iframeHeight,
      align: full.align,
      cards: full.cards,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteBlockDoc(pageId: string, blockId: string): Promise<void> {
  const path = `pages/${pageId}/blocks/${blockId}`;
  try {
    await deleteDoc(doc(db, 'pages', pageId, 'blocks', blockId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function reorderBlocksBatch(pageId: string, orderedBlocks: ContentBlockDoc[]): Promise<void> {
  const path = `pages/${pageId}/blocks`;
  try {
    const batch = writeBatch(db);
    orderedBlocks.forEach((b, index) => {
      batch.update(doc(db, 'pages', pageId, 'blocks', b.id), {
        orderIndex: index,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
