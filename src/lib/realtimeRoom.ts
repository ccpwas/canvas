import mqtt, { MqttClient } from 'mqtt';
import { ArtistPresetId, AtmosphereMode, CanvasPatch, StemMix } from './types';

export type SyncStatus = 'connecting' | 'connected' | 'local-only';

export interface PeerPresence {
  clientId: string;
  city: string;
  phase: 'EXPLORE' | 'TEARING' | 'PATCHING';
  lastSeen: number;
}

export interface SharedCanvasPayload {
  senderId: string;
  senderCity: string;
  event: 'SYNC' | 'PATCH_ADDED' | 'PIECE_TAKEN';
  patches: CanvasPatch[];
  healingPlays: number;
  artistPresetId?: ArtistPresetId;
  atmosphere?: AtmosphereMode;
  latestMix?: StemMix;
  notePreview?: string;
  sentAt: number;
}

const BROKER_URLS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

const ROOM_STORAGE_KEY = 'evolving_canvas_room_id_v2';

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getOrCreateRoomId(): string {
  if (typeof window === 'undefined') return 'GLOBAL';
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get('room')?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (fromUrl && fromUrl.length >= 3) {
    try {
      window.localStorage.setItem(ROOM_STORAGE_KEY, fromUrl);
    } catch {
      // ignore
    }
    return fromUrl;
  }

  let saved = '';
  try {
    saved = window.localStorage.getItem(ROOM_STORAGE_KEY) || '';
  } catch {
    saved = '';
  }
  const roomId = saved || generateRoomCode();
  try {
    window.localStorage.setItem(ROOM_STORAGE_KEY, roomId);
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomId);
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore
  }
  return roomId;
}

export function buildRoomShareUrl(roomId: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomId);
  return url.toString();
}

export interface RealtimeRoomHandle {
  publishCanvas: (payload: Omit<SharedCanvasPayload, 'senderId' | 'sentAt'>) => void;
  publishPresence: (city: string, phase: 'EXPLORE' | 'TEARING' | 'PATCHING') => void;
  close: () => void;
}

export function connectRealtimeRoom(params: {
  roomId: string;
  clientId: string;
  initialCity: string;
  onStatus: (status: SyncStatus) => void;
  onPeersChange: (peers: PeerPresence[]) => void;
  onSharedCanvas: (payload: SharedCanvasPayload) => void;
}): RealtimeRoomHandle {
  const { roomId, clientId, initialCity, onStatus, onPeersChange, onSharedCanvas } = params;

  const baseTopic = `evolving-canvas/v2/rooms/${roomId}`;
  const stateTopic = `${baseTopic}/state`;
  const presencePrefix = `${baseTopic}/presence`;
  const myPresenceTopic = `${presencePrefix}/${clientId}`;

  const peersMap = new Map<string, PeerPresence>();
  let currentCity = initialCity;
  let currentPhase: 'EXPLORE' | 'TEARING' | 'PATCHING' = 'EXPLORE';
  let client: MqttClient | null = null;
  let brokerIdx = 0;
  let closed = false;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
  let pruneTimer: ReturnType<typeof setInterval> | null = null;

  const emitPeers = () => {
    const now = Date.now();
    for (const [id, peer] of peersMap.entries()) {
      if (id !== clientId && now - peer.lastSeen > 35000) {
        peersMap.delete(id);
      }
    }
    onPeersChange(Array.from(peersMap.values()));
  };

  peersMap.set(clientId, {
    clientId,
    city: currentCity,
    phase: currentPhase,
    lastSeen: Date.now(),
  });
  emitPeers();

  // Instant same-browser BroadcastChannel mirror (always works even offline)
  let bc: BroadcastChannel | null = null;
  if (typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel(`evolving-canvas-room-${roomId}`);
      bc.onmessage = (ev: MessageEvent<{ kind: 'canvas' | 'presence'; data: unknown }>) => {
        if (!ev.data) return;
        if (ev.data.kind === 'canvas') {
          const payload = ev.data.data as SharedCanvasPayload;
          if (payload.senderId !== clientId) {
            onSharedCanvas(payload);
          }
        } else if (ev.data.kind === 'presence') {
          const peer = ev.data.data as PeerPresence;
          if (peer.clientId !== clientId) {
            peersMap.set(peer.clientId, { ...peer, lastSeen: Date.now() });
            emitPeers();
          }
        }
      };
    } catch {
      bc = null;
    }
  }

  const sendPresence = () => {
    const myPeer: PeerPresence = {
      clientId,
      city: currentCity,
      phase: currentPhase,
      lastSeen: Date.now(),
    };
    peersMap.set(clientId, myPeer);
    emitPeers();
    try {
      bc?.postMessage({ kind: 'presence', data: myPeer });
    } catch {
      // ignore
    }
    if (client && client.connected) {
      client.publish(myPresenceTopic, JSON.stringify(myPeer), { qos: 0, retain: false });
    }
  };

  const connectBroker = (url: string) => {
    if (closed) return;
    onStatus('connecting');
    try {
      const c = mqtt.connect(url, {
        clientId: `ec_${clientId}_${Math.random().toString(36).slice(2, 6)}`,
        clean: true,
        connectTimeout: 7000,
        reconnectPeriod: 5000,
        keepalive: 30,
      });
      client = c;

      c.on('connect', () => {
        if (closed) return;
        onStatus('connected');
        c.subscribe([stateTopic, `${presencePrefix}/+`], { qos: 0 }, () => {
          sendPresence();
        });
      });

      c.on('message', (topic, message) => {
        if (closed) return;
        const text = message.toString();
        if (!text) {
          if (topic.startsWith(`${presencePrefix}/`)) {
            const peerId = topic.slice(presencePrefix.length + 1);
            if (peerId && peerId !== clientId) {
              peersMap.delete(peerId);
              emitPeers();
            }
          }
          return;
        }
        try {
          if (topic === stateTopic) {
            const payload = JSON.parse(text) as SharedCanvasPayload;
            if (payload && payload.senderId !== clientId && Array.isArray(payload.patches)) {
              onSharedCanvas(payload);
            }
          } else if (topic.startsWith(`${presencePrefix}/`)) {
            const peer = JSON.parse(text) as PeerPresence;
            if (peer && peer.clientId && peer.clientId !== clientId) {
              peersMap.set(peer.clientId, { ...peer, lastSeen: Date.now() });
              emitPeers();
            }
          }
        } catch {
          // ignore malformed messages
        }
      });

      c.on('error', () => {
        if (closed) return;
        if (brokerIdx + 1 < BROKER_URLS.length) {
          brokerIdx += 1;
          c.end(true);
          connectBroker(BROKER_URLS[brokerIdx]);
        } else {
          onStatus('local-only');
        }
      });

      c.on('offline', () => {
        if (!closed) onStatus('local-only');
      });
    } catch {
      onStatus('local-only');
    }
  };

  if (typeof window !== 'undefined') {
    connectBroker(BROKER_URLS[0]);
    heartbeatTimer = setInterval(sendPresence, 10000);
    pruneTimer = setInterval(emitPeers, 12000);
  }

  return {
    publishCanvas: (partial) => {
      const payload: SharedCanvasPayload = {
        ...partial,
        senderId: clientId,
        sentAt: Date.now(),
      };
      try {
        bc?.postMessage({ kind: 'canvas', data: payload });
      } catch {
        // ignore
      }
      if (client && client.connected) {
        client.publish(stateTopic, JSON.stringify(payload), { qos: 0, retain: true });
      }
    },
    publishPresence: (city, phase) => {
      currentCity = city;
      currentPhase = phase;
      sendPresence();
    },
    close: () => {
      closed = true;
      if (heartbeatTimer) clearInterval(heartbeatTimer);
      if (pruneTimer) clearInterval(pruneTimer);
      try {
        if (client && client.connected) {
          client.publish(myPresenceTopic, '', { qos: 0, retain: false });
        }
        client?.end(true);
      } catch {
        // ignore
      }
      try {
        bc?.close();
      } catch {
        // ignore
      }
    },
  };
}
