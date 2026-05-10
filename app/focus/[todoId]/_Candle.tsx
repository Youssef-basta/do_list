"use client";

import { motion } from "motion/react";

const VB_W = 120;
const VB_H = 280;
const HOLDER_Y = 250; // top of holder
const WAX_FULL_TOP = 70;
const WAX_BOTTOM = HOLDER_Y - 6; // wax sits on holder
const WAX_FULL_HEIGHT = WAX_BOTTOM - WAX_FULL_TOP;
const WAX_W = 44;
const WAX_X = (VB_W - WAX_W) / 2;
const WICK_HEIGHT = 8;

type Props = {
  ratio: number; // 0 = fresh wax, 1 = fully melted
  flameOn: boolean; // true while running
};

export function Candle({ ratio, flameOn }: Props) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const waxHeight = WAX_FULL_HEIGHT * (1 - clamped);
  const waxTop = WAX_BOTTOM - waxHeight;
  const wickTop = waxTop - WICK_HEIGHT;
  const flameCenterY = wickTop - 12;
  const flameVisible = flameOn && clamped < 1;
  const drippingHeight = Math.min(70, clamped * 60);

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      width="240"
      height="560"
      className="select-none"
      aria-hidden
    >
      {/* candle holder */}
      <ellipse
        cx={VB_W / 2}
        cy={HOLDER_Y}
        rx={32}
        ry={4}
        fill="#9b8c7a"
        opacity={0.9}
      />
      <path
        d={`M ${VB_W / 2 - 28} ${HOLDER_Y}
            C ${VB_W / 2 - 30} ${HOLDER_Y + 14}, ${VB_W / 2 + 30} ${HOLDER_Y + 14}, ${VB_W / 2 + 28} ${HOLDER_Y}
            Z`}
        fill="#7d6e5d"
      />
      {/* wax pool that grows as candle melts */}
      <ellipse
        cx={VB_W / 2}
        cy={HOLDER_Y - 1}
        rx={22 + clamped * 8}
        ry={2 + clamped * 1.5}
        fill="#f3dcb4"
        opacity={clamped > 0.05 ? 0.9 : 0}
      />

      {/* wax body — animates from full to nub */}
      <motion.rect
        x={WAX_X}
        animate={{ y: waxTop, height: waxHeight }}
        initial={false}
        transition={{ duration: 0.6, ease: "linear" }}
        width={WAX_W}
        rx={6}
        ry={6}
        fill="#fbeacb"
      />
      {/* wax highlight */}
      <motion.rect
        x={WAX_X + 6}
        animate={{ y: waxTop + 4, height: Math.max(0, waxHeight - 8) }}
        initial={false}
        transition={{ duration: 0.6, ease: "linear" }}
        width={6}
        rx={3}
        ry={3}
        fill="#ffffff"
        opacity={0.5}
      />
      {/* drip down the side as it melts */}
      <motion.path
        animate={{
          d: `M ${WAX_X + WAX_W - 4} ${waxTop + 6}
              c 3 ${drippingHeight * 0.4}, 0 ${drippingHeight * 0.6}, -2 ${drippingHeight}`,
        }}
        initial={false}
        transition={{ duration: 0.6, ease: "linear" }}
        stroke="#f3dcb4"
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
        opacity={clamped > 0.1 ? 1 : 0}
      />

      {/* wick */}
      <motion.line
        animate={{ y1: wickTop, y2: waxTop + 1 }}
        initial={false}
        transition={{ duration: 0.6, ease: "linear" }}
        x1={VB_W / 2}
        x2={VB_W / 2}
        stroke="#3a2a1a"
        strokeWidth={1.5}
        strokeLinecap="round"
      />

      {/* flame */}
      <motion.g
        animate={{
          y: flameCenterY,
          opacity: flameVisible ? 1 : 0,
          scale: flameVisible ? 1 : 0.5,
        }}
        initial={false}
        transition={{ duration: 0.4, ease: "easeOut" }}
        style={{ transformOrigin: `${VB_W / 2}px ${flameCenterY}px` }}
      >
        <motion.g
          animate={
            flameVisible
              ? {
                  scaleY: [1, 1.08, 0.95, 1.05, 1],
                  scaleX: [1, 0.96, 1.04, 0.98, 1],
                  x: [0, -0.5, 0.5, -0.3, 0],
                }
              : {}
          }
          transition={{
            duration: 1.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: `${VB_W / 2}px ${flameCenterY + 8}px` }}
        >
          {/* outer flame */}
          <path
            d={`M ${VB_W / 2} ${flameCenterY - 14}
                C ${VB_W / 2 + 9} ${flameCenterY - 6}, ${VB_W / 2 + 8} ${flameCenterY + 6}, ${VB_W / 2} ${flameCenterY + 10}
                C ${VB_W / 2 - 8} ${flameCenterY + 6}, ${VB_W / 2 - 9} ${flameCenterY - 6}, ${VB_W / 2} ${flameCenterY - 14} Z`}
            fill="#ffb84d"
          />
          {/* inner flame */}
          <path
            d={`M ${VB_W / 2} ${flameCenterY - 8}
                C ${VB_W / 2 + 5} ${flameCenterY - 2}, ${VB_W / 2 + 4} ${flameCenterY + 4}, ${VB_W / 2} ${flameCenterY + 6}
                C ${VB_W / 2 - 4} ${flameCenterY + 4}, ${VB_W / 2 - 5} ${flameCenterY - 2}, ${VB_W / 2} ${flameCenterY - 8} Z`}
            fill="#fff3a8"
          />
          {/* glow */}
          <circle
            cx={VB_W / 2}
            cy={flameCenterY - 1}
            r={18}
            fill="#ffb84d"
            opacity={0.18}
          />
        </motion.g>
      </motion.g>

      {/* smoke wisp when extinguished */}
      {clamped >= 1 && (
        <motion.path
          initial={{ opacity: 0, y: 0 }}
          animate={{ opacity: [0, 0.5, 0], y: [-4, -28, -52] }}
          transition={{ duration: 2.4, repeat: 2, ease: "easeOut" }}
          d={`M ${VB_W / 2} ${flameCenterY}
              q -4 -8 0 -16
              q 4 -8 0 -16`}
          stroke="#cccccc"
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
