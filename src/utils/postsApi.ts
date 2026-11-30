import { collection, doc, getDoc, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/firebase';

export interface PostMeta {
  title: string;
  date: string;
  description: string;
}

export interface Post {
  id: string;
  meta: PostMeta;
  content: string;
}

function toPost(id: string, data: Record<string, unknown>): Post {
  return {
    id,
    meta: {
      title: String(data.title ?? ''),
      date: String(data.date ?? ''),
      description: String(data.description ?? ''),
    },
    content: String(data.content ?? ''),
  };
}

export async function getAllPosts(): Promise<Post[]> {
  const snapshot = await getDocs(query(collection(db, 'posts'), orderBy('date', 'desc')));
  return snapshot.docs.map((d) => toPost(d.id, d.data()));
}

export async function getPost(id: string): Promise<Post | null> {
  const snapshot = await getDoc(doc(db, 'posts', id));
  if (!snapshot.exists()) return null;
  return toPost(snapshot.id, snapshot.data());
}
