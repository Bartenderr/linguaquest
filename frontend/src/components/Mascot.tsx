import { motion, AnimatePresence } from 'framer-motion';

export type MascotState = 'idle' | 'talking' | 'celebrating' | 'sad' | 'questioning';

interface MascotProps {
  state?: MascotState;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// Ọ̀rọ̀ — CSS-animated SVG mascot (Lottie-ready structure)
export default function Mascot({ state = 'idle', size = 'md', className = '' }: MascotProps) {
  const sizes = { sm: 80, md: 160, lg: 240 };
  const px = sizes[size];

  const bodyVariants = {
    idle:        { y: [0, -6, 0], transition: { repeat: Infinity, duration: 3, ease: 'easeInOut' } },
    talking:     { y: [0, -4, 0], transition: { repeat: Infinity, duration: 0.5, ease: 'easeInOut' } },
    celebrating: { y: [0, -18, 0, -12, 0], rotate: [0, -8, 8, -4, 0], transition: { repeat: Infinity, duration: 0.8, ease: 'easeInOut' } },
    sad:         { y: [0, 4, 0], transition: { repeat: Infinity, duration: 2.5, ease: 'easeInOut' } },
    questioning: { rotate: [0, -6, 6, 0], transition: { repeat: Infinity, duration: 2, ease: 'easeInOut' } },
  };

  const mouthPaths: Record<MascotState, string> = {
    idle:        'M 40 68 Q 50 74 60 68',
    talking:     'M 38 68 Q 50 80 62 68',
    celebrating: 'M 36 64 Q 50 82 64 64',
    sad:         'M 40 72 Q 50 64 60 72',
    questioning: 'M 40 68 Q 50 74 58 68',
  };

  const eyeOffset: Record<MascotState, number> = {
    idle: 0, talking: -1, celebrating: -3, sad: 2, questioning: -1,
  };

  const leftArmRotate: Record<MascotState, number> = {
    idle: 0, talking: -10, celebrating: -60, sad: 30, questioning: -20,
  };
  const rightArmRotate: Record<MascotState, number> = {
    idle: 0, talking: 10, celebrating: 60, sad: -30, questioning: 20,
  };

  return (
    <motion.div
      className={`inline-flex items-center justify-center ${className}`}
      style={{ width: px, height: px }}
      variants={bodyVariants}
      animate={state}
      role="img"
      aria-label={`Ọ̀rọ̀ the mascot, ${state}`}
    >
      <svg
        viewBox="0 0 100 120"
        width={px}
        height={px}
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Shadow */}
        <ellipse cx="50" cy="118" rx="22" ry="4" fill="rgba(0,0,0,0.12)" />

        {/* Left arm */}
        <motion.g
          style={{ originX: '30px', originY: '85px' }}
          animate={{ rotate: leftArmRotate[state] }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <ellipse cx="22" cy="90" rx="10" ry="6" fill="#2D6B4A" />
          <circle cx="14" cy="95" r="5" fill="#3D8B5F" />
        </motion.g>

        {/* Right arm */}
        <motion.g
          style={{ originX: '70px', originY: '85px' }}
          animate={{ rotate: rightArmRotate[state] }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <ellipse cx="78" cy="90" rx="10" ry="6" fill="#2D6B4A" />
          <circle cx="86" cy="95" r="5" fill="#3D8B5F" />
        </motion.g>

        {/* Body */}
        <ellipse cx="50" cy="92" rx="22" ry="22" fill="#1A4731" />
        {/* Body highlight */}
        <ellipse cx="44" cy="83" rx="8" ry="5" fill="#2D6B4A" opacity="0.5" />

        {/* Belly patch */}
        <ellipse cx="50" cy="96" rx="13" ry="14" fill="#2D6B4A" />

        {/* Neck */}
        <rect x="43" y="68" width="14" height="10" rx="6" fill="#1A4731" />

        {/* Head */}
        <circle cx="50" cy="52" r="28" fill="#1A4731" />
        {/* Head highlight */}
        <circle cx="42" cy="42" r="10" fill="#2D6B4A" opacity="0.4" />

        {/* Ears */}
        <circle cx="24" cy="46" r="7" fill="#1A4731" />
        <circle cx="24" cy="46" r="4" fill="#F5A623" opacity="0.6" />
        <circle cx="76" cy="46" r="7" fill="#1A4731" />
        <circle cx="76" cy="46" r="4" fill="#F5A623" opacity="0.6" />

        {/* Eyes */}
        <AnimatePresence mode="wait">
          <motion.g key={state}>
            {state === 'sad' ? (
              <>
                {/* Sad eyes — half closed */}
                <ellipse cx="40" cy={50 + eyeOffset[state]} rx="6" ry="4" fill="white" />
                <ellipse cx="60" cy={50 + eyeOffset[state]} rx="6" ry="4" fill="white" />
                <circle cx="40" cy={52 + eyeOffset[state]} r="3" fill="#1A1A1A" />
                <circle cx="60" cy={52 + eyeOffset[state]} r="3" fill="#1A1A1A" />
                {/* Droopy brows */}
                <path d="M 35 44 Q 40 47 45 45" stroke="#2D6B4A" strokeWidth="2" fill="none" strokeLinecap="round" />
                <path d="M 55 45 Q 60 47 65 44" stroke="#2D6B4A" strokeWidth="2" fill="none" strokeLinecap="round" />
                {/* Tear */}
                <ellipse cx="37" cy="58" rx="2" ry="3" fill="#60A5FA" opacity="0.8" />
              </>
            ) : state === 'celebrating' ? (
              <>
                {/* Happy squint eyes */}
                <path d="M 34 50 Q 40 45 46 50" stroke="white" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                <path d="M 54 50 Q 60 45 66 50" stroke="white" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                {/* Stars */}
                <text x="28" y="38" fontSize="8" fill="#F5A623">★</text>
                <text x="62" y="35" fontSize="7" fill="#F5A623">★</text>
              </>
            ) : state === 'questioning' ? (
              <>
                <ellipse cx="40" cy={50 + eyeOffset[state]} rx="6" ry="7" fill="white" />
                <ellipse cx="60" cy={50 + eyeOffset[state]} rx="6" ry="7" fill="white" />
                <circle cx="41" cy={50 + eyeOffset[state]} r="3.5" fill="#1A1A1A" />
                <circle cx="61" cy={50 + eyeOffset[state]} r="3.5" fill="#1A1A1A" />
                <circle cx="42" cy={48 + eyeOffset[state]} r="1" fill="white" />
                <circle cx="62" cy={48 + eyeOffset[state]} r="1" fill="white" />
                {/* One raised brow */}
                <path d="M 35 42 Q 40 38 45 42" stroke="#3D8B5F" strokeWidth="2" fill="none" strokeLinecap="round" />
              </>
            ) : (
              <>
                <ellipse cx="40" cy={50 + eyeOffset[state]} rx="6" ry="7" fill="white" />
                <ellipse cx="60" cy={50 + eyeOffset[state]} rx="6" ry="7" fill="white" />
                <circle cx="41" cy={50 + eyeOffset[state]} r="3.5" fill="#1A1A1A" />
                <circle cx="61" cy={50 + eyeOffset[state]} r="3.5" fill="#1A1A1A" />
                <circle cx="42" cy={48 + eyeOffset[state]} r="1" fill="white" />
                <circle cx="62" cy={48 + eyeOffset[state]} r="1" fill="white" />
              </>
            )}
          </motion.g>
        </AnimatePresence>

        {/* Mouth */}
        <motion.path
          d={mouthPaths[state]}
          stroke="white"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
          animate={{ d: mouthPaths[state] }}
          transition={{ duration: 0.3 }}
        />

        {/* Name badge */}
        {state !== 'sad' && (
          <text x="50" y="115" textAnchor="middle" fontSize="6" fill="#1A4731" fontFamily="Sora, sans-serif" fontWeight="700" opacity="0.7">
            Ọ̀rọ̀
          </text>
        )}
      </svg>
    </motion.div>
  );
}
