import React from 'react';
import { ChordNode as ChordNodeType } from '../types';
import { CHORD_COLORS } from '../constants';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  node: ChordNodeType;
  isSelected: boolean;
  isDragging: boolean;
  onMouseDown: (e: React.MouseEvent, id: string) => void;
  onClick: (id: string) => void;
  onDelete: (id: string) => void;
  playing: boolean;
}

export const ChordNode: React.FC<Props> = ({ 
  node, 
  isSelected, 
  isDragging, 
  onMouseDown, 
  onClick, 
  onDelete, 
  playing 
}) => {
  const colorClass = CHORD_COLORS[node.quality] || CHORD_COLORS['Major'];
  
  return (
    <motion.div
      initial={{ scale: 0, opacity: 0 }}
      animate={{ 
        x: node.x - 48, 
        y: node.y - 48,
        scale: isSelected ? 1.1 : 1,
        opacity: 1
      }}
      exit={{ scale: 0, opacity: 0 }}
      transition={isDragging ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 25 }}
      className={clsx(
        "absolute rounded-full w-24 h-24 flex items-center justify-center cursor-pointer select-none shadow-lg backdrop-blur-sm",
        "border-4",
        colorClass,
        isSelected ? "ring-4 ring-offset-2 ring-indigo-500 z-20" : "hover:scale-105 z-10",
        playing && "animate-pulse"
      )}
      style={{
        top: 0,
        left: 0,
        touchAction: 'none'
      }}
      onMouseDown={(e) => onMouseDown(e, node.id)}
      onClick={(e) => {
        e.stopPropagation();
        onClick(node.id);
      }}
    >
      <div className="text-center pointer-events-none">
        <span className="text-xl font-bold block">{node.name}</span>
        {isSelected && (
          <span className="text-[10px] opacity-75 uppercase tracking-wider">{node.quality}</span>
        )}
      </div>

      {isSelected && (
        <button
          className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md transition-colors z-30 flex items-center justify-center w-6 h-6"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(node.id);
          }}
          title="Delete chord and branches"
        >
          <X size={14} />
        </button>
      )}
    </motion.div>
  );
};