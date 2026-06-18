import React from 'react';
import { motion } from 'framer-motion';
import { fonts } from '../../gameTheme.js';

// Chunky extruded "clay" button with a press-down squish. Variants tune color.
const VARIANTS = {
  primary: { bg: '#ffd23f', fg: '#2a1a0a', shadow: '#b88a10' },
  purple: { bg: '#a855f7', fg: '#ffffff', shadow: '#6b21a8' },
  green: { bg: '#3a8c3a', fg: '#ffffff', shadow: '#1f5a1f' },
  danger: { bg: '#ef4444', fg: '#ffffff', shadow: '#991b1b' },
  neutral: { bg: '#e8e0d0', fg: '#2a1a0a', shadow: '#a89878' },
};

export default function ClayButton({
  children,
  onClick,
  disabled = false,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  autoFocus = false,
  ariaLabel,
}) {
  const v = VARIANTS[variant] || VARIANTS.primary;
  const sizes = {
    sm: 'text-base px-4 py-2',
    md: 'text-2xl px-7 py-3',
    lg: 'text-4xl px-10 py-4',
  };
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      whileTap={disabled ? {} : { scale: 0.92, y: 4, boxShadow: `0 2px 0 ${v.shadow}` }}
      whileHover={disabled ? {} : { scale: 1.03 }}
      className={`rounded-2xl select-none focus:outline-none focus-visible:ring-4 focus-visible:ring-white/60 ${sizes[size]} ${className} ${disabled ? 'opacity-40' : ''}`}
      style={{
        background: v.bg,
        color: v.fg,
        fontFamily: fonts.display,
        border: `3px solid ${v.shadow}`,
        boxShadow: `0 6px 0 ${v.shadow}`,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      {children}
    </motion.button>
  );
}
