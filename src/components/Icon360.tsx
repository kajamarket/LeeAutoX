import React from 'react';
import { Rotate3d } from 'lucide-react';

interface Icon360Props {
  size?: number;
  className?: string;
}

export default function Icon360({ size = 16, className = '' }: Icon360Props) {
  return <Rotate3d size={size} className={className} aria-hidden="true" />;
}
