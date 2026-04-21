import { 
  collection, 
  getDocs, 
  getDoc, 
  doc, 
  query, 
  orderBy, 
  setDoc,
  updateDoc
} from 'firebase/firestore';
import { db } from './firebase';
import { Project, KdpCategory, SiteContent } from '../types';

export const getProjects = async (): Promise<Project[]> => {
  const q = query(collection(db, 'projects'), orderBy('createdAt', 'desc'));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as Project));
};

export const getCategories = async (): Promise<KdpCategory[]> => {
  const q = query(collection(db, 'categories'), orderBy('orderIndex', 'asc'));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as KdpCategory));
};

export const getSiteConfig = async (): Promise<SiteContent | null> => {
  const docRef = doc(db, 'site_config', 'main');
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return docSnap.data().content as SiteContent;
  }
  return null;
};

export const updateSiteConfig = async (content: SiteContent) => {
  const docRef = doc(db, 'site_config', 'main');
  await setDoc(docRef, {
    content,
    updatedAt: new Date().toISOString()
  }, { merge: true });
};
