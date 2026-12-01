import type { Deposit, Pickup } from './types';

/** Selisih (%) di atas nilai ini ditandai "Potensi kebocoran". */
export const LEAK_THRESHOLD_PCT = 10;

export interface LedgerRow {
  collectorId: string;
  /** Liter yang diambil dari bengkel dan sudah masuk dokumen setoran. */
  takenL: number;
  /** Liter yang benar-benar diterima pengumpul berizin. */
  depositedL: number;
  /** Liter yang sudah diambil tapi belum disetor (masih di kendaraan/gudang pengepul). */
  pendingL: number;
  gapL: number;
  /** (diambil − disetor) / diambil × 100. */
  gapPct: number;
  leak: boolean;
  pickups: number;
  deposits: number;
}

export interface DepositCheck {
  declaredL: number;
  receivedL: number;
  gapL: number;
  gapPct: number;
  leak: boolean;
}

export function gapPct(taken: number, deposited: number): number {
  return taken > 0 ? ((taken - deposited) / taken) * 100 : 0;
}

/** Periksa satu dokumen setoran: total pickup yang dicantumkan vs liter yang diterima. */
export function checkDeposit(deposit: Deposit, pickups: Pickup[], thresholdPct = LEAK_THRESHOLD_PCT): DepositCheck {
  const ids = new Set(deposit.pickupIds);
  const declaredL = pickups.filter((p) => ids.has(p.id)).reduce((a, p) => a + p.volumeL, 0);
  const g = gapPct(declaredL, deposit.receivedL);
  return { declaredL, receivedL: deposit.receivedL, gapL: declaredL - deposit.receivedL, gapPct: g, leak: g > thresholdPct };
}

/**
 * Neraca liter (mass balance) per pengepul dalam rentang waktu [since, until].
 * Yang dibandingkan hanya pickup yang sudah masuk dokumen setoran, supaya oli yang
 * masih dalam perjalanan tidak dianggap bocor. Sisanya dilaporkan sebagai pendingL.
 */
export function computeLedger(
  collectorIds: string[],
  pickups: Pickup[],
  deposits: Deposit[],
  opts: { since?: number; until?: number; thresholdPct?: number } = {},
): LedgerRow[] {
  const since = opts.since ?? -Infinity;
  const until = opts.until ?? Infinity;
  const thr = opts.thresholdPct ?? LEAK_THRESHOLD_PCT;
  const inRange = (t: number) => t >= since && t <= until;
  const byId = new Map(pickups.map((p) => [p.id, p]));

  return collectorIds.map((cid) => {
    const deps = deposits.filter((d) => d.collectorId === cid && inRange(d.createdAt));
    let takenL = 0;
    let depositedL = 0;
    for (const d of deps) {
      for (const pid of d.pickupIds) takenL += byId.get(pid)?.volumeL ?? 0;
      depositedL += d.receivedL;
    }
    const own = pickups.filter((p) => p.collectorId === cid && inRange(p.createdAt));
    const pendingL = own.filter((p) => !p.depositId).reduce((a, p) => a + p.volumeL, 0);
    const g = gapPct(takenL, depositedL);
    return {
      collectorId: cid,
      takenL,
      depositedL,
      pendingL,
      gapL: takenL - depositedL,
      gapPct: g,
      leak: g > thr,
      pickups: own.length,
      deposits: deps.length,
    };
  });
}
