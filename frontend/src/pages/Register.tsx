import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { api } from '../api'

export default function Register() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.register({ full_name: fullName, email, password })
      navigate('/login')
    } catch (err: any) {
      setError(err.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='min-h-screen bg-gray-950 flex items-center justify-center px-4'>
      <div className='w-full max-w-md'>
        <div className='text-center mb-8'>
          <div className='text-5xl mb-3'>🛡️</div>
          <h1 className='text-2xl font-bold text-white'>DeepVerify</h1>
          <p className='text-gray-400 mt-1'>Create your account</p>
        </div>
        <div className='bg-gray-900 border border-gray-800 rounded-2xl p-8'>
          <h2 className='text-xl font-semibold text-white mb-1'>Get Started</h2>
          <p className='text-gray-400 text-sm mb-6'>Create a free account to start detecting deepfakes</p>
          {error && <div className='bg-red-900 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-4 text-sm'>{error}</div>}
          <form onSubmit={handleRegister} className='space-y-4'>
            <div>
              <label className='text-gray-300 text-sm block mb-1'>Full Name</label>
              <input type='text' value={fullName} onChange={e => setFullName(e.target.value)} placeholder='John Doe' required className='w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500'/>
            </div>
            <div>
              <label className='text-gray-300 text-sm block mb-1'>Email</label>
              <input type='email' value={email} onChange={e => setEmail(e.target.value)} placeholder='you@example.com' required className='w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500'/>
            </div>
            <div>
              <label className='text-gray-300 text-sm block mb-1'>Password</label>
              <div className='relative'>
                <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder='••••••••' required className='w-full bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-3 pr-12 focus:outline-none focus:border-blue-500'/>
                <button type='button' onClick={() => setShowPassword(v => !v)} className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors'>
                  {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
                </button>
              </div>
            </div>
            <button type='submit' disabled={loading} className='w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold transition-colors disabled:opacity-50'>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>
          <p className='text-center text-gray-400 text-sm mt-6'>
            Already have an account? <Link to='/login' className='text-blue-400 hover:underline'>Login</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
