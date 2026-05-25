import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Mic, MicOff, Video, VideoOff, Monitor, MonitorOff, PhoneOff, Phone, X } from 'lucide-react'
import { useCallStore } from '../../stores/callStore'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const ICE_SERVERS = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }

export default function CallOverlay() {
  const {
    isInCall, callType, callStatus, isMuted, isCameraOn, isSharingScreen,
    incomingCall, localStream, remoteStream,
    toggleMute, toggleCamera, endCall,
    setLocalStream, setRemoteStream, setPeerConnection,
    setInCall, setCallType, setCallStatus, setIncomingCall, setSharingScreen,
    pendingSignals, consumeSignal,
  } = useCallStore()
  const { sendCallSignal } = useSocket()
  const { user, partner } = useAuth()
  const localVideoRef = useRef(null)
  const remoteVideoRef = useRef(null)
  const pcRef = useRef(null)

  // Attach streams to video elements
  useEffect(() => {
    if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream
  }, [localStream])
  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) remoteVideoRef.current.srcObject = remoteStream
  }, [remoteStream])

  // Process incoming signals
  useEffect(() => {
    const processSignal = async () => {
      const signal = consumeSignal()
      if (!signal) return
      const pc = pcRef.current

      if (signal.type === 'call_answer' && pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.data.answer))
        setCallStatus('active')
      } else if (signal.type === 'ice_candidate' && pc) {
        await pc.addIceCandidate(new RTCIceCandidate(signal.data.candidate))
      } else if (signal.type === 'call_ended') {
        handleHangup()
        toast('Call ended by partner', { icon: '📞' })
      }
    }
    if (pendingSignals.length > 0) processSignal()
  }, [pendingSignals])

  const answerCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: incomingCall.callType === 'video',
      })
      setLocalStream(stream)

      const pc = new RTCPeerConnection(ICE_SERVERS)
      pcRef.current = pc
      setPeerConnection(pc)

      stream.getTracks().forEach(t => pc.addTrack(t, stream))
      pc.ontrack = (e) => setRemoteStream(e.streams[0])
      pc.onicecandidate = (e) => {
        if (e.candidate) sendCallSignal({ type: 'ice_candidate', data: { candidate: e.candidate } })
      }

      // Find the offer from pending signals
      const signals = useCallStore.getState().pendingSignals
      const offerSignal = signals.find(s => s.type === 'call_offer')
      if (offerSignal) {
        await pc.setRemoteDescription(new RTCSessionDescription(offerSignal.data.offer))
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        sendCallSignal({ type: 'call_answer', data: { answer } })
      }

      setInCall(true)
      setCallType(incomingCall.callType)
      setCallStatus('active')
      setIncomingCall(null)
      toast.dismiss('incoming-call')
    } catch {
      toast.error('Could not answer call')
      rejectCall()
    }
  }

  const rejectCall = () => {
    sendCallSignal({ type: 'call_rejected', data: {} })
    setIncomingCall(null)
    toast.dismiss('incoming-call')
  }

  const handleHangup = () => {
    if (pcRef.current) { pcRef.current.close(); pcRef.current = null }
    endCall()
  }

  const handleEndCall = () => {
    sendCallSignal({ type: 'call_ended', data: {} })
    handleHangup()
    toast('📞 Call ended')
  }

  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const videoTrack = screenStream.getVideoTracks()[0]
      const sender = pcRef.current?.getSenders().find(s => s.track?.kind === 'video')
      if (sender) {
        sender.replaceTrack(videoTrack)
        videoTrack.onended = stopScreenShare
      }
      setSharingScreen(true)
    } catch { toast.error('Could not share screen') }
  }

  const stopScreenShare = async () => {
    const { localStream } = useCallStore.getState()
    const videoTrack = localStream?.getVideoTracks()[0]
    const sender = pcRef.current?.getSenders().find(s => s.track?.kind === 'video')
    if (sender && videoTrack) sender.replaceTrack(videoTrack)
    setSharingScreen(false)
  }

  // Incoming call notification
  if (incomingCall) return (
    <motion.div
      initial={{ opacity: 0, y: 80, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 80 }}
      style={{
        position: 'fixed', bottom: 24, right: 24, zIndex: 950,
        background: 'rgba(13,17,23,0.96)',
        border: '1px solid rgba(99,102,241,0.4)',
        borderRadius: 20,
        padding: '20px 24px',
        minWidth: 280,
        backdropFilter: 'blur(20px)',
        boxShadow: '0 0 40px rgba(99,102,241,0.3), 0 20px 60px rgba(0,0,0,0.6)',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        <div style={{ fontSize: 32, marginBottom: 8 }}>
          {incomingCall.callType === 'voice' ? '🎙️' : '📹'}
        </div>
        <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)' }}>
          Incoming {incomingCall.callType} call
        </div>
        <div style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
          from {incomingCall.from}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <button
          onClick={rejectCall}
          style={{
            width: 52, height: 52, borderRadius: '50%',
            background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
            color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <PhoneOff size={22} />
        </button>
        <button
          onClick={answerCall}
          style={{
            width: 52, height: 52, borderRadius: '50%',
            background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)',
            color: '#10b981', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 20px rgba(16,185,129,0.3)',
          }}
        >
          <Phone size={22} />
        </button>
      </div>
    </motion.div>
  )

  if (!isInCall) return null

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="call-overlay"
      style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 900 }}
    >
      <div style={{
        background: 'rgba(8,11,20,0.95)',
        border: '1px solid rgba(99,102,241,0.3)',
        borderRadius: 20,
        overflow: 'hidden',
        width: callType === 'voice' ? 300 : 400,
        boxShadow: '0 0 40px rgba(99,102,241,0.2), 0 20px 60px rgba(0,0,0,0.6)',
        backdropFilter: 'blur(20px)',
      }}>
        {/* Video area */}
        {callType !== 'voice' && (
          <div style={{ position: 'relative', background: '#000', height: 220 }}>
            <video ref={remoteVideoRef} autoPlay playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <div style={{ position: 'absolute', top: 8, right: 8, width: 90, height: 68, borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.2)' }}>
              <video ref={localVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          </div>
        )}

        {/* Voice-only avatar */}
        {callType === 'voice' && (
          <div style={{ padding: '24px 0 8px', textAlign: 'center' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: partner?.avatar_color || '#6366f1',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 24, fontWeight: 700, color: 'white',
              margin: '0 auto 12px',
              boxShadow: '0 0 30px rgba(99,102,241,0.4)',
              animation: 'pulse-dot 2s ease-in-out infinite',
            }}>
              {partner?.username?.slice(0, 2)?.toUpperCase()}
            </div>
            <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 15 }}>{partner?.display_name}</div>
            <div style={{ color: 'var(--accent-green)', fontSize: 12, marginTop: 4 }}>
              {callStatus === 'ringing' ? 'Ringing...' : 'Connected'}
            </div>
          </div>
        )}

        {/* Controls */}
        <div style={{
          display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center',
          padding: '12px 16px',
          borderTop: callType !== 'voice' ? '1px solid var(--border-subtle)' : 'none',
        }}>
          <CtrlBtn
            onClick={toggleMute}
            active={isMuted}
            icon={isMuted ? MicOff : Mic}
            color={isMuted ? '#ef4444' : '#10b981'}
            title={isMuted ? 'Unmute' : 'Mute'}
          />
          {callType !== 'voice' && (
            <CtrlBtn
              onClick={toggleCamera}
              active={!isCameraOn}
              icon={isCameraOn ? Video : VideoOff}
              color={!isCameraOn ? '#ef4444' : 'var(--text-secondary)'}
              title={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
            />
          )}
          <CtrlBtn
            onClick={isSharingScreen ? stopScreenShare : startScreenShare}
            active={isSharingScreen}
            icon={isSharingScreen ? MonitorOff : Monitor}
            color={isSharingScreen ? 'var(--accent-blue)' : 'var(--text-secondary)'}
            title={isSharingScreen ? 'Stop sharing' : 'Share screen'}
          />
          <CtrlBtn
            onClick={handleEndCall}
            icon={PhoneOff}
            color="#fff"
            bg="rgba(239,68,68,0.9)"
            title="End call"
          />
        </div>
      </div>
    </motion.div>
  )
}

function CtrlBtn({ onClick, icon: Icon, color, bg, title, active }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: 40, height: 40, borderRadius: '50%', border: 'none',
        background: bg || (active ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)'),
        color, cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        transition: 'all 0.15s',
      }}
    >
      <Icon size={18} />
    </button>
  )
}
