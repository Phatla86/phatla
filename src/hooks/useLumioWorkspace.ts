import { useCallback, useEffect, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../lib/firebase';
import {
  LUMIO_INITIAL_MATRIX,
  LUMIO_INITIAL_STAFF,
  LUMIO_INITIAL_TASKS,
  LUMIO_WEEK_DATES,
  ParsedLumioCsvResult,
  diffScheduleShifts,
  parseLumioCsv,
} from '../lib/lumioSeed';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  ChecklistItem,
  DEFAULT_BRANCH,
  DEFAULT_JOIN_CODE,
  DEFAULT_WEEK_START,
  DEFAULT_WORKSPACE_ID,
  MemberRole,
  NotificationType,
  PushNotificationEvent,
  SHIFT_META,
  ShiftEntry,
  StaffProfile,
  TaskPriority,
  TaskShiftFilter,
  TaskStatus,
  WorkTask,
  Workspace,
  WorkspaceMember,
  clampText,
  isValidGoogleSheetUrl,
  sanitizeId,
} from '../types/lumio';

function toDate(val: unknown): Date {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return new Date();
}

export interface SheetSyncOutcome {
  ok: boolean;
  status: 'updated' | 'no_changes' | 'error';
  message: string;
  changedCount: number;
  weekStart?: string;
}

export function useLumioWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [memberLoading, setMemberLoading] = useState(true);
  const [member, setMember] = useState<WorkspaceMember | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [staffList, setStaffList] = useState<StaffProfile[]>([]);
  const [membersList, setMembersList] = useState<WorkspaceMember[]>([]);
  const [shifts, setShifts] = useState<ShiftEntry[]>([]);
  const [tasks, setTasks] = useState<WorkTask[]>([]);
  const [notifications, setNotifications] = useState<PushNotificationEvent[]>([]);
  const [busyAction, setBusyAction] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [lastSyncError, setLastSyncError] = useState<string>('');
  const [shiftsHydrated, setShiftsHydrated] = useState(false);
  const autoSyncedOnOpenRef = useRef(false);

  const workspaceId = DEFAULT_WORKSPACE_ID;

  // 1. Auth readiness subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setMember(null);
        setWorkspace(null);
        setStaffList([]);
        setMembersList([]);
        setShifts([]);
        setTasks([]);
        setNotifications([]);
        setShiftsHydrated(false);
        autoSyncedOnOpenRef.current = false;
        setMemberLoading(false);
      }
    });
    return unsub;
  }, []);

  // 2. Load current member membership doc once auth is ready
  useEffect(() => {
    if (!authReady || !user) return;
    setMemberLoading(true);
    const memberPath = `workspaces/${workspaceId}/members/${user.uid}`;
    const memberRef = doc(db, 'workspaces', workspaceId, 'members', user.uid);

    const unsub = onSnapshot(
      memberRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setMember({
            uid: d.uid,
            workspaceId: d.workspaceId,
            staffId: d.staffId || '',
            staffName: d.staffName || user.displayName || 'Thành viên',
            role: d.role === 'manager' ? 'manager' : 'employee',
            branch: d.branch || DEFAULT_BRANCH,
            notificationsEnabled: Boolean(d.notificationsEnabled ?? true),
            lastReadNotifAt: toDate(d.lastReadNotifAt),
            joinedAt: toDate(d.joinedAt),
            updatedAt: toDate(d.updatedAt),
          });
        } else {
          setMember(null);
        }
        setMemberLoading(false);
      },
      (error) => {
        setMemberLoading(false);
        handleFirestoreError(error, OperationType.GET, memberPath);
      }
    );

    return unsub;
  }, [authReady, user, workspaceId]);

  // 3. Attach live workspace listeners ONLY when user is authenticated AND a verified workspace member
  useEffect(() => {
    if (!authReady || !user || !member) return;

    const wsPath = `workspaces/${workspaceId}`;
    const unsubWs = onSnapshot(
      doc(db, 'workspaces', workspaceId),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setWorkspace({
            id: d.id,
            name: d.name,
            branch: d.branch,
            joinCode: d.joinCode,
            ownerUid: d.ownerUid,
            seeded: Boolean(d.seeded),
            sheetUrl: d.sheetUrl || '',
            lastSyncSummary: d.lastSyncSummary || '',
            lastSyncedAt: toDate(d.lastSyncedAt || d.updatedAt),
            createdAt: toDate(d.createdAt),
            updatedAt: toDate(d.updatedAt),
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, wsPath)
    );

    const staffPath = `workspaces/${workspaceId}/staff`;
    const staffQuery = query(
      collection(db, 'workspaces', workspaceId, 'staff'),
      where('workspaceId', '==', workspaceId),
      limit(30)
    );
    const unsubStaff = onSnapshot(
      staffQuery,
      (snap) => {
        const items: StaffProfile[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            workspaceId: d.workspaceId,
            name: d.name,
            roleTitle: d.roleTitle,
            branch: d.branch,
            defaultShiftCode: d.defaultShiftCode,
            linkedUid: d.linkedUid || '',
            order: Number(d.order || 0),
            createdAt: toDate(d.createdAt),
            updatedAt: toDate(d.updatedAt),
          };
        });
        items.sort((a, b) => a.order - b.order);
        setStaffList(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, staffPath)
    );

    const membersPath = `workspaces/${workspaceId}/members`;
    const membersQuery = query(
      collection(db, 'workspaces', workspaceId, 'members'),
      where('workspaceId', '==', workspaceId),
      limit(30)
    );
    const unsubMembers = onSnapshot(
      membersQuery,
      (snap) => {
        const items: WorkspaceMember[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: d.uid,
            workspaceId: d.workspaceId,
            staffId: d.staffId || '',
            staffName: d.staffName,
            role: d.role === 'manager' ? 'manager' : 'employee',
            branch: d.branch,
            notificationsEnabled: Boolean(d.notificationsEnabled ?? true),
            lastReadNotifAt: toDate(d.lastReadNotifAt),
            joinedAt: toDate(d.joinedAt),
            updatedAt: toDate(d.updatedAt),
          };
        });
        setMembersList(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, membersPath)
    );

    const shiftsPath = `workspaces/${workspaceId}/shifts`;
    const shiftsQuery = query(
      collection(db, 'workspaces', workspaceId, 'shifts'),
      where('workspaceId', '==', workspaceId),
      limit(150)
    );
    const unsubShifts = onSnapshot(
      shiftsQuery,
      (snap) => {
        const items: ShiftEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            workspaceId: d.workspaceId,
            weekStart: d.weekStart,
            date: d.date,
            dayLabel: d.dayLabel,
            staffId: d.staffId,
            staffName: d.staffName,
            branch: d.branch,
            shiftCode: d.shiftCode,
            startTime: d.startTime || '',
            endTime: d.endTime || '',
            breakStart: d.breakStart || '',
            breakEnd: d.breakEnd || '',
            note: d.note || '',
            updatedByUid: d.updatedByUid,
            createdAt: toDate(d.createdAt),
            updatedAt: toDate(d.updatedAt),
          };
        });
        setShifts(items);
        setShiftsHydrated(true);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, shiftsPath)
    );

    const tasksPath = `workspaces/${workspaceId}/tasks`;
    const tasksQuery = query(
      collection(db, 'workspaces', workspaceId, 'tasks'),
      where('workspaceId', '==', workspaceId),
      limit(80)
    );
    const unsubTasks = onSnapshot(
      tasksQuery,
      (snap) => {
        const items: WorkTask[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            workspaceId: d.workspaceId,
            date: d.date,
            shiftCode: d.shiftCode,
            title: d.title,
            description: d.description || '',
            assigneeStaffId: d.assigneeStaffId,
            priority: d.priority,
            dueTime: d.dueTime || '',
            status: d.status,
            checklist: Array.isArray(d.checklist) ? d.checklist : [],
            createdByUid: d.createdByUid,
            completedByUid: d.completedByUid || '',
            createdAt: toDate(d.createdAt),
            updatedAt: toDate(d.updatedAt),
          };
        });
        items.sort((a, b) => a.date.localeCompare(b.date) || a.dueTime.localeCompare(b.dueTime));
        setTasks(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, tasksPath)
    );

    const notifPath = `workspaces/${workspaceId}/notifications`;
    const notifQuery = query(
      collection(db, 'workspaces', workspaceId, 'notifications'),
      where('workspaceId', '==', workspaceId),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubNotifs = onSnapshot(
      notifQuery,
      (snap) => {
        const items: PushNotificationEvent[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: d.id,
            workspaceId: d.workspaceId,
            targetStaffId: d.targetStaffId,
            type: d.type,
            title: d.title,
            body: d.body,
            actorUid: d.actorUid,
            actorName: d.actorName,
            createdAt: toDate(d.createdAt),
          };
        });
        setNotifications(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, notifPath)
    );

    return () => {
      unsubWs();
      unsubStaff();
      unsubMembers();
      unsubShifts();
      unsubTasks();
      unsubNotifs();
    };
  }, [authReady, user, member?.uid, workspaceId]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const isBootstrappedAdmin =
    Boolean(user?.emailVerified) &&
    user?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

  const emitNotification = useCallback(
    async (
      targetStaffId: string,
      type: NotificationType,
      title: string,
      body: string
    ) => {
      if (!user || !member) return;
      const notifId = `n_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const path = `workspaces/${workspaceId}/notifications/${notifId}`;
      try {
        await setDoc(doc(db, 'workspaces', workspaceId, 'notifications', notifId), {
          id: notifId,
          workspaceId,
          targetStaffId: sanitizeId(targetStaffId, 'all'),
          type,
          title: clampText(title, 120),
          body: clampText(body, 260),
          actorUid: user.uid,
          actorName: clampText(member.staffName || user.displayName || 'Thành viên', 60),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [user, member, workspaceId]
  );

  // Explicit user-triggered workspace initialization + Lumio initial seed
  const initializeAndSeedWorkspace = useCallback(
    async (chosenStaffId: string) => {
      if (!user) return;
      setBusyAction(true);
      const staffDef =
        LUMIO_INITIAL_STAFF.find((s) => s.id === chosenStaffId) || LUMIO_INITIAL_STAFF[4];

      try {
        if (isBootstrappedAdmin) {
          const adminPath = `admins/${user.uid}`;
          const adminRef = doc(db, 'admins', user.uid);
          try {
            const adminSnap = await getDoc(adminRef);
            if (!adminSnap.exists()) {
              await setDoc(adminRef, {
                uid: user.uid,
                email: clampText(user.email || BOOTSTRAPPED_ADMIN_EMAIL, 160),
                createdAt: serverTimestamp(),
              });
            }
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, adminPath);
          }
        }

        const profilePath = `users/${user.uid}/private/profile`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'private', 'profile'), {
            uid: user.uid,
            email: clampText(user.email || 'user@lumio.local', 160),
            displayName: clampText(user.displayName || staffDef.name, 80),
            workspaceId,
            staffId: staffDef.id,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, profilePath);
        }

        const wsPath = `workspaces/${workspaceId}`;
        const wsRef = doc(db, 'workspaces', workspaceId);
        let alreadySeeded = false;
        try {
          const wsSnap = await getDoc(wsRef);
          const wsData = wsSnap.exists() ? wsSnap.data() : null;
          alreadySeeded = Boolean(wsData?.seeded);

          if (!wsSnap.exists()) {
            await setDoc(wsRef, {
              id: workspaceId,
              name: 'Lumio — Đội ngũ Sale',
              branch: DEFAULT_BRANCH,
              joinCode: DEFAULT_JOIN_CODE,
              ownerUid: user.uid,
              seeded: true,
              sheetUrl: '',
              lastSyncSummary: 'Đã nạp dữ liệu gốc Lumio (7/12 - 13/12)',
              lastSyncedAt: serverTimestamp(),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else if (
            !alreadySeeded ||
            wsData?.sheetUrl === undefined ||
            wsData?.lastSyncSummary === undefined ||
            wsData?.lastSyncedAt === undefined
          ) {
            await updateDoc(wsRef, {
              seeded: true,
              sheetUrl: typeof wsData?.sheetUrl === 'string' ? wsData.sheetUrl : '',
              lastSyncSummary:
                typeof wsData?.lastSyncSummary === 'string'
                  ? wsData.lastSyncSummary
                  : 'Đã nạp dữ liệu gốc Lumio (7/12 - 13/12)',
              lastSyncedAt: wsData?.lastSyncedAt ?? serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, wsPath);
        }

        const memberPath = `workspaces/${workspaceId}/members/${user.uid}`;
        const memberRef = doc(db, 'workspaces', workspaceId, 'members', user.uid);
        try {
          const memberSnap = await getDoc(memberRef);
          if (!memberSnap.exists()) {
            await setDoc(memberRef, {
              uid: user.uid,
              workspaceId,
              staffId: staffDef.id,
              staffName: staffDef.name,
              role: 'manager',
              branch: DEFAULT_BRANCH,
              notificationsEnabled: true,
              lastReadNotifAt: serverTimestamp(),
              joinedAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(memberRef, {
              staffId: staffDef.id,
              staffName: staffDef.name,
              role: 'manager',
              branch: DEFAULT_BRANCH,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, memberPath);
        }

        if (!alreadySeeded) {
          const batch = writeBatch(db);
          for (const s of LUMIO_INITIAL_STAFF) {
            batch.set(doc(db, 'workspaces', workspaceId, 'staff', s.id), {
              id: s.id,
              workspaceId,
              name: s.name,
              roleTitle: s.roleTitle,
              branch: s.branch,
              defaultShiftCode: s.defaultShiftCode,
              linkedUid: s.id === staffDef.id ? user.uid : '',
              order: s.order,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            const weekShifts = LUMIO_INITIAL_MATRIX[s.id] || [];
            LUMIO_WEEK_DATES.forEach((day, idx) => {
              const shiftCode = weekShifts[idx] || 'OFF';
              const meta = SHIFT_META[shiftCode];
              const shiftId = `${day.date.replace(/-/g, '')}_${s.id}`;
              batch.set(doc(db, 'workspaces', workspaceId, 'shifts', shiftId), {
                id: shiftId,
                workspaceId,
                weekStart: DEFAULT_WEEK_START,
                date: day.date,
                dayLabel: day.dayLabel,
                staffId: s.id,
                staffName: s.name,
                branch: s.branch,
                shiftCode,
                startTime: meta.startTime,
                endTime: meta.endTime,
                breakStart: meta.breakStart,
                breakEnd: meta.breakEnd,
                note: '',
                updatedByUid: user.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            });
          }

          for (const t of LUMIO_INITIAL_TASKS) {
            batch.set(doc(db, 'workspaces', workspaceId, 'tasks', t.id), {
              id: t.id,
              workspaceId,
              date: t.date,
              shiftCode: t.shiftCode,
              title: t.title,
              description: t.description,
              assigneeStaffId: t.assigneeStaffId,
              priority: t.priority,
              dueTime: t.dueTime,
              status: 'todo',
              checklist: t.checklist,
              createdByUid: user.uid,
              completedByUid: '',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          const welcomeNotifId = 'notif_lumio_welcome';
          batch.set(doc(db, 'workspaces', workspaceId, 'notifications', welcomeNotifId), {
            id: welcomeNotifId,
            workspaceId,
            targetStaffId: 'all',
            type: 'sunday_schedule',
            title: 'Đã sẵn sàng đồng bộ Google Sheet',
            body: 'Dán link Google Sheet lịch Lumio trong mục Đồng bộ để tự cập nhật mỗi khi mở app.',
            actorUid: user.uid,
            actorName: staffDef.name,
            createdAt: serverTimestamp(),
          });

          try {
            await batch.commit();
          } catch (error) {
            handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/seed`);
          }
        }
      } finally {
        setBusyAction(false);
      }
    },
    [user, isBootstrappedAdmin, workspaceId]
  );

  // Employee self-onboarding with branch joinCode
  const joinWorkspaceWithCode = useCallback(
    async (joinCodeInput: string, staffDef: { id: string; name: string }) => {
      if (!user) return;
      const cleanCode = joinCodeInput.trim().toUpperCase();
      setBusyAction(true);
      const memberPath = `workspaces/${workspaceId}/members/${user.uid}`;
      try {
        await setDoc(doc(db, 'users', user.uid, 'private', 'profile'), {
          uid: user.uid,
          email: clampText(user.email || 'staff@lumio.local', 160),
          displayName: clampText(user.displayName || staffDef.name, 80),
          workspaceId,
          staffId: staffDef.id,
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'workspaces', workspaceId, 'members', user.uid), {
          uid: user.uid,
          workspaceId,
          staffId: staffDef.id,
          staffName: staffDef.name,
          role: 'employee',
          branch: DEFAULT_BRANCH,
          joinCode: cleanCode,
          notificationsEnabled: true,
          lastReadNotifAt: serverTimestamp(),
          joinedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const staffRef = doc(db, 'workspaces', workspaceId, 'staff', staffDef.id);
        const staffSnap = await getDoc(staffRef);
        if (staffSnap.exists() && !staffSnap.data().linkedUid) {
          await updateDoc(staffRef, {
            linkedUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, memberPath);
      } finally {
        setBusyAction(false);
      }
    },
    [user, workspaceId]
  );

  // Preview Google Sheet URL before saving/syncing
  const previewGoogleSheetUrl = useCallback(
    async (
      sheetUrl: string
    ): Promise<{ ok: true; parsed: ParsedLumioCsvResult } | { ok: false; error: string }> => {
      const cleanUrl = sheetUrl.trim();
      if (!isValidGoogleSheetUrl(cleanUrl)) {
        return {
          ok: false,
          error:
            'Link phải bắt đầu bằng https://docs.google.com/spreadsheets/d/...',
        };
      }
      try {
        const res = await fetch('/api/sheet-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sheetUrl: cleanUrl }),
        });
        const data = (await res.json()) as { csvText?: string; error?: string };
        if (!res.ok || !data.csvText) {
          return {
            ok: false,
            error: data.error || 'Không thể đọc dữ liệu từ Google Sheet.',
          };
        }
        const parsed = parseLumioCsv(data.csvText, DEFAULT_WEEK_START);
        if (parsed.errors.length > 0) {
          return { ok: false, error: parsed.errors[0] };
        }
        return { ok: true, parsed };
      } catch {
        return {
          ok: false,
          error: 'Lỗi mạng khi kiểm tra Google Sheet. Vui lòng thử lại.',
        };
      }
    },
    []
  );

  // Read-only sync from Google Sheet URL -> diff against Firestore -> update changed shifts -> notify
  const syncFromGoogleSheet = useCallback(
    async (sheetUrlOverride?: string): Promise<SheetSyncOutcome> => {
      if (!user || !member) {
        return { ok: false, status: 'error', message: 'Chưa đăng nhập.', changedCount: 0 };
      }
      const targetUrl = (sheetUrlOverride ?? workspace?.sheetUrl ?? '').trim();
      if (!isValidGoogleSheetUrl(targetUrl)) {
        return {
          ok: false,
          status: 'error',
          message: 'Chưa gắn đường link Google Sheet hợp lệ.',
          changedCount: 0,
        };
      }

      setSyncingSheet(true);
      setLastSyncError('');

      try {
        const res = await fetch('/api/sheet-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sheetUrl: targetUrl }),
        });
        const data = (await res.json()) as { csvText?: string; error?: string };

        if (!res.ok || !data.csvText) {
          const msg = data.error || 'Không thể đọc Google Sheet.';
          setLastSyncError(msg);
          return { ok: false, status: 'error', message: msg, changedCount: 0 };
        }

        const parsed = parseLumioCsv(data.csvText, DEFAULT_WEEK_START);
        if (parsed.errors.length > 0) {
          setLastSyncError(parsed.errors[0]);
          return { ok: false, status: 'error', message: parsed.errors[0], changedCount: 0 };
        }

        const { changedCells, summaryText } = diffScheduleShifts(shifts, parsed);
        const batch = writeBatch(db);
        const existingStaffIds = new Set(staffList.map((s) => s.id));
        const existingShiftIds = new Set(shifts.map((s) => s.id));

        // Add any newly appearing staff from Google Sheet
        parsed.rows.forEach((row, rIdx) => {
          if (!existingStaffIds.has(row.staffId)) {
            batch.set(doc(db, 'workspaces', workspaceId, 'staff', row.staffId), {
              id: row.staffId,
              workspaceId,
              name: row.staffName,
              roleTitle: row.roleTitle,
              branch: row.branch,
              defaultShiftCode: row.shifts[0] || 'MORNING',
              linkedUid: '',
              order: staffList.length + rIdx + 1,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        // Write ONLY changed shifts for quota & notification precision
        if (changedCells.length > 0) {
          const changedIdSet = new Set(changedCells.map((c) => c.shiftId));

          parsed.rows.forEach((row) => {
            parsed.weekDays.forEach((day, dIdx) => {
              const shiftId = `${day.date.replace(/-/g, '')}_${row.staffId}`;
              if (!changedIdSet.has(shiftId)) return;

              const shiftCode = row.shifts[dIdx] || 'OFF';
              const meta = SHIFT_META[shiftCode];
              const shiftRef = doc(db, 'workspaces', workspaceId, 'shifts', shiftId);

              if (existingShiftIds.has(shiftId)) {
                batch.update(shiftRef, {
                  weekStart: parsed.weekStart,
                  date: day.date,
                  dayLabel: day.dayLabel,
                  staffId: row.staffId,
                  staffName: row.staffName,
                  branch: row.branch,
                  shiftCode,
                  startTime: meta.startTime,
                  endTime: meta.endTime,
                  breakStart: meta.breakStart,
                  breakEnd: meta.breakEnd,
                  note: 'Đồng bộ từ Google Sheet',
                  updatedByUid: user.uid,
                  updatedAt: serverTimestamp(),
                });
              } else {
                batch.set(shiftRef, {
                  id: shiftId,
                  workspaceId,
                  weekStart: parsed.weekStart,
                  date: day.date,
                  dayLabel: day.dayLabel,
                  staffId: row.staffId,
                  staffName: row.staffName,
                  branch: row.branch,
                  shiftCode,
                  startTime: meta.startTime,
                  endTime: meta.endTime,
                  breakStart: meta.breakStart,
                  breakEnd: meta.breakEnd,
                  note: 'Đồng bộ từ Google Sheet',
                  updatedByUid: user.uid,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
            });
          });

          const notifId = `n_gs_${Date.now()}`;
          batch.set(doc(db, 'workspaces', workspaceId, 'notifications', notifId), {
            id: notifId,
            workspaceId,
            targetStaffId: 'all',
            type: 'shift_updated',
            title: clampText(`Google Sheet có ${changedCells.length} ca thay đổi`, 120),
            body: clampText(summaryText, 260),
            actorUid: user.uid,
            actorName: clampText(member.staffName || 'Thành viên', 60),
            createdAt: serverTimestamp(),
          });
        }

        // Update workspace sheetUrl & lastSyncedAt
        batch.update(doc(db, 'workspaces', workspaceId), {
          sheetUrl: clampText(targetUrl, 500),
          lastSyncSummary: clampText(summaryText, 200),
          lastSyncedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `workspaces/${workspaceId}`);
        }

        if (changedCells.length > 0) {
          return {
            ok: true,
            status: 'updated',
            message: `Đã cập nhật ${changedCells.length} ca thay đổi: ${summaryText}`,
            changedCount: changedCells.length,
            weekStart: parsed.weekStart,
          };
        }

        return {
          ok: true,
          status: 'no_changes',
          message: 'Đã đồng bộ Google Sheet — chưa có thay đổi ca mới.',
          changedCount: 0,
          weekStart: parsed.weekStart,
        };
      } catch {
        const msg = 'Không thể đồng bộ Google Sheet vào lúc này.';
        setLastSyncError(msg);
        return { ok: false, status: 'error', message: msg, changedCount: 0 };
      } finally {
        setSyncingSheet(false);
      }
    },
    [user, member, workspace?.sheetUrl, workspaceId, shifts, staffList]
  );

  // Automatically sync once on app open if a Google Sheet URL is configured
  useEffect(() => {
    if (
      !authReady ||
      !user ||
      !member ||
      !shiftsHydrated ||
      !workspace?.sheetUrl ||
      autoSyncedOnOpenRef.current
    ) {
      return;
    }
    autoSyncedOnOpenRef.current = true;
    void syncFromGoogleSheet(workspace.sheetUrl);
  }, [authReady, user, member, shiftsHydrated, workspace?.sheetUrl, syncFromGoogleSheet]);

  const createTask = useCallback(
    async (input: {
      date: string;
      shiftCode: TaskShiftFilter;
      title: string;
      description: string;
      assigneeStaffId: string;
      priority: TaskPriority;
      dueTime: string;
      checklistTexts: string[];
    }) => {
      if (!user || !member) return;
      const taskId = `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const taskPath = `workspaces/${workspaceId}/tasks/${taskId}`;

      const checklist: ChecklistItem[] = input.checklistTexts
        .map((t) => clampText(t, 120))
        .filter(Boolean)
        .slice(0, 12)
        .map((text, idx) => ({
          id: `item_${idx + 1}`,
          text,
          done: false,
        }));

      try {
        await setDoc(doc(db, 'workspaces', workspaceId, 'tasks', taskId), {
          id: taskId,
          workspaceId,
          date: input.date,
          shiftCode: input.shiftCode,
          title: clampText(input.title, 140),
          description: clampText(input.description, 400),
          assigneeStaffId: sanitizeId(input.assigneeStaffId, 'all'),
          priority: input.priority,
          dueTime: clampText(input.dueTime, 5),
          status: 'todo',
          checklist,
          createdByUid: user.uid,
          completedByUid: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await emitNotification(
          input.assigneeStaffId,
          'task_assigned',
          'Công việc mới được tạo',
          `${clampText(input.title, 100)} (Hạn ${input.dueTime || 'trong ca'}).`
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, taskPath);
      }
    },
    [user, member, workspaceId, emitNotification]
  );

  const toggleTaskChecklistItem = useCallback(
    async (task: WorkTask, itemId: string) => {
      if (!user) return;
      const taskPath = `workspaces/${workspaceId}/tasks/${task.id}`;
      const nextChecklist = task.checklist.map((c) =>
        c.id === itemId ? { ...c, done: !c.done } : c
      );
      const allDone = nextChecklist.length > 0 && nextChecklist.every((c) => c.done);
      const someDone = nextChecklist.some((c) => c.done);
      const nextStatus: TaskStatus = allDone ? 'done' : someDone ? 'in_progress' : 'todo';

      try {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'tasks', task.id), {
          checklist: nextChecklist,
          status: nextStatus,
          completedByUid: nextStatus === 'done' ? user.uid : '',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, taskPath);
      }
    },
    [user, workspaceId]
  );

  const setTaskStatus = useCallback(
    async (task: WorkTask, nextStatus: TaskStatus) => {
      if (!user || !member) return;
      const taskPath = `workspaces/${workspaceId}/tasks/${task.id}`;
      const nextChecklist =
        nextStatus === 'done'
          ? task.checklist.map((c) => ({ ...c, done: true }))
          : nextStatus === 'todo'
            ? task.checklist.map((c) => ({ ...c, done: false }))
            : task.checklist;

      try {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'tasks', task.id), {
          status: nextStatus,
          checklist: nextChecklist,
          completedByUid: nextStatus === 'done' ? user.uid : '',
          updatedAt: serverTimestamp(),
        });

        if (nextStatus === 'done') {
          await emitNotification(
            'managers',
            'task_completed',
            'Hoàn thành công việc',
            `${member.staffName} đã hoàn thành: ${task.title}.`
          );
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, taskPath);
      }
    },
    [user, member, workspaceId, emitNotification]
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      const taskPath = `workspaces/${workspaceId}/tasks/${taskId}`;
      try {
        await deleteDoc(doc(db, 'workspaces', workspaceId, 'tasks', taskId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, taskPath);
      }
    },
    [workspaceId]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!user || !member) return;
    const memberPath = `workspaces/${workspaceId}/members/${user.uid}`;
    try {
      await updateDoc(doc(db, 'workspaces', workspaceId, 'members', user.uid), {
        lastReadNotifAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, memberPath);
    }
  }, [user, member, workspaceId]);

  const toggleNotificationsEnabled = useCallback(
    async (enabled: boolean) => {
      if (!user || !member) return;
      const memberPath = `workspaces/${workspaceId}/members/${user.uid}`;
      try {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'members', user.uid), {
          notificationsEnabled: enabled,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, memberPath);
      }
    },
    [user, member, workspaceId]
  );

  const updateMemberRole = useCallback(
    async (targetUid: string, nextRole: MemberRole) => {
      if (!user || !member) return;
      const memberPath = `workspaces/${workspaceId}/members/${targetUid}`;
      try {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'members', targetUid), {
          role: nextRole,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, memberPath);
      }
    },
    [user, member, workspaceId]
  );

  const updateMyStaffIdentity = useCallback(
    async (staffId: string, staffName: string) => {
      if (!user || !member) return;
      const memberPath = `workspaces/${workspaceId}/members/${user.uid}`;
      try {
        await updateDoc(doc(db, 'workspaces', workspaceId, 'members', user.uid), {
          staffId,
          staffName,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, memberPath);
      }
    },
    [user, member, workspaceId]
  );

  return {
    user,
    authReady,
    memberLoading,
    member,
    workspace,
    staffList,
    membersList,
    shifts,
    tasks,
    notifications,
    busyAction,
    syncingSheet,
    lastSyncError,
    isBootstrappedAdmin,
    signInWithGoogle,
    logout,
    initializeAndSeedWorkspace,
    joinWorkspaceWithCode,
    previewGoogleSheetUrl,
    syncFromGoogleSheet,
    createTask,
    toggleTaskChecklistItem,
    setTaskStatus,
    deleteTask,
    markAllNotificationsRead,
    toggleNotificationsEnabled,
    updateMemberRole,
    updateMyStaffIdentity,
  };
}
