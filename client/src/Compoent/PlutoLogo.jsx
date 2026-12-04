const PlutoLogo = ({ compact = false, className = '' }) => (
  <div className={`${compact ? 'flex items-center gap-3' : 'brand'} ${className}`}>
    <svg
      width={compact ? '36' : '44'}
      height={compact ? '36' : '44'}
      viewBox='0 0 24 24'
      fill='none'
      aria-hidden='true'
    >
      <defs>
        <linearGradient id='pluto-logo-grad' x1='0' y1='0' x2='24' y2='24' gradientUnits='userSpaceOnUse'>
          <stop offset='0' stopColor='var(--accent)' />
          <stop offset='1' stopColor='#28583d' />
        </linearGradient>
      </defs>
      <path
        d='M7.9 20A9 9 0 1 0 4 16.1L2 22Z'
        fill='url(#pluto-logo-grad)'
        fillOpacity='0.34'
        stroke='rgba(224, 255, 232, 0.88)'
        strokeWidth='0.8'
        strokeLinejoin='round'
      />
      <circle cx='8' cy='12' r='1.3' fill='#ffffff' />
      <circle cx='12' cy='12' r='1.3' fill='#ffffff' />
      <circle cx='16' cy='12' r='1.3' fill='#ffffff' />
    </svg>
    <span className='brand-name'>
      Pluto
    </span>
  </div>
)

export default PlutoLogo
