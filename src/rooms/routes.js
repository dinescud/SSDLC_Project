import { Router } from 'express';
import { findRoom, listRooms } from './store.js';

const ID_PATTERN = /^[a-z0-9-]{1,64}$/;

export function roomsRouter() {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json(listRooms());
  });

  router.get('/:id', (req, res) => {
    const { id } = req.params;
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
      return res.status(400).json({ error: 'invalid_id' });
    }
    const room = findRoom(id);
    if (!room) return res.status(404).json({ error: 'not_found' });
    return res.json(room);
  });

  // A malformed percent-escape (e.g. /rooms/%) makes Express fail to decode the
  // param before the handler runs; treat it as an invalid id, without internals.
  router.use((err, _req, res, next) => {
    if (err instanceof URIError || (err?.status === 400 && /decode/i.test(err.message))) {
      return res.status(400).json({ error: 'invalid_id' });
    }
    return next(err);
  });

  return router;
}
