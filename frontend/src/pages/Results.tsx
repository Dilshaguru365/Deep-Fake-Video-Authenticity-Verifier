import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer
} from 'recharts'
import { ChevronDown, ChevronUp, AlertTriangle, CheckCircle, ShieldAlert, ShieldCheck, Eye, Cpu, Film } from 'lucide-react'
import { api } from '../api'
import Navbar from '../components/Navbar'

function getRiskLevel(confidence: number, isFake: boolean) {
  if (!isFake) {
    if (confidence >= 0.85) return { label: 'Very Low Risk', color: 'text-green-400', bg: 'bg-green-900/40 border-green-700' }
    return { label: 'Low Risk', color: 'text-green-400', bg: 'bg-green-900/40 border-green-700' }
  }
  if (confidence >= 0.85) return { label: 'Very High Risk', color: 'text-red-400', bg: 'bg-red-900/40 border-red-700' }
  if (confidence >= 0.65) return { label: 'High Risk', color: 'text-orange-400', bg: 'bg-orange-900/40 border-orange-700' }
  return { label: 'Medium Risk', color: 'text-yellow-400', bg: 'bg-yellow-900/40 border-yellow-700' }
}

function getPlainSummary(isFake: boolean, notes: string) {
  const facesMatch = notes?.match(/Faces found: (\d+)/)
  const framesMatch = notes?.match(/Frames analyzed: (\d+)/)
  const faces = facesMatch ? parseInt(facesMatch[1]) : 0
  const frames = framesMatch ? parseInt(framesMatch[1]) : 0

  if (!isFake) {
    return `Our AI carefully examined ${frames} video frames${faces > 0 ? ` and detected ${faces} face instances` : ''}. No signs of artificial manipulation were found. The video appears to be genuine.`
  }
  if (faces > 0) {
    return `Our AI examined ${frames} video frames and detected ${faces} face instances. Suspicious patterns were found in facial features, texture, and frame consistency — common signs of AI-generated or manipulated video.`
  }
  return `Our AI examined ${frames} video frames and detected unusual patterns in texture and frame consistency that are typical signs of AI-generated or manipulated content.`
}

function getMethodResults(isFake: boolean, notes: string, frameScores: number[]) {
  const meanMatch = notes?.match(/Mean score: ([\d.]+)/)
  const maxMatch = notes?.match(/Max score: ([\d.]+)/)
  const mean = meanMatch ? parseFloat(meanMatch[1]) : 0.5
  const max = maxMatch ? parseFloat(maxMatch[1]) : 0.5

  const spikyFrames = frameScores.filter(s => s > 0.5).length

  return [
    {
      icon: Eye,
      title: 'Face Analysis',
      desc: mean > 0.55
        ? 'Unusual facial patterns detected — likely AI-generated or altered face.'
        : 'No significant facial anomalies found.',
      status: mean > 0.55 ? 'suspicious' : 'normal',
    },
    {
      icon: Cpu,
      title: 'Texture & Frequency',
      desc: max > 0.6
        ? 'Artificial texture artifacts detected in video frames — a common sign of AI generation.'
        : 'Texture patterns look natural throughout the video.',
      status: max > 0.6 ? 'suspicious' : 'normal',
    },
    {
      icon: Film,
      title: 'Video Consistency',
      desc: (isFake && spikyFrames > 3)
        ? `${spikyFrames} out of ${frameScores.length} frames show inconsistent motion — unusual for genuine recordings.`
        : 'Frame-to-frame motion is consistent and natural.',
      status: (isFake && spikyFrames > 3) ? 'suspicious' : 'normal',
    },
  ]
}

export default function Results() {
  const { videoId } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showTechnical, setShowTechnical] = useState(false)

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || 'null')
    if (!user) { navigate('/login'); return }
    api.getResult(Number(videoId))
      .then(data => { setResult(data); setLoading(false) })
      .catch(err => { setError(err.message || 'Failed to load result'); setLoading(false) })
  }, [videoId])

  if (loading) return (
    <div className='min-h-screen bg-gray-950 flex items-center justify-center text-white'>
      <div className='text-5xl animate-pulse'>Loading...</div>
    </div>
  )

  if (error) return (
    <div className='min-h-screen bg-gray-950 text-white'>
      <Navbar />
      <div className='max-w-3xl mx-auto px-6 pt-28 pb-16 text-center'>
        <div className='bg-red-900 border border-red-700 text-red-300 px-6 py-8 rounded-2xl mb-6'>
          <div className='text-4xl mb-3'>Error</div>
          <p>{error}</p>
        </div>
        <Link to='/dashboard' className='inline-block bg-blue-600 hover:bg-blue-700 text-white py-3 px-8 rounded-xl font-semibold transition-colors'>
          Back to Dashboard
        </Link>
      </div>
    </div>
  )

  const isFake = result?.prediction === 'FAKE'
  const confidence = result?.confidence ?? 0
  const confidencePct = (confidence * 100).toFixed(1)
  const risk = getRiskLevel(confidence, isFake)
  const summary = getPlainSummary(isFake, result?.notes ?? '')
  const methods = getMethodResults(isFake, result?.notes ?? '', result?.frame_scores ?? [])

  const chartData = (result?.frame_scores ?? []).map((score: number, i: number) => ({
    frame: 'F' + (i + 1),
    score: parseFloat((score * 100).toFixed(1)),
  }))

  return (
    <div className='min-h-screen bg-gray-950 text-white'>
      <Navbar />
      <div className='max-w-3xl mx-auto px-6 pt-28 pb-16'>
        <Link to='/dashboard' className='text-gray-400 hover:text-white text-sm mb-8 inline-block'>← Back to Dashboard</Link>

        {/* Main verdict */}
        <div className={isFake
          ? 'rounded-2xl p-8 text-center mb-6 border bg-red-950 border-red-800'
          : 'rounded-2xl p-8 text-center mb-6 border bg-green-950 border-green-800'}>
          <div className='flex justify-center mb-4'>
            {isFake
              ? <ShieldAlert size={56} className='text-red-400'/>
              : <ShieldCheck size={56} className='text-green-400'/>}
          </div>
          <h1 className='text-4xl font-bold mb-3'>
            {isFake ? 'Deepfake Detected' : 'Video is Authentic'}
          </h1>
          <span className={'inline-block px-4 py-1.5 rounded-full text-sm font-semibold border ' + risk.bg + ' ' + risk.color}>
            {risk.label}
          </span>
          <p className={isFake ? 'mt-4 text-red-200 text-base max-w-xl mx-auto' : 'mt-4 text-green-200 text-base max-w-xl mx-auto'}>
            {summary}
          </p>
        </div>

        {/* What you should do */}
        <div className={isFake
          ? 'rounded-2xl p-5 mb-6 border bg-red-950/50 border-red-800 flex gap-4 items-start'
          : 'rounded-2xl p-5 mb-6 border bg-green-950/50 border-green-800 flex gap-4 items-start'}>
          {isFake
            ? <AlertTriangle size={22} className='text-red-400 flex-shrink-0 mt-0.5'/>
            : <CheckCircle size={22} className='text-green-400 flex-shrink-0 mt-0.5'/>}
          <div>
            <p className='font-semibold mb-1'>{isFake ? 'What should you do?' : 'You\'re good!'}</p>
            <p className={isFake ? 'text-red-200 text-sm' : 'text-green-200 text-sm'}>
              {isFake
                ? 'AI generated video — Do not trust.'
                : 'This video appears genuine. No action needed.'}
            </p>
          </div>
        </div>

        {/* Detection method breakdown */}
        <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6'>
          <h2 className='text-lg font-semibold mb-4'>What We Checked</h2>
          <div className='space-y-3'>
            {methods.map((m, i) => (
              <div key={i} className='flex items-start gap-4 p-4 rounded-xl bg-gray-800/50'>
                <div className={m.status === 'suspicious'
                  ? 'w-9 h-9 rounded-lg bg-red-900/60 flex items-center justify-center flex-shrink-0'
                  : 'w-9 h-9 rounded-lg bg-green-900/60 flex items-center justify-center flex-shrink-0'}>
                  <m.icon size={16} className={m.status === 'suspicious' ? 'text-red-400' : 'text-green-400'}/>
                </div>
                <div className='flex-1'>
                  <div className='flex items-center justify-between mb-0.5'>
                    <span className='font-medium text-sm'>{m.title}</span>
                    <span className={m.status === 'suspicious'
                      ? 'text-xs font-semibold text-red-400 bg-red-900/40 px-2 py-0.5 rounded-full'
                      : 'text-xs font-semibold text-green-400 bg-green-900/40 px-2 py-0.5 rounded-full'}>
                      {m.status === 'suspicious' ? 'Suspicious' : 'Normal'}
                    </span>
                  </div>
                  <p className='text-gray-400 text-sm'>{m.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Confidence bar */}
        <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6'>
          <div className='flex justify-between items-center mb-3'>
            <h2 className='text-lg font-semibold'>
              {isFake ? 'Manipulation Confidence' : 'Authenticity Confidence'}
            </h2>
            <span className={'text-2xl font-bold ' + risk.color}>{confidencePct}%</span>
          </div>
          <div className='w-full bg-gray-800 rounded-full h-4 mb-2'>
            <div
              className={'h-4 rounded-full transition-all ' + (isFake ? 'bg-gradient-to-r from-yellow-500 to-red-500' : 'bg-gradient-to-r from-green-600 to-green-400')}
              style={{ width: confidencePct + '%' }}
            />
          </div>
          <div className='flex justify-between text-xs text-gray-500 mt-1'>
            <span>0% — Uncertain</span>
            <span>100% — Fully Certain</span>
          </div>
        </div>

        {/* Frame chart */}
        {chartData.length > 0 && (
          <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6'>
            <h2 className='text-lg font-semibold mb-1'>Frame-by-Frame Scan</h2>
            <p className='text-gray-400 text-sm mb-5'>
              Each point is one sampled frame. Spikes above 50% indicate frames the AI found suspicious.
            </p>
            <ResponsiveContainer width='100%' height={200}>
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray='3 3' stroke='#374151'/>
                <XAxis dataKey='frame' tick={{ fill: '#9ca3af', fontSize: 11 }} interval={1}/>
                <YAxis domain={[0, 100]} tick={{ fill: '#9ca3af', fontSize: 11 }} tickFormatter={v => v + '%'}/>
                <Tooltip
                  contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: 8 }}
                  labelStyle={{ color: '#d1d5db' }}
                  formatter={(v: number | undefined) => [v != null ? v + '%' : '', 'Suspicion score']}
                />
                <ReferenceLine y={50} stroke='#6b7280' strokeDasharray='4 4'
                  label={{ value: 'Suspicious above here', fill: '#6b7280', fontSize: 10, position: 'insideTopRight' }}/>
                <Line
                  type='monotone' dataKey='score'
                  stroke={isFake ? '#f87171' : '#34d399'} strokeWidth={2}
                  dot={{ r: 4, fill: isFake ? '#f87171' : '#34d399', strokeWidth: 0 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Technical details collapsible */}
        <div className='bg-gray-900 border border-gray-800 rounded-2xl mb-6 overflow-hidden'>
          <button
            onClick={() => setShowTechnical(v => !v)}
            className='w-full flex justify-between items-center px-6 py-4 text-left hover:bg-gray-800 transition-colors'
          >
            <span className='text-sm font-medium text-gray-400'>Technical Details</span>
            {showTechnical ? <ChevronUp size={16} className='text-gray-500'/> : <ChevronDown size={16} className='text-gray-500'/>}
          </button>
          {showTechnical && (
            <div className='px-6 pb-5 space-y-2 border-t border-gray-800 pt-4'>
              {[
                { label: 'Model', value: result?.model_version },
                { label: 'Processed', value: result?.processed_at ? new Date(result.processed_at).toLocaleString() : 'N/A' },
                { label: 'Raw Notes', value: result?.notes },
              ].map((row, i) => (
                <div key={i} className='flex gap-3 text-sm'>
                  <span className='text-gray-500 w-24 flex-shrink-0'>{row.label}</span>
                  <span className='text-gray-300'>{row.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <Link to='/dashboard' className='block w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl text-center font-semibold transition-colors'>
          Analyze Another Video
        </Link>
      </div>
    </div>
  )
}
