import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import { ShiftOverride, ShiftType, VacationPlan } from '../types/schedule';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_OP_RE = /^[a-z0-9_]{2,64}$/;
const VALID_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_TIME_RE = /^(\d{2}:\d{2})?$/;

function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function makeOverrideId(operatorId: string, date: string): string {
  return `${operatorId}__${date}`;
}

export function subscribeToShiftOverrides(
  uid: string,
  onData: (items: ShiftOverride[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'shiftOverrides';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ShiftOverride[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          ownerId: String(d.ownerId || ''),
          operatorId: String(d.operatorId || ''),
          date: String(d.date || ''),
          shiftType: (d.shiftType || 'descanso') as ShiftType,
          customLabel: String(d.customLabel || ''),
          startTime: String(d.startTime || ''),
          endTime: String(d.endTime || ''),
          note: String(d.note || ''),
          planId: String(d.planId || ''),
        });
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToVacationPlans(
  uid: string,
  onData: (items: VacationPlan[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'vacationPlans';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: VacationPlan[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        items.push({
          id: docSnap.id,
          ownerId: String(d.ownerId || ''),
          operatorId: String(d.operatorId || ''),
          startDate: String(d.startDate || ''),
          endDate: String(d.endDate || ''),
          coverageMode: (d.coverageMode || '12h_2_turnos') as VacationPlan['coverageMode'],
          dayCoverOperatorId: String(d.dayCoverOperatorId || ''),
          nightCoverOperatorId: String(d.nightCoverOperatorId || ''),
          reason: String(d.reason || ''),
          status: (d.status || 'active') as 'active' | 'cancelled',
        });
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveShiftOverrideCloud(
  uid: string,
  input: Omit<ShiftOverride, 'id' | 'ownerId'>,
  existingIds: Set<string>
): Promise<void> {
  const id = makeOverrideId(input.operatorId, input.date);
  if (!VALID_ID_RE.test(id) || !VALID_OP_RE.test(input.operatorId) || !VALID_DATE_RE.test(input.date)) {
    throw new Error('Identificador o fecha inválida para guardar turno.');
  }

  const startTime = VALID_TIME_RE.test(input.startTime) ? input.startTime : '';
  const endTime = VALID_TIME_RE.test(input.endTime) ? input.endTime : '';
  const customLabel = sanitizeString(input.customLabel, 32);
  const note = sanitizeString(input.note, 160);
  const planId = VALID_ID_RE.test(input.planId) ? input.planId : '';
  const path = `shiftOverrides/${id}`;
  const ref = doc(db, 'shiftOverrides', id);

  try {
    if (existingIds.has(id)) {
      await updateDoc(ref, {
        shiftType: input.shiftType,
        customLabel,
        startTime,
        endTime,
        note,
        planId,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        operatorId: input.operatorId,
        date: input.date,
        shiftType: input.shiftType,
        customLabel,
        startTime,
        endTime,
        note,
        planId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existingIds.has(id) ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteShiftOverrideCloud(operatorId: string, date: string): Promise<void> {
  const id = makeOverrideId(operatorId, date);
  const path = `shiftOverrides/${id}`;
  try {
    await deleteDoc(doc(db, 'shiftOverrides', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBatchShiftOverridesCloud(
  uid: string,
  overrides: Array<Omit<ShiftOverride, 'id' | 'ownerId'>>,
  existingIds: Set<string>,
  plan?: Omit<VacationPlan, 'ownerId'>
): Promise<void> {
  const path = 'shiftOverrides';
  try {
    const batch = writeBatch(db);

    if (plan) {
      const planRef = doc(db, 'vacationPlans', plan.id);
      batch.set(planRef, {
        ownerId: uid,
        operatorId: plan.operatorId,
        startDate: plan.startDate,
        endDate: plan.endDate,
        coverageMode: plan.coverageMode,
        dayCoverOperatorId: plan.dayCoverOperatorId,
        nightCoverOperatorId: plan.nightCoverOperatorId,
        reason: sanitizeString(plan.reason, 160),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of overrides) {
      const id = makeOverrideId(item.operatorId, item.date);
      if (!VALID_ID_RE.test(id)) continue;
      const ref = doc(db, 'shiftOverrides', id);
      const startTime = VALID_TIME_RE.test(item.startTime) ? item.startTime : '';
      const endTime = VALID_TIME_RE.test(item.endTime) ? item.endTime : '';
      const customLabel = sanitizeString(item.customLabel, 32);
      const note = sanitizeString(item.note, 160);
      const planId = item.planId && VALID_ID_RE.test(item.planId) ? item.planId : '';

      if (existingIds.has(id)) {
        batch.update(ref, {
          shiftType: item.shiftType,
          customLabel,
          startTime,
          endTime,
          note,
          planId,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: uid,
          operatorId: item.operatorId,
          date: item.date,
          shiftType: item.shiftType,
          customLabel,
          startTime,
          endTime,
          note,
          planId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function cancelVacationPlanCloud(
  uid: string,
  planId: string
): Promise<void> {
  const path = `vacationPlans/${planId}`;
  try {
    const overridesQ = query(
      collection(db, 'shiftOverrides'),
      where('ownerId', '==', uid),
      where('planId', '==', planId),
      limit(200)
    );
    const snap = await getDocs(overridesQ);
    const batch = writeBatch(db);
    snap.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    batch.update(doc(db, 'vacationPlans', planId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
