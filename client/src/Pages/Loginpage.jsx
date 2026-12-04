import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import assets from '../assets/assets'
import { useAuth } from '../../context/authContext.js'

const LoginPage = () => {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [currState, setCurrState] = useState('Sign up')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [bio, setBio] = useState('')
  const [isDataSubmitted, setIsDataSubmitted] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const isSignUp = currState === 'Sign up'

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (isSignUp && !isDataSubmitted) {
      setIsDataSubmitted(true)
      return
    }

    setIsLoading(true)

    try {
      const credentials = isSignUp
        ? { fullName, email, password, bio }
        : { email, password }
      await login(isSignUp ? 'signup' : 'login', credentials)
      navigate('/')
    } catch (error) {
      console.error('Authentication failed:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const changeMode = () => {
    setCurrState(isSignUp ? 'Login' : 'Sign up')
    setIsDataSubmitted(false)
  }

  return (
    <div className='auth-page'>
      <div className='launching-messages' aria-hidden='true'>
        <span className='floating-message floating-message--one'>Hi there! 🚀</span>
        <span className='floating-message floating-message--two'>Ready to chat?</span>
        <span className='floating-message floating-message--three'>Welcome aboard</span>
        <span className='floating-message floating-message--four'>Let’s talk</span>
        <span className='floating-message floating-message--five'>Hey Pluto!</span>
        <span className='floating-message floating-message--six'>Message sent ✨</span>
        <span className='floating-message floating-message--seven'>Say hello</span>
        <span className='floating-message floating-message--eight'>Good to see you</span>
      </div>
      <header className='auth-welcome'>
        <h1 className='welcome-title'>
          Welcome to <span className='welcome-pluto'>Pluto</span>
        </h1>
        <p className='welcome-subtitle'>Your conversations, all in one place.</p>
      </header>
      <form
        onSubmit={handleSubmit}
        className='auth-card w-full flex flex-col gap-6'
      >
        <h1 className='auth-heading flex items-center justify-between'>
          {currState}
          {isDataSubmitted && (
            <button
              type='button'
              onClick={() => {
                setIsDataSubmitted(false)
              }}
              aria-label='Back to sign-up details'
            >
              <img src={assets.arrow_icon} alt='' className='w-5 cursor-pointer' />
            </button>
          )}
        </h1>

        {isSignUp && !isDataSubmitted && (
          <label className='block'>
            <span className='sr-only'>Full name</span>
            <input
              type='text'
              name='fullName'
              autoComplete='name'
              placeholder='Full Name'
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className='auth-field w-full rounded-lg px-4 py-3 text-sm outline-none'
            />
          </label>
        )}

        {(!isSignUp || !isDataSubmitted) && (
          <>
            <label className='block'>
              <span className='sr-only'>Email address</span>
              <input
                type='email'
                name='email'
                autoComplete='email'
                placeholder='Email Address'
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className='auth-field w-full rounded-lg px-4 py-3 text-sm outline-none'
              />
            </label>

            <label className='block'>
              <span className='sr-only'>Password</span>
              <input
                type='password'
                name='password'
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder='Password'
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className='auth-field w-full rounded-lg px-4 py-3 text-sm outline-none'
              />
            </label>
          </>
        )}

        {isSignUp && isDataSubmitted && (
          <label className='block'>
            <span className='sr-only'>About you</span>
            <textarea
              name='bio'
              placeholder='provide a short bio...'
              required
              rows={4}
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              className='auth-field w-full rounded-md p-2 text-sm outline-none'
            />
          </label>
        )}

        <button
          type='submit'
          disabled={isLoading}
          className='auth-submit w-full rounded-lg py-3 font-medium transition-colors'
        >
          {isLoading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Login Now'}
        </button>

        <label className='flex items-center gap-2 text-sm' style={{ color: 'var(--muted)' }}>
          <input type='checkbox' className='auth-checkbox' />
          <span>Agree to the terms of use &amp; privacy policy.</span>
        </label>

        <div className='flex flex-col gap-2'>
          <p className='text-sm' style={{ color: 'var(--muted)' }}>
            {isSignUp ? 'Already have an account?' : 'Create an account'}{' '}
            <br />
            <button
              type='button'
              onClick={changeMode}
              className='font-bold underline underline-offset-2'
              style={{ color: 'var(--text)' }}
            >
              {isSignUp ? 'Login here' : 'Click here'}
            </button>
          </p>
        </div>
      </form>
    </div>
  )
}

export default LoginPage
