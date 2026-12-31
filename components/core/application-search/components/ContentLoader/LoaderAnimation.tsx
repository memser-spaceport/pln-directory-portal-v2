import Lottie from 'lottie-react';
import { useReducedMotion } from 'framer-motion';

import loader from './loader.json';

export function LoaderAnimation() {
  // Reduced motion (LAB-3673): the first frame, standing still.
  const reduceMotion = useReducedMotion();
  return <Lottie animationData={loader} autoplay={!reduceMotion} style={{ width: '100%', height: '100%' }} />;
}
