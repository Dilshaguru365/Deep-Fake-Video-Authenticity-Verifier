import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, User, Lock, CheckCircle } from 'lucide-react'
import { api } from '../api'
import Navbar from '../components/Navbar'

export default function Profile() {
  const navigate = useNavigate()
  const [user, setUser] = useState<any>(null)

  // Name form
  const [fullName, setFullName] = useState('')
  const [nameLoading, setNameLoading] = useState(false)
  const [nameSuccess, setNameSuccess] = useState(false)
  const [nameError, setNameError] = useState('')

  // Password form
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)
  const [pwSuccess, setPwSuccess] = useState(false)
  const [pwError, setPwError] = useState('')

  // Stats
  const [stats, setStats] = useState<any>(null)

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('user') || 'null')
    if (!stored) { navigate('/login'); return }
    setUser(stored)
    setFullName(stored.full_name || '')

    api.getHistory(stored.user_id).then(history => {
      if (Array.isArray(history)) {
        const done = history.filter((v: any) => v.status === 'done')
        setStats({
          total: done.length,
          fake: done.filter((v: any) => v.prediction === 'FAKE').length,
          real: done.filter((v: any) => v.prediction === 'REAL').length,
          joined: stored.created_at,
        })
      }
    }).catch(() => {})
  }, [])

  const handleNameUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setNameError('')
    setNameSuccess(false)
    setNameLoading(true)
    try {
      const res = await api.updateUser(user.user_id, { full_name: fullName })
      const updated = { ...user, full_name: res.full_name }
      setUser(updated)
      localStorage.setItem('user', JSON.stringify(updated))
      setNameSuccess(true)
      setTimeout(() => setNameSuccess(false), 3000)
    } catch (err: any) {
      setNameError(err.message)
    } finally {
      setNameLoading(false)
    }
  }

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwError('')
    setPwSuccess(false)
    if (newPassword.length < 6) { setPwError('New password must be at least 6 characters'); return }
    setPwLoading(true)
    try {
      await api.updateUser(user.user_id, { current_password: currentPassword, new_password: newPassword })
      setPwSuccess(true)
      setCurrentPassword('')
      setNewPassword('')
      setTimeout(() => setPwSuccess(false), 3000)
    } catch (err: any) {
      setPwError(err.message)
    } finally {
      setPwLoading(false)
    }
  }

  if (!user) return null

  return (
    <div className='min-h-screen bg-gray-950 text-white'>
      <Navbar />
      <div className='max-w-2xl mx-auto px-6 pt-28 pb-16'>
        <h1 className='text-3xl font-bold mb-2'>Profile</h1>
        <p className='text-gray-400 mb-8'>Manage your account details</p>

        {/* Account overview */}
        <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6'>
          <div className='flex items-center gap-4 mb-4'>
            <div className='w-14 h-14 bg-blue-700 rounded-full flex items-center justify-center text-xl font-bold'>
              {user.full_name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div>
              <p className='text-white font-semibold text-lg'>{user.full_name}</p>
              <p className='text-gray-400 text-sm'>{user.email}</p>
            </div>
          </div>
          {stats && (
            <div className='grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-gray-800'>
              <div className='text-center'>
                <div className='text-xl font-bold text-blue-400'>{stats.total}</div>
                <div className='text-gray-500 text-xs'>Videos Analyzed</div>
              </div>
              <div className='text-center'>
                <div className='text-xl font-bold text-red-400'>{stats.fake}</div>
                <div className='text-gray-500 text-xs'>Deepfakes Found</div>
              </div>
              <div className='text-center'>
                <div className='text-xl font-bold text-green-400'>{stats.real}</div>
                <div className='text-gray-500 text-xs'>Authentic Videos</div>
              </div>
            </div>
          )}
        </div>

        {/* Update name */}
        <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6'>
          <div className='flex items-center gap-2 mb-4'>
            <User size={18} className='text-blue-400'/>
            <h2 className='text-lg font-semibold'>Update Name</h2>
          </div>
          {nameError && <div className='bg-red-900 border border-red-700 text-red-300 px-4 py-2 rounded-lg mb-4 text-sm'>{nameError}</div>}
          {nameSuccess && (
            <div className='flex items-center gap-2 bg-green-900 border border-green-700 text-green-300 px-4 py-2 rounded-lg mb-4 text-sm'>
              <CheckCircle size={14}/> Name updated successfully
            </div>
          )}
          <form onSubmit={handleNameUpdate} className='flex gap-3'>
            <input
              type='text'
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              required
              className='flex-1 bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 focus:outline-none focus:border-blue-500'
              placeholder='Your full name'
            />
            <button type='submit' disabled={nameLoading} className='bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50'>
              {nameLoading ? 'Saving...' : 'Save'}
            </button>
          </form>
        </div>

        {/* Change password */}
        <div className='bg-gray-900 border border-gray-800 rounded-2xl p-6'>
          <div className='flex items-center gap-2 mb-4'>
            <Lock size={18} className='text-blue-400'/>
            <h2 className='text-lg font-semibold'>Change Password</h2>
          </div>
          {pwError && <div className='bg-red-900 border border-red-700 text-red-300 px-4 py-2 rounded-lg mb-4 text-sm'>{pwError}</div>}
          {pwSuccess && (
            <div className='flex items-center gap-2 bg-green-900 border border-green-700 text-green-300 px-4 py-2 rounded-lg mb-4 text-sm'>
              <CheckCircle size={14}/> Password updated successfully
            </div>
          )}
          <form onSubmit={handlePasswordUpdate} className='space-y-4'>
            <div>
              <label className='text-gray-300 text-sm block mb-1'>Current Password</label>
              <div className='relative'>
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  required
                  placeholder='••••••••'
                  className='w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 pr-12 focus:outline-none focus:border-blue-500'
                />
                <button type='button' onClick={() => setShowCurrent(v => !v)} className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white'>
                  {showCurrent ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>
            <div>
              <label className='text-gray-300 text-sm block mb-1'>New Password</label>
              <div className='relative'>
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  required
                  placeholder='Min 6 characters'
                  className='w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 pr-12 focus:outline-none focus:border-blue-500'
                />
                <button type='button' onClick={() => setShowNew(v => !v)} className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white'>
                  {showNew ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
            </div>
            <button type='submit' disabled={pwLoading} className='w-full bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50'>
              {pwLoading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
