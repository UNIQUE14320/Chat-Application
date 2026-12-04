import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import assets from '../assets/assets'
import { useAuth } from '../../context/authContext.js'
import PlutoLogo from '../Compoent/PlutoLogo'

const readFileAsDataUrl = async (file) => {
  const image = await createImageBitmap(file)
  const maxDimension = 256
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))

  const context = canvas.getContext('2d')
  if (!context) {
    image.close()
    throw new Error('Unable to prepare the selected profile image')
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

const ProfilePage = () => {
  const navigate = useNavigate()
  const { authUser, updateProfile } = useAuth()
  const [selectedImg, setSelectedImg] = useState(null)
  const [selectedImageFile, setSelectedImageFile] = useState(null)
  const [name, setName] = useState(authUser.fullName)
  const [bio, setBio] = useState(authUser.bio || '')
  const [isSaving, setIsSaving] = useState(false)
  const [profileWarning, setProfileWarning] = useState('')

  useEffect(() => {
    if (!selectedImg) return undefined

    return () => URL.revokeObjectURL(selectedImg)
  }, [selectedImg])

  useEffect(() => {
    setName(authUser.fullName)
    setBio(authUser.bio || '')
  }, [authUser.fullName, authUser.bio])

  const handleImageChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setSelectedImageFile(file)
    setSelectedImg(URL.createObjectURL(file))
    setProfileWarning('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setIsSaving(true)

    try {
      const profile = { fullName: name.trim(), bio: bio.trim() }
      if (selectedImageFile) {
        profile.profilePic = await readFileAsDataUrl(selectedImageFile)
      }

      const result = await updateProfile(profile)
      if (result.warning) {
        setProfileWarning(result.warning)
      } else {
        navigate('/')
      }
    } catch (error) {
      console.error('Unable to update profile:', error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className='min-h-screen bg-cover bg-no-repeat flex items-center justify-center px-4 py-10'>
      <div className='w-5/6 max-w-2xl backdrop-blur-2xl text-gray-300 border border-white/20 bg-[#10231b]/75 flex items-center justify-between max-sm:flex-col-reverse rounded-lg'>
        <form onSubmit={handleSubmit} className='flex flex-col gap-5 p-10 flex-1 w-full sm:w-auto'>
          <h1 className='text-lg font-medium'>Profile details</h1>

          <label htmlFor='avatar' className='flex items-center gap-3 cursor-pointer'>
            <input
              type='file'
              id='avatar'
              accept='.png,.jpg,.jpeg'
              onChange={handleImageChange}
              className='sr-only'
            />
            <img
              src={selectedImg || assets.avatar_icon}
              alt='Profile preview'
              className={`h-12 w-12 object-cover ${selectedImg ? 'rounded-full' : ''}`}
            />
            <span className='text-sm text-gray-400'>Upload profile image</span>
          </label>
          {profileWarning && (
            <p role='alert' className='text-sm text-red-300'>
              {profileWarning}
            </p>
          )}

          <label className='flex flex-col gap-2 text-sm'>
            Name
            <input
              type='text'
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder='Your name'
              required
              className='rounded-md border border-gray-500 bg-white/5 p-2 text-white outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-emerald-400'
            />
          </label>

          <label className='flex flex-col gap-2 text-sm'>
            About me
            <textarea
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              placeholder='Write profile bio'
              rows={4}
              required
              className='resize-y rounded-md border border-gray-500 bg-white/5 p-2 text-white outline-none placeholder:text-gray-400 focus:ring-2 focus:ring-emerald-400'
            />
          </label>

          <button
            type='submit'
            disabled={isSaving}
            className='rounded-full bg-gradient-to-r from-emerald-400 to-emerald-700 p-2 text-lg text-white shadow-[0_0_24px_rgba(52,120,76,0.25)] hover:opacity-90'
          >
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </form>
        <label
          htmlFor='avatar'
          className='mx-10 cursor-pointer max-sm:mt-10'
          aria-label='Choose a profile picture'
        >
          {selectedImg || authUser?.profilePic ? (
            <img
              src={selectedImg || authUser.profilePic}
              alt={
                selectedImg
                  ? 'Selected profile picture preview'
                  : `${authUser.fullName}'s profile picture`
              }
              className='aspect-square max-w-44 rounded-full object-cover'
            />
          ) : (
            <PlutoLogo className='w-44 justify-center' />
          )}
        </label>
      </div>
    </div>
  )
}

export default ProfilePage
