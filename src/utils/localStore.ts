import { LogEntryItem, RoomSnapshot } from './logUtils';

const STORAGE_PREFIX = 'hamnevis_local_v1_';
const AUTHOR_KEY = 'hamnevis_author_name_v1';

interface LocalRoomPayload {
  room: RoomSnapshot;
  entries: LogEntryItem[];
}

export function createEmptyRoomSnapshot(roomId: string): RoomSnapshot {
  return {
    roomId,
    title: roomId,
    ownerId: 'local-user',
    isOpen: true,
    topBoxText: '',
    topBoxAuthorName: '',
    topBoxUpdatedAtMs: null,
    bottomBoxText: '',
    bottomBoxAuthorName: '',
    bottomBoxUpdatedAtMs: null,
    entryCount: 0,
  };
}

export function loadLocalRoom(roomId: string): LocalRoomPayload {
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${roomId}`);
    if (!raw) {
      return { room: createEmptyRoomSnapshot(roomId), entries: [] };
    }
    const parsed = JSON.parse(raw) as Partial<LocalRoomPayload>;
    if (!parsed || !Array.isArray(parsed.entries)) {
      return { room: createEmptyRoomSnapshot(roomId), entries: [] };
    }
    return {
      room: {
        ...createEmptyRoomSnapshot(roomId),
        ...(parsed.room ?? {}),
        roomId,
      },
      entries: parsed.entries,
    };
  } catch {
    return { room: createEmptyRoomSnapshot(roomId), entries: [] };
  }
}

export function saveLocalRoom(
  roomId: string,
  room: RoomSnapshot,
  entries: LogEntryItem[]
): void {
  try {
    const payload: LocalRoomPayload = { room, entries };
    window.localStorage.setItem(
      `${STORAGE_PREFIX}${roomId}`,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function loadSavedAuthorName(): string {
  try {
    return window.localStorage.getItem(AUTHOR_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveAuthorName(name: string): void {
  try {
    window.localStorage.setItem(AUTHOR_KEY, name);
  } catch {
    // Ignore storage failures
  }
}
