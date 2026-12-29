import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import type { WeeklyEvaluation, WeeklyEvaluationFormInput } from '../types/catering';
import { sanitizeInt } from '../utils/validation';

const COLLECTION = 'weeklyEvaluations';

export function subscribeWeeklyEvaluations(
  ownerId: string,
  onData: (items: WeeklyEvaluation[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, COLLECTION), where('ownerId', '==', ownerId), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: WeeklyEvaluation[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? ''),
          weekStart: String(d.weekStart ?? ''),
          weekEnd: String(d.weekEnd ?? ''),
          rating: Number(d.rating ?? 4),
          highlights: String(d.highlights ?? ''),
          issues: String(d.issues ?? ''),
          customerFeedback: String(d.customerFeedback ?? ''),
          nextWeekPlan: String(d.nextWeekPlan ?? ''),
          createdAt: d.createdAt ?? null,
          updatedAt: d.updatedAt ?? null,
        };
      });
      items.sort((a, b) => b.weekStart.localeCompare(a.weekStart));
      onData(items);
    },
    (error) => {
      onError(error);
      handleFirestoreError(error, OperationType.LIST, COLLECTION);
    }
  );
}

export async function createWeeklyEvaluation(
  ownerId: string,
  input: WeeklyEvaluationFormInput
): Promise<string> {
  const ref = doc(collection(db, COLLECTION));
  try {
    const batch = writeBatch(db);
    batch.set(ref, {
      ownerId,
      weekStart: input.weekStart,
      weekEnd: input.weekEnd,
      rating: sanitizeInt(input.rating, 1, 5),
      highlights: input.highlights.trim().slice(0, 1000),
      issues: input.issues.trim().slice(0, 1000),
      customerFeedback: input.customerFeedback.trim().slice(0, 1000),
      nextWeekPlan: input.nextWeekPlan.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${ref.id}`);
  }
}

export async function updateWeeklyEvaluation(
  evaluationId: string,
  input: WeeklyEvaluationFormInput
): Promise<void> {
  const path = `${COLLECTION}/${evaluationId}`;
  try {
    await updateDoc(doc(db, COLLECTION, evaluationId), {
      rating: sanitizeInt(input.rating, 1, 5),
      highlights: input.highlights.trim().slice(0, 1000),
      issues: input.issues.trim().slice(0, 1000),
      customerFeedback: input.customerFeedback.trim().slice(0, 1000),
      nextWeekPlan: input.nextWeekPlan.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWeeklyEvaluation(evaluationId: string): Promise<void> {
  const path = `${COLLECTION}/${evaluationId}`;
  try {
    await deleteDoc(doc(db, COLLECTION, evaluationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
