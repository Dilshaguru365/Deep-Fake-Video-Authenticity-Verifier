import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Trash2, RefreshCw, Film } from 'lucide-react'
import { api } from '../api'
import Navbar from '../components/Navbar'

export default function Dashboard() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const [videos, setVideos] = useState<any[]>([])
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState<number | null>(null)
  const [drag, setDrag] = useState(false)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState<number | null>(null)

  useEffect(() => {
    if (!user) { navigate('/login'); return }
    loadVideos()
  }, [])

  const loadVideos = async () => {
    try {
      const data = await api.getHistory(user.user_id)
      if (Array.isArray(data)) setVideos(data)
    } catch (err: any) {
      setError('Failed to load history: ' + err.message)
    }
  }

  const runAnalysis = async (videoId: number) => {
    setAnalyzing(videoId)
    setError('')
    try {
      await api.analyzeVideo(videoId)
    } catch (err: any) {
      setError('Analysis failed: ' + err.message)
    } finally {
      setAnalyzing(null)
      loadVideos()
    }
  }

  const handleUpload = async (file: File) => {
    if (!file) return
    setError('')
    setUploading(true)
    const formData = new FormData()
    formData.append('file', file)
    let videoId: number
    try {
      const res = await api.uploadVideo(formData)
      videoId = res.video_id
    } catch (err: any) {
      setError('Upload failed: ' + err.message)
      setUploading(false)
      return
    }
    setUploading(false)
    await runAnalysis(videoId)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDrag(false)
    const file = e.dataTransfer.files[0]
    if (file) handleUpload(file)
  }

  const handleDelete = async (videoId: number, fileName: string) => {
    if (!confirm(`Delete "${fileName}"? This cannot be undone.`)) return
    setDeleting(videoId)
    try {
      await api.deleteVideo(videoId)
      setVideos(prev => prev.filter(v => v.video_id !== videoId))
    } catch (err: any) {
      setError('Delete failed: ' + err.message)
    } finally {
      setDeleting(null)
    }
  }

  // Stats calculations
  const done = videos.filter(v => v.status === 'done')
  const fakeCount = done.filter(v => v.prediction === 'FAKE').length
  const realCount = done.filter(v => v.prediction === 'REAL').length
  const avgConfidence = done.length > 0
    ? (done.reduce((sum, v) => sum + (v.confidence || 0), 0) / done.length * 100).toFixed(1)
    : '—'

  return (
    <div className='min-h-screen bg-gray-950 text-white'>
      <Navbar />
      <div className='max-w-5xl mx-auto px-6 pt-28 pb-16'>
        <h1 className='text-3xl font-bold mb-2'>Dashboard</h1>
        <p className='text-gray-400 mb-8'>Upload a video to check if it is a deepfake</p>

        {/* Stats cards */}
        <div className='grid grid-cols-4 gap-4 mb-8'>
          {[
            { label: 'Total Analyzed', value: done.length, color: 'text-blue-400' },
            { label: 'Deepfakes Found', value: fakeCount, color: 'text-red-400' },
            { label: 'Authentic Videos', value: realCount, color: 'text-green-400' },
            { label: 'Avg Confidence', value: avgConfidence + (done.length ? '%' : ''), color: 'text-purple-400' },
          ].map((s, i) => (
            <div key={i} className='bg-gray-900 border border-gray-800 rounded-xl p-4 text-center'>
              <div className={'text-2xl font-bold ' + s.color}>{s.value}</div>
              <div className='text-gray-400 text-sm mt-1'>{s.label}</div>
            </div>
          ))}
        </div>

        {error && (
          <div className='bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6 text-sm'>
            {error}
          </div>
        )}

        {/* Upload zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={handleDrop}
          className={drag
            ? 'border-2 border-dashed rounded-2xl p-12 text-center transition-all mb-10 border-blue-400 bg-blue-950'
            : 'border-2 border-dashed rounded-2xl p-12 text-center transition-all mb-10 border-gray-700 bg-gray-900'}
        >
          {uploading ? (
            <div>
              <div className='text-4xl mb-3'>Uploading...</div>
              <p className='text-gray-300'>Uploading video...</p>
            </div>
          ) : analyzing !== null && videos.find(v => v.video_id === analyzing) === undefined ? (
            <div>
              <div className='text-4xl mb-3'>Analyzing...</div>
              <p className='text-gray-300'>AI is analyzing your video...</p>
            </div>
          ) : (
            <div>
              <div className='text-5xl mb-4'>Upload</div>
              <p className='text-gray-300 text-lg mb-2'>Drag and drop your video here</p>
              <p className='text-gray-500 text-sm mb-6'>Supports MP4, AVI, MOV up to 500MB</p>
              <label className='bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg cursor-pointer transition-colors'>
                Browse File
                <input type='file' accept='.mp4,.avi,.mov' className='hidden' onChange={e => { if (e.target.files?.[0]) handleUpload(e.target.files[0]) }}/>
              </label>
            </div>
          )}
        </div>

        <h2 className='text-xl font-semibold mb-4'>Analysis History</h2>
        {videos.length === 0 ? (
          <div className='bg-gray-900 border border-gray-800 rounded-xl p-8 text-center text-gray-500'>
            No videos analyzed yet. Upload your first video above!
          </div>
        ) : (
          <div className='space-y-3'>
            {videos.map(v => (
              <div key={v.video_id} className='bg-gray-900 border border-gray-800 rounded-xl px-4 py-3 flex items-center gap-4'>
                {/* Thumbnail */}
                <div className='w-16 h-12 rounded-lg overflow-hidden bg-gray-800 flex-shrink-0 flex items-center justify-center'>
                  {v.has_thumbnail ? (
                    <img
                      src={api.getThumbnailUrl(v.video_id) + '?t=' + Date.now()}
                      alt='thumbnail'
                      className='w-full h-full object-cover'
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                      {...{ headers: { Authorization: 'Bearer ' + localStorage.getItem('token') } } as any}
                    />
                  ) : (
                    <Film size={20} className='text-gray-600'/>
                  )}
                </div>

                {/* Info */}
                <div className='flex-1 min-w-0'>
                  <p className='text-white font-medium truncate'>{v.file_name}</p>
                  <p className='text-gray-500 text-xs'>
                    {new Date(v.uploaded_at).toLocaleString()}
                    {v.file_size ? ' · ' + (v.file_size / (1024 * 1024)).toFixed(1) + ' MB' : ''}
                  </p>
                </div>

                {/* Badges + actions */}
                <div className='flex items-center gap-2 flex-shrink-0'>
                  {v.prediction && (
                    <span className={v.prediction === 'FAKE'
                      ? 'px-3 py-1 rounded-full text-sm font-semibold bg-red-900 text-red-300'
                      : 'px-3 py-1 rounded-full text-sm font-semibold bg-green-900 text-green-300'}>
                      {v.prediction} {v.confidence ? '(' + (v.confidence * 100).toFixed(1) + '%)' : ''}
                    </span>
                  )}
                  <span className={
                    v.status === 'done' ? 'px-2 py-1 rounded-full text-xs bg-gray-800 text-gray-400'
                    : v.status === 'failed' ? 'px-2 py-1 rounded-full text-xs bg-red-900 text-red-400'
                    : v.status === 'processing' ? 'px-2 py-1 rounded-full text-xs bg-yellow-900 text-yellow-300'
                    : 'px-2 py-1 rounded-full text-xs bg-gray-800 text-gray-500'}>
                    {v.status}
                  </span>

                  {v.status === 'done' && (
                    <Link to={'/results/' + v.video_id} className='bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-sm transition-colors'>
                      View
                    </Link>
                  )}

                  {/* Re-analyze button */}
                  {(v.status === 'done' || v.status === 'failed') && (
                    <button
                      onClick={() => runAnalysis(v.video_id)}
                      disabled={analyzing === v.video_id}
                      className='p-1.5 rounded-lg text-gray-500 hover:text-blue-400 hover:bg-blue-950 transition-colors disabled:opacity-40'
                      title='Re-analyze'
                    >
                      <RefreshCw size={15} className={analyzing === v.video_id ? 'animate-spin' : ''}/>
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(v.video_id, v.file_name)}
                    disabled={deleting === v.video_id}
                    className='p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-950 transition-colors disabled:opacity-40'
                    title='Delete'
                  >
                    <Trash2 size={15}/>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
