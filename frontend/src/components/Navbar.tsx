import { Link, useNavigate } from 'react-router-dom'

export default function Navbar() {
  const navigate = useNavigate()
  const user = JSON.parse(localStorage.getItem('user') || 'null')

  const logout = () => {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    navigate('/')
  }

  return (
    <nav className='fixed top-0 w-full z-50 bg-gray-950 border-b border-gray-800 px-6 py-4'>
      <div className='max-w-6xl mx-auto flex justify-between items-center'>
        <Link to='/' className='flex items-center gap-2 text-white font-bold text-xl'>
          <span className='text-2xl'>🛡️</span>
          <span className='bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent'>DeepVerify</span>
        </Link>
        <div className='flex items-center gap-6'>
          <Link to='/' className='text-gray-400 hover:text-white transition-colors'>Home</Link>
          {user ? (
            <>
              <Link to='/dashboard' className='text-gray-400 hover:text-white transition-colors'>Dashboard</Link>
              <Link to='/profile' className='text-gray-400 hover:text-white transition-colors text-sm'>Hi, {user.full_name}</Link>
              <button onClick={logout} className='bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm transition-colors'>Logout</button>
            </>
          ) : (
            <>
              <Link to='/login' className='text-gray-400 hover:text-white transition-colors'>Login</Link>
              <Link to='/register' className='bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm transition-colors'>Get Started</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
