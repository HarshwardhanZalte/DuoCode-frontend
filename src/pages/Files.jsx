import { useEffect, useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { Upload, Download, Trash2, Search, FolderOpen, Image, Video, FileText, Archive, Code, File, X, Eye } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const FILE_TYPE_ICONS = {
  image: { icon: Image, color: '#6366f1' },
  video: { icon: Video, color: '#8b5cf6' },
  document: { icon: FileText, color: '#06b6d4' },
  archive: { icon: Archive, color: '#f97316' },
  code: { icon: Code, color: '#10b981' },
  other: { icon: File, color: '#64748b' },
}

const FILTER_TYPES = ['all', 'image', 'video', 'document', 'code', 'archive', 'other']

export default function Files() {
  const { user } = useAuth()
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [filterType, setFilterType] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [preview, setPreview] = useState(null)
  const [totalSize, setTotalSize] = useState(0)

  const fetchFiles = async () => {
    try {
      const { data } = await api.get('/files/')
      const list = data.results || data
      setFiles(list)
      setTotalSize(list.reduce((sum, f) => sum + (f.size || 0), 0))
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchFiles() }, [])

  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return
    setUploading(true)
    setUploadProgress(0)
    for (const file of acceptedFiles) {
      const formData = new FormData()
      formData.append('file', file)
      try {
        const { data } = await api.post('/files/upload/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          onUploadProgress: (e) => {
            setUploadProgress(Math.round((e.loaded / e.total) * 100))
          },
        })
        setFiles(p => [data, ...p])
        toast.success(`✅ ${file.name} uploaded`)
      } catch {
        toast.error(`Failed to upload ${file.name}`)
      }
    }
    setUploading(false)
    setUploadProgress(0)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxSize: 100 * 1024 * 1024, // 100MB
  })

  const handleDelete = async (file) => {
    try {
      await api.delete(`/files/${file.id}/`)
      setFiles(p => p.filter(f => f.id !== file.id))
      toast.success('File deleted')
    } catch { toast.error('Delete failed') }
  }

  const filtered = files.filter(f => {
    const matchType = filterType === 'all' || f.file_type === filterType
    const matchSearch = !searchQuery || f.filename.toLowerCase().includes(searchQuery.toLowerCase())
    return matchType && matchSearch
  })

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '16px 24px', borderBottom: '1px solid var(--border-subtle)',
        background: 'rgba(8,11,20,0.6)', backdropFilter: 'blur(12px)', flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FolderOpen size={20} color="var(--accent-cyan)" />
            <div>
              <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Shared Files</h1>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                {files.length} files · {formatSize(totalSize)} total
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              className="input"
              placeholder="Search files..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>

          {/* Type filters */}
          <div style={{ display: 'flex', gap: 6 }}>
            {FILTER_TYPES.map(type => (
              <button key={type} onClick={() => setFilterType(type)} style={{
                padding: '6px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 12,
                background: filterType === type ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.04)',
                color: filterType === type ? 'var(--accent-blue-light)' : 'var(--text-muted)',
                textTransform: 'capitalize', fontFamily: 'inherit',
                border: filterType === type ? '1px solid rgba(99,102,241,0.3)' : '1px solid var(--border-subtle)',
              }}>
                {type}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
        {/* Drop zone */}
        <div
          {...getRootProps()}
          style={{
            border: `2px dashed ${isDragActive ? 'var(--accent-blue)' : 'var(--border-default)'}`,
            borderRadius: 16,
            padding: '28px 24px',
            textAlign: 'center',
            marginBottom: 20,
            background: isDragActive ? 'rgba(99,102,241,0.05)' : 'rgba(255,255,255,0.01)',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}
        >
          <input {...getInputProps()} />
          <motion.div animate={{ scale: isDragActive ? 1.05 : 1 }}>
            <Upload size={28} color={isDragActive ? 'var(--accent-blue)' : 'var(--text-muted)'} style={{ margin: '0 auto 10px', display: 'block' }} />
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>
              {isDragActive ? 'Drop files here!' : 'Drag & drop files, or click to browse'}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Supports all file types · Max 100MB per file</div>
          </motion.div>
        </div>

        {/* Upload progress */}
        <AnimatePresence>
          {uploading && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={{ marginBottom: 16 }}
            >
              <div style={{
                padding: '12px 16px',
                background: 'rgba(99,102,241,0.08)',
                border: '1px solid rgba(99,102,241,0.2)',
                borderRadius: 12,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                  <span>Uploading...</span>
                  <span style={{ color: 'var(--accent-blue)' }}>{uploadProgress}%</span>
                </div>
                <div style={{ height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                  <motion.div
                    style={{ height: '100%', background: 'linear-gradient(90deg, var(--accent-blue), var(--accent-purple))', borderRadius: 2 }}
                    animate={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* File grid */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {[...Array(6)].map((_, i) => (
              <div key={i} className="shimmer" style={{ height: 100, borderRadius: 12, background: 'var(--bg-glass)' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>
            <FolderOpen size={40} strokeWidth={1} style={{ margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
            <div style={{ fontSize: 15, fontWeight: 500 }}>{searchQuery ? 'No files found' : 'No files shared yet'}</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            <AnimatePresence>
              {filtered.map(file => (
                <FileCard
                  key={file.id}
                  file={file}
                  onDelete={handleDelete}
                  onPreview={setPreview}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPreview(null)}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={e => e.stopPropagation()}
              style={{ maxWidth: '80vw', maxHeight: '80vh', borderRadius: 20, overflow: 'hidden', background: 'var(--bg-secondary)', border: '1px solid var(--border-default)' }}
            >
              <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{preview.filename}</span>
                <button className="btn btn-ghost btn-icon-sm" onClick={() => setPreview(null)}><X size={16} /></button>
              </div>
              <div style={{ padding: 20, display: 'flex', justifyContent: 'center', alignItems: 'center', minWidth: 300, minHeight: 200 }}>
                {preview.file_type === 'image'
                  ? <img src={preview.file_url} alt={preview.filename} style={{ maxWidth: '70vw', maxHeight: '60vh', borderRadius: 10, objectFit: 'contain' }} />
                  : preview.file_type === 'video'
                  ? <video src={preview.file_url} controls style={{ maxWidth: '70vw', maxHeight: '60vh', borderRadius: 10 }} />
                  : <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      <File size={48} strokeWidth={1} style={{ marginBottom: 12 }} />
                      <div>No preview available</div>
                      <a href={preview.file_url} download className="btn btn-primary" style={{ marginTop: 16, textDecoration: 'none', display: 'inline-flex' }}>
                        <Download size={16} /> Download
                      </a>
                    </div>
                }
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function FileCard({ file, onDelete, onPreview }) {
  const typeInfo = FILE_TYPE_ICONS[file.file_type] || FILE_TYPE_ICONS.other
  const Icon = typeInfo.icon
  const canPreview = ['image', 'video'].includes(file.file_type)

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -3 }}
      style={{
        background: 'var(--bg-glass)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 14,
        padding: 14,
        display: 'flex', flexDirection: 'column', gap: 10,
        transition: 'border-color 0.15s',
        cursor: canPreview ? 'pointer' : 'default',
      }}
      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-default)'}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
      onClick={() => canPreview && onPreview(file)}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          width: 38, height: 38, borderRadius: 10,
          background: `${typeInfo.color}15`,
          border: `1px solid ${typeInfo.color}30`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {file.file_type === 'image' && file.file_url
            ? <img src={file.file_url} alt="" style={{ width: 38, height: 38, borderRadius: 10, objectFit: 'cover' }} />
            : <Icon size={18} color={typeInfo.color} />
          }
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {canPreview && (
            <button className="btn btn-ghost btn-icon-sm" onClick={e => { e.stopPropagation(); onPreview(file) }} title="Preview">
              <Eye size={13} />
            </button>
          )}
          <a
            href={file.file_url}
            download={file.filename}
            className="btn btn-ghost btn-icon-sm"
            title="Download"
            onClick={e => e.stopPropagation()}
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Download size={13} />
          </a>
          <button className="btn btn-ghost btn-icon-sm" style={{ color: 'var(--accent-red)' }}
            onClick={e => { e.stopPropagation(); onDelete(file) }} title="Delete">
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      <div>
        <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 2 }}>
          {file.filename}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
          <span>{formatSize(file.size)}</span>
          <span>·</span>
          <span>{format(new Date(file.created_at), 'MMM d')}</span>
        </div>
      </div>
    </motion.div>
  )
}

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
