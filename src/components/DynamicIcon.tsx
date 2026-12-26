import React from 'react';
import * as Icons from 'lucide-react';

export const DynamicIcon: React.FC<{ name: string; className?: string; color?: string }> = ({ name, className = 'w-6 h-6', color }) => {
  const IconComp = (Icons as unknown as Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>>)[name] || Icons.Wrench;
  return <IconComp className={className} style={color ? { color } : undefined} />;
};
