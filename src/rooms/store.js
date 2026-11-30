// In-memory catalogue. A later ticket can swap this for real storage.
const ROOMS = Object.freeze([
  Object.freeze({ id: 'focus-pod', name: 'Focus Pod', capacity: 2, paid: false }),
  Object.freeze({ id: 'team-room', name: 'Team Room', capacity: 8, paid: false }),
  Object.freeze({ id: 'boardroom', name: 'Boardroom', capacity: 16, paid: true }),
]);

export function listRooms() {
  return ROOMS.map((r) => ({ ...r }));
}

export function findRoom(id) {
  const room = ROOMS.find((r) => r.id === id);
  return room ? { ...room } : null;
}
