import { domMax } from 'motion/react';

/**
 * Motion's animation features (animate, exit, gestures and the `layoutId` cover
 * morph), split from the app shell: `LazyMotion` downloads them after the first
 * paint (see providers.tsx).
 */
export default domMax;
