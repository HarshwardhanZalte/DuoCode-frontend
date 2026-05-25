import { create } from 'zustand'

export const useCallStore = create((set, get) => ({
  // Call state
  isInCall: false,
  callType: null, // 'voice' | 'video' | 'screen'
  callStatus: 'idle', // 'idle' | 'ringing' | 'active' | 'ended'
  isMuted: false,
  isCameraOn: true,
  isSharingScreen: false,
  incomingCall: null, // { from, callType }

  // WebRTC refs (set externally)
  peerConnection: null,
  localStream: null,
  remoteStream: null,

  // Signaling messages queue
  pendingSignals: [],

  setInCall: (isInCall) => set({ isInCall }),
  setCallType: (callType) => set({ callType }),
  setCallStatus: (callStatus) => set({ callStatus }),
  toggleMute: () => set((s) => {
    const muted = !s.isMuted
    if (s.localStream) {
      s.localStream.getAudioTracks().forEach(t => { t.enabled = !muted })
    }
    return { isMuted: muted }
  }),
  toggleCamera: () => set((s) => {
    const on = !s.isCameraOn
    if (s.localStream) {
      s.localStream.getVideoTracks().forEach(t => { t.enabled = on })
    }
    return { isCameraOn: on }
  }),
  setIncomingCall: (incomingCall) => set({ incomingCall }),
  setLocalStream: (localStream) => set({ localStream }),
  setRemoteStream: (remoteStream) => set({ remoteStream }),
  setPeerConnection: (peerConnection) => set({ peerConnection }),
  setSharingScreen: (isSharingScreen) => set({ isSharingScreen }),

  handleSignal: (data) => {
    set((s) => ({ pendingSignals: [...s.pendingSignals, data] }))
  },

  consumeSignal: () => {
    const signals = get().pendingSignals
    if (signals.length === 0) return null
    const [first, ...rest] = signals
    set({ pendingSignals: rest })
    return first
  },

  endCall: () => {
    const { localStream, peerConnection } = get()
    if (localStream) localStream.getTracks().forEach(t => t.stop())
    if (peerConnection) peerConnection.close()
    set({
      isInCall: false,
      callType: null,
      callStatus: 'idle',
      isMuted: false,
      isCameraOn: true,
      isSharingScreen: false,
      localStream: null,
      remoteStream: null,
      peerConnection: null,
      incomingCall: null,
      pendingSignals: [],
    })
  },
}))
