import { Link } from 'react-router-dom'
import Navbar from '../components/Navbar'

export default function Home() {
  return (
    <div className='min-h-screen bg-gray-950 text-white'>
      <Navbar />

      <section className='pt-32 pb-20 px-6 text-center'>
        <div className='max-w-4xl mx-auto'>
          <div className='text-6xl mb-6'>🛡️</div>
          <h1 className='text-5xl font-bold mb-6 bg-gradient-to-r from-blue-400 via-cyan-400 to-teal-400 bg-clip-text text-transparent'>
            Detect Deepfakes Instantly
          </h1>
          <p className='text-xl text-gray-400 mb-10 max-w-2xl mx-auto'>
            Advanced AI-powered detection to verify video authenticity in seconds.
            Protect yourself from manipulated media.
          </p>
          <Link to='/dashboard' className='bg-blue-600 hover:bg-blue-700 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all hover:scale-105 inline-block'>
            Upload Video Now
          </Link>

          <div className='flex justify-center gap-6 mt-12'>
            {[
              { top: '✓ 85%+', bottom: 'Accuracy Rate' },
              { top: '⚡ Real-Time', bottom: 'Detection' },
              { top: '🔍 Multi-Modal', bottom: 'Analysis' },
            ].map((card, i) => (
              <div key={i} className='bg-gray-900 border border-gray-800 rounded-xl px-6 py-4 text-center'>
                <div className='text-blue-400 font-bold text-lg'>{card.top}</div>
                <div className='text-gray-400 text-sm mt-1'>{card.bottom}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className='py-20 px-6 bg-gray-900'>
        <div className='max-w-5xl mx-auto'>
          <h2 className='text-3xl font-bold text-center mb-12'>How It Works</h2>
          <div className='grid grid-cols-2 gap-6'>
            {[
              { step: '1', title: 'Upload Your Video', desc: 'Drag and drop or select your video file. We support MP4, AVI, and MOV formats up to 500MB.' },
              { step: '2', title: 'AI Analysis', desc: 'Our advanced AI models analyze facial features, audio patterns, and lighting inconsistencies.' },
              { step: '3', title: 'Get Results', desc: 'Receive a detailed authenticity report with confidence scores and anomaly detection.' },
              { step: '4', title: 'Forensic Details', desc: 'Access detailed forensic reports with frame-by-frame analysis and exportable documentation.' },
            ].map((item, i) => (
              <div key={i} className='bg-gray-950 border border-gray-800 rounded-xl p-6'>
                <div className='w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold mb-4'>{item.step}</div>
                <h3 className='text-lg font-semibold mb-2'>{item.title}</h3>
                <p className='text-gray-400'>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className='py-8 text-center text-gray-500 border-t border-gray-800'>
        © 2026 DeepVerify — Advanced Deepfake Detection Technology
      </footer>
    </div>
  )
}
