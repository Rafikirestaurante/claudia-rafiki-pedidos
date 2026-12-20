import { beforeEach, describe, expect, it, vi } from 'vitest';
import { leerPedidosPendientesOffline, pedidoOfflineVigente, sincronizarPedidosPendientesOffline } from '../offlinePedidos';
const key = 'rafikiPedidosPendientesOffline';
let storage;
beforeEach(() => {
  vi.useRealTimers();
  storage = new Map();
  global.window = { localStorage: { getItem: (k) => storage.get(k), setItem: (k,v) => storage.set(k,v) }, navigator: { onLine: true }, setTimeout, clearTimeout, dispatchEvent: vi.fn() };
  vi.stubGlobal("navigator", {});
  global.CustomEvent = class { constructor(name) { this.type = name; } };
});
const registro = (fecha) => ({ id_temporal: 'uno', estado: 'pendiente', creado_en: fecha, pedido: { id: 'uuid', created_at: fecha, total: 10000 } });
describe('cola offline vigente', () => {
  it('vence al cambiar el día de Colombia, no a medianoche UTC', () => {
    expect(pedidoOfflineVigente(registro('2026-12-18T23:00:00Z'), new Date('2026-12-19T04:59:59Z'))).toBe(true);
    expect(pedidoOfflineVigente(registro('2026-12-18T23:00:00Z'), new Date('2026-12-19T05:00:00Z'))).toBe(false);
  });
  it('rechaza fechas desconocidas e impide rejuvenecer la fecha original', () => {
    expect(pedidoOfflineVigente({ pedido: {} })).toBe(false);
    expect(pedidoOfflineVigente({ ...registro('2026-12-17T12:00:00Z'), creado_en: '2026-12-18T12:00:00Z' }, new Date('2026-12-18T18:00:00Z'))).toBe(false);
  });
  it('retira pedidos antiguos en silencio antes de intentar la red', async () => {
    storage.set(key, JSON.stringify([registro('2020-01-01T12:00:00Z')]));
    const db = { from: vi.fn() }; const aviso = vi.fn();
    await sincronizarPedidosPendientesOffline({ supabase: db, onError: aviso, onPedidoSincronizado: aviso });
    expect(db.from).not.toHaveBeenCalled(); expect(aviso).not.toHaveBeenCalled();
    expect(leerPedidosPendientesOffline()).toEqual([]);
  });
  it('reconoce un pedido ya recibido sin insertar otra vez', async () => {
    storage.set(key, JSON.stringify([registro(new Date().toISOString())]));
    const insert = vi.fn(); const recibido = { id: 'uuid', numero_pedido: 10001 };
    const db = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: recibido }) }) }), insert }) };
    const callback = vi.fn();
    const resultado = await sincronizarPedidosPendientesOffline({ supabase: db, onPedidoSincronizado: callback });
    expect(insert).not.toHaveBeenCalled(); expect(resultado.enviados).toBe(1);
    expect(callback).toHaveBeenCalledWith(recibido, expect.any(Object));
  });
  it('reenvía uno del mismo día conservando ID y fecha', async () => {
    const pendiente = registro(new Date().toISOString()); storage.set(key, JSON.stringify([pendiente]));
    const insert = vi.fn(() => ({ select: () => ({ single: async () => ({ data: { id: 'uuid' } }) }) }));
    const db = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }), insert }) };
    await sincronizarPedidosPendientesOffline({ supabase: db });
    expect(insert).toHaveBeenCalledWith(pendiente.pedido);
  });
});
