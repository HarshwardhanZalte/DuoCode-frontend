import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Phone, Video, Monitor, PhoneOff, Mic, MicOff, VideoOff, X } from 'lucide-react'
import { useCallStore } from '../../stores/callStore'
import { useSocket } from '../../context/SocketContext'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ]
}

export default function CallControls({ compact = false }) {
  const { sendCallSignal } = useSocket()
  const { user } = useAuth()
  const {
    isInCall, isMuted, isCameraOn, callType, callStatus,
    toggleMute, toggleCamera, endCall,
    setLocalStream, setRemoteStream, setPeerConnection,
    setInCall, setCallType, setCallStatus,
  } = useCallStore()

  const initiateCall = async (type) => {
    try {
      setCallType(type)
      setCallStatus('ringing')
      setInCall(true)

      const constraints = {
        audio: true,
        video: type === 'video',
      }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      setLocalStream(stream)

      const pc = new RTCPeerConnection(ICE_SERVERS)
      setPeerConnection(pc)

      stream.getTracks().forEach(track => pc.addTrack(track, stream))

      pc.ontrack = (e) => setRemoteStream(e.streams[0])

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          sendCallSignal({ type: 'ice_candidate', data: { candidate: e.candidate, callType: type } })
        }
      }

      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)

      sendCallSignal({
        type: 'call_offer',
        data: { offer, callType: type, from: user?.username }
      })

      setCallStatus('active')
      toast.success(`${type === 'voice' ? '🎙️' : '📹'} ${type} call started`)
    } catch (err) {
      toast.error('Could not access microphone/camera')
      endCall()
    }
  }

  const handleEndCall = () => {
    sendCallSignal({ type: 'call_ended', data: {} })
    endCall()
    toast('📞 Call ended', { icon: '🔴' })
  }

  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const pc = useCallStore.getState().peerConnection
      if (pc) {
        const videoTrack = screenStream.getVideoTracks()[0]
        const sender = pc.getSenders().find(s => s.track?.kind === 'video')
        if (sender) {
          sender.replaceTrack(videoTrack)
          videoTrack.onended = () => { stopScreenShare() }
        }
      }
      useCallStore.getState().setSharingScreen(true)
      toast.success('Screen sharing started')
    } catch {
      toast.error('Could not share screen')
    }
  }

  const stopScreenShare = async () => {
    const { localStream, peerConnection } = useCallStore.getState()
    if (localStream && peerConnection) {
      const videoTrack = localStream.getVideoTracks()[0]
      const sender = peerConnection.getSenders().find(s => s.track?.kind === 'video')
      if (sender && videoTrack) sender.replaceTrack(videoTrack)
    }
    useCallStore.getState().setSharingScreen(false)
  }

  if (compact) {
    return (
      <div style={{ display: 'flex', gap: 4 }}>
        <button
          onClick={() => initiateCall('voice')}
          className="btn btn-ghost btn-icon-sm"
          title="Voice call"
          disabled={isInCall}
          style={{ color: isInCall ? 'var(--text-disabled)' : 'var(--accent-green)' }}
        >
          <Phone size={14} />
        </button>
        <button
          onClick={() => initiateCall('video')}
          className="btn btn-ghost btn-icon-sm"
          title="Video call"
          disabled={isInCall}
          style={{ color: isInCall ? 'var(--text-disabled)' : 'var(--accent-blue)' }}
        >
          <Video size={14} />
        </button>
      </div>
    )
  }

  return null
}
